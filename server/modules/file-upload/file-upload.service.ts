import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash, randomBytes, timingSafeEqual } from "crypto";
import {
  FileOutboxOperation,
  FileOutboxStatus,
  FileUploadStatus,
  Prisma,
  StorageProviderType,
} from "../../../prisma/generated/prisma/client";
import { createUid, withUidRetry } from "../../common/uid";
import { PrismaService } from "../prisma/prisma.service";
import {
  buildCenterAssetKey,
  buildGlobalUploadKey,
  buildOnboardingDocumentKey,
  buildOrganizationDocumentKey,
  buildOrganizationImageKey,
  buildTempKey,
  resolveGlobalUploadFolder,
  sanitizeStorageFilename,
} from "../storage/storage-keys";
import { STORAGE_PROVIDER, StorageProvider } from "../storage/storage.provider";
import { FileOutboxService } from "./file-outbox.service";

export interface UploadedFileInput {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface FileActorContext {
  actorUid?: string;
  actorType?: "PLATFORM_ADMIN" | "ORGANIZATION_USER" | "CUSTOMER" | "SYSTEM";
  organizationUid?: string;
  ownershipToken?: string;
}

const DEFAULT_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const DEFAULT_TEMP_TTL_HOURS = 24;
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function sha256Hex(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

@Injectable()
export class FileUploadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Inject(STORAGE_PROVIDER)
    private readonly storageProvider: StorageProvider,
    private readonly outboxService: FileOutboxService,
  ) {}

  private get maxFileBytes(): number {
    const parsed = Number(
      this.configService.get<string>("FILE_UPLOAD_MAX_BYTES"),
    );
    return Number.isFinite(parsed) && parsed > 0
      ? Math.floor(parsed)
      : DEFAULT_MAX_FILE_BYTES;
  }

  private get tempTtlMs(): number {
    const parsed = Number(
      this.configService.get<string>("FILE_UPLOAD_TEMP_TTL_HOURS"),
    );
    const hours =
      Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TEMP_TTL_HOURS;
    return hours * 60 * 60 * 1000;
  }

  private validateUploadedFile(file: UploadedFileInput | undefined): {
    file: UploadedFileInput;
    mimeType: string;
  } {
    if (!file || !file.buffer || file.size <= 0) {
      throw new BadRequestException("A non-empty file is required.");
    }
    if (file.size > this.maxFileBytes) {
      throw new BadRequestException(
        `File exceeds maximum allowed size of ${this.maxFileBytes} bytes.`,
      );
    }
    const mimeType = file.mimetype?.trim().toLowerCase();
    if (!mimeType || !ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new BadRequestException(
        `Unsupported file type: ${file.mimetype || "unknown"}`,
      );
    }
    return { file, mimeType };
  }

