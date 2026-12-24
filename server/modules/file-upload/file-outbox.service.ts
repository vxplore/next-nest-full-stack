import { Inject, Injectable, Logger } from "@nestjs/common";
import {
  FileOutboxOperation,
  FileOutboxStatus,
  FileUploadStatus,
  Prisma,
  StorageProviderType,
} from "../../../prisma/generated/prisma/client";
import { createUid } from "../../common/uid";
import { PrismaService } from "../prisma/prisma.service";
import { LocalStorageProvider } from "../storage/providers/local-storage.provider";
import { S3StorageProvider } from "../storage/providers/s3-storage.provider";
import { STORAGE_PROVIDER, StorageProvider } from "../storage/storage.provider";

export interface EnqueueOutboxParams {
  fileUploadUid: string;
  operation: FileOutboxOperation;
  sourceProvider: StorageProviderType;
  targetProvider: StorageProviderType;
  sourceKey: string;
  targetKey?: string | null;
  idempotencyKey: string;
}

@Injectable()
export class FileOutboxService {
  private readonly logger = new Logger(FileOutboxService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_PROVIDER)
    private readonly storageProvider: StorageProvider,
    private readonly localStorageProvider: LocalStorageProvider,
    private readonly s3StorageProvider: S3StorageProvider,
  ) {}

  async enqueueJob(tx: Prisma.TransactionClient, params: EnqueueOutboxParams) {
    return tx.file_storage_outbox.upsert({
      where: { idempotency_key: params.idempotencyKey },
      create: {
        uid: createUid(),
        file_upload_uid: params.fileUploadUid,
        operation: params.operation,
        source_provider: params.sourceProvider,
        target_provider: params.targetProvider,
        source_key: params.sourceKey,
        target_key: params.targetKey ?? null,
        status: FileOutboxStatus.PENDING,
        idempotency_key: params.idempotencyKey,
      },
      update: {},
    });
  }

  async processPendingJobs(limit = 25): Promise<{
    processed: number;
    succeeded: number;
    failed: number;
  }> {
    const now = new Date();
    const candidates = await this.prisma.file_storage_outbox.findMany({
      where: {
        status: { in: [FileOutboxStatus.PENDING, FileOutboxStatus.FAILED] },
        next_retry_at: { lte: now },
      },
      orderBy: [{ next_retry_at: "asc" }, { id: "asc" }],
      take: limit,
      include: { file_upload: true },
    });

    let processed = 0;
    let succeeded = 0;
    let failed = 0;

    for (const job of candidates) {
      if (job.attempts >= job.max_attempts) continue;

      const claimed = await this.prisma.file_storage_outbox.updateMany({
        where: {
          id: job.id,
          status: { in: [FileOutboxStatus.PENDING, FileOutboxStatus.FAILED] },
          attempts: job.attempts,
        },
        data: {
          status: FileOutboxStatus.PROCESSING,
          attempts: { increment: 1 },
        },
      });
      if (claimed.count === 0) continue;

      processed += 1;
      const attemptNumber = job.attempts + 1;

      try {
        await this.executeJob(job);
        await this.prisma.file_storage_outbox.update({
          where: { id: job.id },
          data: {
            status: FileOutboxStatus.COMPLETED,
            last_error: null,
            processed_at: new Date(),
          },
        });
        succeeded += 1;
      } catch (error) {
        failed += 1;
        const message = error instanceof Error ? error.message : String(error);
        const backoffMs = Math.min(2 ** attemptNumber * 1000, 5 * 60 * 1000);
        const exhausted = attemptNumber >= job.max_attempts;

        this.logger.warn(
          `Outbox job ${job.uid} (${job.operation}) failed on attempt ${attemptNumber}: ${message}`,
        );

        await this.prisma.$transaction(async (tx) => {
          await tx.file_storage_outbox.update({
            where: { id: job.id },
            data: {
              status: FileOutboxStatus.FAILED,
              last_error: message.slice(0, 1000),
              next_retry_at: new Date(Date.now() + backoffMs),
            },
          });
          if (exhausted) {
            await tx.file_upload.update({
              where: { uid: job.file_upload_uid },
              data: { status: FileUploadStatus.FAILED },
            });
          }
        });
      }
    }

    return { processed, succeeded, failed };
  }

  async retryFailedJobs(limit = 50) {
    await this.prisma.file_storage_outbox.updateMany({
      where: { status: FileOutboxStatus.FAILED },
      data: {
        status: FileOutboxStatus.PENDING,
        attempts: 0,
        next_retry_at: new Date(),
      },
    });
    return this.processPendingJobs(limit);
  }

  private async executeJob(
    job: Prisma.file_storage_outboxGetPayload<{
      include: { file_upload: true };
    }>,
  ): Promise<void> {
    switch (job.operation) {
      case FileOutboxOperation.MOVE: {
        if (!job.target_key) {
          throw new Error("MOVE outbox job requires target_key");
        }
        if (job.source_key !== job.target_key) {
          const targetExists = await this.storageProvider.exists(
            job.target_key,
          );
          if (!targetExists) {
            await this.storageProvider.move(job.source_key, job.target_key);
            const verified = await this.storageProvider.exists(job.target_key);
            if (!verified) {
              throw new Error(
                `Target file missing after move: ${job.target_key}`,
              );
            }
          } else {
            await this.storageProvider.delete(job.source_key);
          }
        }

        const nextStatus = job.target_key.startsWith("onboarding/")
          ? FileUploadStatus.ATTACHED
          : FileUploadStatus.ACTIVE;

        await this.prisma.file_upload.update({
          where: { uid: job.file_upload_uid },
          data: {
            storage_key: job.target_key,
            status: nextStatus,
          },
        });
        return;
      }

      case FileOutboxOperation.COPY: {
        if (!job.target_key) {
          throw new Error("COPY outbox job requires target_key");
        }
        await this.storageProvider.copy(job.source_key, job.target_key);
        const verified = await this.storageProvider.exists(job.target_key);
        if (!verified) {
          throw new Error(`Target file missing after copy: ${job.target_key}`);
        }
        return;
      }

      case FileOutboxOperation.DELETE: {
        await this.storageProvider.delete(job.source_key);
        await this.prisma.file_upload.update({
          where: { uid: job.file_upload_uid },
          data: {
            status:
              job.file_upload.status === FileUploadStatus.EXPIRED
                ? FileUploadStatus.EXPIRED
                : FileUploadStatus.DELETED,
            deleted_at: new Date(),
          },
        });
        return;
      }

      case FileOutboxOperation.MIGRATE_TO_S3: {
        const targetKey = job.target_key ?? job.source_key;
        const alreadyOnS3 = await this.s3StorageProvider.exists(targetKey);
        if (!alreadyOnS3) {
          const { stream } = await this.localStorageProvider.getObjectStream(
            job.source_key,
          );
          const chunks: Buffer[] = [];
          for await (const chunk of stream) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = Buffer.concat(chunks);
          await this.s3StorageProvider.upload({
            key: targetKey,
            body,
            mimeType: job.file_upload.mime_type,
          });
          const verified = await this.s3StorageProvider.exists(targetKey);
          if (!verified) {
            throw new Error(
              `S3 verification failed during migration for key: ${targetKey}`,
            );
          }
        }

        await this.prisma.file_upload.update({
          where: { uid: job.file_upload_uid },
          data: {
            storage_provider: StorageProviderType.S3,
            storage_key: targetKey,
          },
        });

        await this.localStorageProvider.delete(job.source_key);
        return;
      }
    }
  }
}
