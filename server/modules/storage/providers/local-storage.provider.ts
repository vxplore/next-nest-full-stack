import { Injectable, NotFoundException } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "crypto";
import { createReadStream } from "fs";
import * as fs from "fs/promises";
import path from "path";
import { StorageConfigService } from "../storage.config";
import { normalizeStorageKey } from "../storage-keys";
import {
  SignedUrlOptions,
  StorageObjectStream,
  StorageProvider,
  UploadObjectParams,
  UploadObjectResult,
} from "../storage.provider";

export interface LocalSignedUrlPayload {
  key: string;
  action: "get" | "put";
  exp: number;
  downloadFilename?: string;
}

@Injectable()
export class LocalStorageProvider implements StorageProvider {
  readonly providerName = "LOCAL" as const;

  constructor(private readonly config: StorageConfigService) {}

  private get rootDir(): string {
    return this.config.localStorageRoot;
  }

  resolveSafePath(key: string): string {
    const normalized = normalizeStorageKey(key);
    const root = path.resolve(this.rootDir);
    const resolved = path.resolve(root, normalized);
    if (resolved !== root && !resolved.startsWith(root + path.sep)) {
      throw new Error(`Storage path escapes root directory: ${key}`);
    }
    return resolved;
  }

  async upload(params: UploadObjectParams): Promise<UploadObjectResult> {
    const normalizedKey = normalizeStorageKey(params.key);
    const targetPath = this.resolveSafePath(normalizedKey);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });

    const tempWritePath = `${targetPath}.${Date.now()}.tmp`;
    await fs.writeFile(tempWritePath, params.body);
    await fs.rename(tempWritePath, targetPath);

    return {
      provider: this.providerName,
      key: normalizedKey,
      size: params.body.byteLength,
    };
  }

  async delete(key: string): Promise<void> {
    const targetPath = this.resolveSafePath(key);
    try {
      await fs.unlink(targetPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code !== "ENOENT") {
        throw error;
      }
    }
  }

  async exists(key: string): Promise<boolean> {
    const targetPath = this.resolveSafePath(key);
    try {
      const stat = await fs.stat(targetPath);
      return stat.isFile();
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
        return false;
      }
      throw error;
    }
  }

  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const sourcePath = this.resolveSafePath(sourceKey);
    const destPath = this.resolveSafePath(destinationKey);
    await fs.mkdir(path.dirname(destPath), { recursive: true });
    await fs.copyFile(sourcePath, destPath);
  }

  async move(sourceKey: string, destinationKey: string): Promise<void> {
    const sourcePath = this.resolveSafePath(sourceKey);
    const destPath = this.resolveSafePath(destinationKey);
    if (sourcePath === destPath) return;

    await fs.mkdir(path.dirname(destPath), { recursive: true });
    try {
      await fs.rename(sourcePath, destPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === "EXDEV") {
        await fs.copyFile(sourcePath, destPath);
        await fs.unlink(sourcePath);
        return;
      }
      throw error;
    }
  }

  async getSignedUrl(key: string, options?: SignedUrlOptions): Promise<string> {
    const normalizedKey = normalizeStorageKey(key);
    const ttl =
      options?.expiresInSeconds ?? this.config.defaultSignedUrlTtlSeconds;
    const payload: LocalSignedUrlPayload = {
      key: normalizedKey,
      action: options?.action ?? "get",
      exp: Math.floor(Date.now() / 1000) + ttl,
      ...(options?.downloadFilename
        ? { downloadFilename: options.downloadFilename }
        : {}),
    };
    const token = this.signPayload(payload);
    return `/api/storage/signed?token=${encodeURIComponent(token)}`;
  }

  async getObjectStream(key: string): Promise<StorageObjectStream> {
    const targetPath = this.resolveSafePath(key);
    try {
      const stat = await fs.stat(targetPath);
      if (!stat.isFile()) {
        throw new NotFoundException("Stored file not found");
      }
      return {
        stream: createReadStream(targetPath),
        size: stat.size,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
        throw new NotFoundException("Stored file not found");
      }
      throw error;
    }
  }

  signPayload(payload: LocalSignedUrlPayload): string {
    const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
      "base64url",
    );
    const signature = createHmac("sha256", this.config.signedUrlSecret)
      .update(encoded)
      .digest("base64url");
    return `${encoded}.${signature}`;
  }

  verifySignedToken(token: string): LocalSignedUrlPayload | null {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, signature] = parts;
    if (!encoded || !signature) return null;

    const expected = createHmac("sha256", this.config.signedUrlSecret)
      .update(encoded)
      .digest("base64url");

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");
    if (
      sigBuf.length !== expectedBuf.length ||
      !timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return null;
    }

    try {
      const parsed = JSON.parse(
        Buffer.from(encoded, "base64url").toString("utf8"),
      ) as LocalSignedUrlPayload;
      if (
        !parsed ||
        typeof parsed.key !== "string" ||
        typeof parsed.exp !== "number" ||
        parsed.exp <= Math.floor(Date.now() / 1000)
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