  async uploadGlobal(
    inputFile: UploadedFileInput | undefined,
    actor: FileActorContext = {},
    idempotencyKey?: string,
  ) {
    const { file, mimeType } = this.validateUploadedFile(inputFile);
    const folder = resolveGlobalUploadFolder(mimeType);

    const normalizedIdempotencyKey = idempotencyKey?.trim() || undefined;
    if (normalizedIdempotencyKey) {
      const existing = await this.prisma.document.findUnique({
        where: { idempotency_key: normalizedIdempotencyKey },
      });
      if (existing && existing.status !== FileUploadStatus.DELETED) {
        return {
          uid: existing.uid,
          originalFilename: existing.original_filename,
          storedFilename: existing.stored_filename,
          mimeType: existing.mime_type,
          fileSize: existing.file_size,
          folder: resolveGlobalUploadFolder(existing.mime_type),
          storageKey: existing.storage_key,
          status: existing.status,
          storageProvider: existing.storage_provider,
          ownershipToken: "",
        };
      }
    }

    const uid = createUid();
    const safeOriginal = sanitizeStorageFilename(file.originalname);
    const storedFilename = `${uid}-${safeOriginal}`;
    const storageKey = buildGlobalUploadKey(mimeType, storedFilename);
    const ownershipToken = randomBytes(24).toString("hex");
    const ownershipTokenHash = sha256Hex(ownershipToken);
    const checksum = sha256Hex(file.buffer);
    const providerType =
      this.storageProvider.providerName === "S3"
        ? StorageProviderType.S3
        : StorageProviderType.LOCAL;

    await this.storageProvider.upload({
      key: storageKey,
      body: file.buffer,
      mimeType,
      metadata: { uploadUid: uid, folder },
    });

    try {
      const created = await withUidRetry(() =>
        this.prisma.document.create({
          data: {
            uid,
            original_filename: file.originalname.slice(0, 255),
            stored_filename: storedFilename,
            mime_type: mimeType,
            file_size: file.size,
            storage_provider: providerType,
            storage_key: storageKey,
            permanent_storage_key: storageKey,
            status: FileUploadStatus.ACTIVE,
            uploaded_by: actor.actorUid ?? null,
            uploaded_by_type: actor.actorType ?? "CUSTOMER",
            organization_uid: actor.organizationUid ?? null,
            ownership_token_hash: ownershipTokenHash,
            idempotency_key: normalizedIdempotencyKey ?? null,
            checksum,
            expires_at: null,
          },
        }),
      );

      return {
        uid: created.uid,
        originalFilename: created.original_filename,
        storedFilename: created.stored_filename,
        mimeType: created.mime_type,
        fileSize: created.file_size,
        folder,
        storageKey: created.storage_key,
        status: created.status,
        storageProvider: created.storage_provider,
        ownershipToken,
      };
    } catch (error) {
      await this.storageProvider.delete(storageKey).catch(() => undefined);
      throw error;
    }
  }

  async uploadTemporary(
    inputFile: UploadedFileInput | undefined,
    actor: FileActorContext = {},
    idempotencyKey?: string,
  ) {
    const { file, mimeType } = this.validateUploadedFile(inputFile);

    const normalizedIdempotencyKey = idempotencyKey?.trim() || undefined;
    if (normalizedIdempotencyKey) {
      const existing = await this.prisma.document.findUnique({
        where: { idempotency_key: normalizedIdempotencyKey },
      });
      if (existing && existing.status !== FileUploadStatus.DELETED) {
        return {
          uid: existing.uid,
          originalFilename: existing.original_filename,
          storedFilename: existing.stored_filename,
          mimeType: existing.mime_type,
          fileSize: existing.file_size,
          status: existing.status,
          storageProvider: existing.storage_provider,
          expiresAt: existing.expires_at,
          ownershipToken: "",
        };
      }
    }

    const uid = createUid();
    const safeOriginal = sanitizeStorageFilename(file.originalname);
    const storedFilename = `${uid}-${safeOriginal}`;
    const tempKey = buildTempKey(uid, storedFilename);
    const ownershipToken = randomBytes(24).toString("hex");
    const ownershipTokenHash = sha256Hex(ownershipToken);
    const checksum = sha256Hex(file.buffer);
    const expiresAt = new Date(Date.now() + this.tempTtlMs);
    const providerType =
      this.storageProvider.providerName === "S3"
        ? StorageProviderType.S3
        : StorageProviderType.LOCAL;

    await this.storageProvider.upload({
      key: tempKey,
      body: file.buffer,
      mimeType,
      metadata: { uploadUid: uid },
    });

    try {
      const created = await withUidRetry(() =>
        this.prisma.document.create({
          data: {
            uid,
            original_filename: file.originalname.slice(0, 255),
            stored_filename: storedFilename,
            mime_type: mimeType,
            file_size: file.size,
            storage_provider: providerType,
            storage_key: tempKey,
            temp_storage_key: tempKey,
            status: FileUploadStatus.TEMPORARY,
            uploaded_by: actor.actorUid ?? null,
            uploaded_by_type: actor.actorType ?? "CUSTOMER",
            ownership_token_hash: ownershipTokenHash,
            idempotency_key: normalizedIdempotencyKey ?? null,
            checksum,
            expires_at: expiresAt,
          },
        }),
      );

      return {
        uid: created.uid,
        originalFilename: created.original_filename,
        storedFilename: created.stored_filename,
        mimeType: created.mime_type,
        fileSize: created.file_size,
        status: created.status,
        storageProvider: created.storage_provider,
        expiresAt: created.expires_at,
        ownershipToken,
      };
    } catch (error) {
      await this.storageProvider.delete(tempKey).catch(() => undefined);
      throw error;
    }
  }

  private matchesOwnership(
    record: {
      uploaded_by: string | null;
      ownership_token_hash: string | null;
      organization_uid: string | null;
    },
    actor: FileActorContext,
  ): boolean {
    if (actor.actorType === "PLATFORM_ADMIN") {
      return true;
    }
    if (
      actor.actorUid &&
      record.uploaded_by &&
      actor.actorUid === record.uploaded_by
    ) {
      return true;
    }
    if (
      actor.organizationUid &&
      record.organization_uid &&
      actor.organizationUid === record.organization_uid
    ) {
      return true;
    }
    if (actor.ownershipToken && record.ownership_token_hash) {
      const providedHash = Buffer.from(sha256Hex(actor.ownershipToken), "utf8");
      const expectedHash = Buffer.from(record.ownership_token_hash, "utf8");
      return (
        providedHash.length === expectedHash.length &&
        timingSafeEqual(providedHash, expectedHash)
      );
    }
    return false;
  }

  async deleteTemporary(uid: string, actor: FileActorContext) {
    const record = await this.prisma.document.findUnique({ where: { uid } });
    if (!record || record.status === FileUploadStatus.DELETED) {
      throw new NotFoundException("Temporary file upload not found.");
    }
    if (record.status !== FileUploadStatus.TEMPORARY) {
      throw new BadRequestException(
        "Only temporary file uploads can be deleted directly.",
      );
    }
    if (!this.matchesOwnership(record, actor)) {
      throw new ForbiddenException(
        "You do not have permission to delete this temporary upload.",
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.document.update({
        where: { uid: record.uid },
        data: { status: FileUploadStatus.DELETING },
      });
      await this.outboxService.enqueueJob(tx, {
        fileUploadUid: record.uid,
        operation: FileOutboxOperation.DELETE,
        sourceProvider: record.storage_provider,
        targetProvider: record.storage_provider,
        sourceKey: record.storage_key,
        idempotencyKey: `delete:${record.uid}:${record.storage_key}`,
      });
    });

    await this.outboxService.processPendingJobs();
    return { uid: record.uid, deleted: true };
  }

  async attachToOnboarding(
    tx: Prisma.TransactionClient,
    params: {
      fileUploadUids: string[];
      applicationUid: string;
      actor: FileActorContext;
    },
  ) {
    const uniqueUids = Array.from(
      new Set(params.fileUploadUids.map((u) => u.trim()).filter(Boolean)),
    );
    if (uniqueUids.length === 0) return [];

    const records = await tx.document.findMany({
      where: { uid: { in: uniqueUids } },
    });
    if (records.length !== uniqueUids.length) {
      throw new BadRequestException(
        "One or more uploaded file references were not found.",
      );
    }

    const now = new Date();
    const attached: string[] = [];

    for (const record of records) {
      if (record.status !== FileUploadStatus.TEMPORARY) {
        throw new BadRequestException(
          `File ${record.uid} is not in TEMPORARY state.`,
        );
      }
      if (record.expires_at && record.expires_at <= now) {
        throw new BadRequestException(`File ${record.uid} has expired.`);
      }
      if (!this.matchesOwnership(record, params.actor)) {
        throw new ForbiddenException(
          `Ownership validation failed for file ${record.uid}.`,
        );
      }

      const onboardingKey = buildOnboardingDocumentKey(
        params.applicationUid,
        record.stored_filename,
      );

      await tx.document.update({
        where: { uid: record.uid },
        data: {
          onboarding_application_uid: params.applicationUid,
          permanent_storage_key: onboardingKey,
          status: FileUploadStatus.FINALIZING,
          expires_at: null,
        },
      });

      await this.outboxService.enqueueJob(tx, {
        fileUploadUid: record.uid,
        operation: FileOutboxOperation.MOVE,
        sourceProvider: record.storage_provider,
        targetProvider: record.storage_provider,
        sourceKey: record.storage_key,
        targetKey: onboardingKey,
        idempotencyKey: `onboarding-move:${params.applicationUid}:${record.uid}`,
      });

      attached.push(record.uid);
    }

    return attached;
  }

  async transferOnboardingFilesToOrganization(
    tx: Prisma.TransactionClient,
    params: {
      applicationUid: string;
      organizationUid: string;
    },
  ) {
    const files = await tx.document.findMany({
      where: {
        onboarding_application_uid: params.applicationUid,
        status: {
          in: [
            FileUploadStatus.FINALIZING,
            FileUploadStatus.ATTACHED,
            FileUploadStatus.ACTIVE,
          ],
        },
      },
    });

    for (const file of files) {
      const targetKey = file.mime_type.startsWith("image/")
        ? buildOrganizationImageKey(
            params.organizationUid,
            file.stored_filename,
          )
        : buildOrganizationDocumentKey(
            params.organizationUid,
            file.stored_filename,
          );

      // Cancel any still-pending onboarding move so we move directly from
      // the current physical storage_key to the organization prefix.
      await tx.file_storage_outbox.updateMany({
        where: {
          file_upload_uid: file.uid,
          operation: FileOutboxOperation.MOVE,
          status: { in: [FileOutboxStatus.PENDING, FileOutboxStatus.FAILED] },
        },
        data: {
          status: FileOutboxStatus.COMPLETED,
          processed_at: new Date(),
        },
      });

      await tx.document.update({
        where: { uid: file.uid },
        data: {
          organization_uid: params.organizationUid,
          permanent_storage_key: targetKey,
          status: FileUploadStatus.TRANSFERRING,
        },
      });

      await this.outboxService.enqueueJob(tx, {
        fileUploadUid: file.uid,
        operation: FileOutboxOperation.MOVE,
        sourceProvider: file.storage_provider,
        targetProvider: file.storage_provider,
        sourceKey: file.storage_key,
        targetKey,
        idempotencyKey: `org-transfer:${params.organizationUid}:${file.uid}`,
      });
    }

    return files.length;
  }

  async attachTempFilesToOrganization(
    tx: Prisma.TransactionClient,
    params: {
      fileUploadUids: string[];
      organizationUid: string;
      organizationName?: string;
      centralAccountUid?: string;
      centerUid?: string;
      categoryByFileUid?: Record<string, string>;
      actor: FileActorContext;
    },
  ): Promise<Map<string, string>> {
    const uniqueUids = Array.from(
      new Set(params.fileUploadUids.map((u) => u.trim()).filter(Boolean)),
    );
    const targetKeys = new Map<string, string>();
    if (uniqueUids.length === 0) return targetKeys;

    const records = await tx.document.findMany({
      where: { uid: { in: uniqueUids } },
    });
    if (records.length !== uniqueUids.length) {
      throw new BadRequestException(
        "One or more uploaded file references were not found.",
      );
    }

    const now = new Date();
    for (const record of records) {
      if (record.status !== FileUploadStatus.TEMPORARY) {
        throw new BadRequestException(
          `File ${record.uid} is not in TEMPORARY state.`,
        );
      }
      if (record.expires_at && record.expires_at <= now) {
        throw new BadRequestException(`File ${record.uid} has expired.`);
      }
      if (!this.matchesOwnership(record, params.actor)) {
        throw new ForbiddenException(
          `Ownership validation failed for file ${record.uid}.`,
        );
      }

      const category =
        params.categoryByFileUid?.[record.uid] ||
        (record.mime_type.startsWith("image/") ? "images" : "documents");

      const targetKey =
        params.centralAccountUid && params.centerUid
          ? buildCenterAssetKey({
              centralAccountUid: params.centralAccountUid,
              organizationUid: params.organizationUid,
              centerUid: params.centerUid,
              category,
              filename: record.stored_filename,
            })
          : record.mime_type.startsWith("image/")
            ? buildOrganizationImageKey(
                params.organizationUid,
                record.stored_filename,
                params.organizationName,
              )
            : buildOrganizationDocumentKey(
                params.organizationUid,
                record.stored_filename,
                params.organizationName,
              );

      await tx.document.update({
        where: { uid: record.uid },
        data: {
          organization_uid: params.organizationUid,
          permanent_storage_key: targetKey,
          status: FileUploadStatus.TRANSFERRING,
          expires_at: null,
        },
      });

      await this.outboxService.enqueueJob(tx, {
        fileUploadUid: record.uid,
        operation: FileOutboxOperation.MOVE,
        sourceProvider: record.storage_provider,
        targetProvider: record.storage_provider,
        sourceKey: record.storage_key,
        targetKey,
        idempotencyKey: `org-attach:${params.organizationUid}:${record.uid}`,
      });

      targetKeys.set(record.uid, targetKey);
    }

    return targetKeys;
  }

  async cleanupExpiredUploads() {
    const now = new Date();
    const expired = await this.prisma.document.findMany({
      where: {
        status: FileUploadStatus.TEMPORARY,
        expires_at: { lte: now },
      },
      take: 100,
    });

    if (expired.length === 0) {
      return { cleaned: 0 };
    }

    await this.prisma.$transaction(async (tx) => {
      for (const file of expired) {
        await tx.document.update({
          where: { uid: file.uid },
          data: { status: FileUploadStatus.EXPIRED },
        });
        await this.outboxService.enqueueJob(tx, {
          fileUploadUid: file.uid,
          operation: FileOutboxOperation.DELETE,
          sourceProvider: file.storage_provider,
          targetProvider: file.storage_provider,
          sourceKey: file.storage_key,
          idempotencyKey: `expire-delete:${file.uid}:${file.storage_key}`,
        });
      }
    });

    await this.outboxService.processPendingJobs(100);
    return { cleaned: expired.length };
  }

  async getSignedDownloadUrl(uid: string, actor: FileActorContext) {
    const record = await this.prisma.document.findUnique({ where: { uid } });
    if (
      !record ||
      record.status === FileUploadStatus.DELETED ||
      record.status === FileUploadStatus.EXPIRED
    ) {
      throw new NotFoundException("File not found.");
    }
    if (!this.matchesOwnership(record, actor)) {
      throw new ForbiddenException("You do not have access to this file.");
    }

    const url = await this.storageProvider.getSignedUrl(record.storage_key, {
      action: "get",
      downloadFilename: record.original_filename,
    });

    return {
      uid: record.uid,
      originalFilename: record.original_filename,
      mimeType: record.mime_type,
      fileSize: record.file_size,
      url,
    };
  }

  async listOrganizationFiles(
    organizationUid: string,
    actor: FileActorContext,
  ) {
    if (
      actor.actorType !== "PLATFORM_ADMIN" &&
      actor.organizationUid !== organizationUid
    ) {
      throw new ForbiddenException(
        "You do not have access to files for this organization.",
      );
    }

    const items = await this.prisma.document.findMany({
      where: {
        organization_uid: organizationUid,
        status: { notIn: [FileUploadStatus.DELETED, FileUploadStatus.EXPIRED] },
      },
      select: {
        uid: true,
        original_filename: true,
        mime_type: true,
        file_size: true,
        storage_provider: true,
        status: true,
        created_at: true,
        updated_at: true,
      },
      orderBy: { created_at: "desc" },
    });

    return { items };
  }
}
