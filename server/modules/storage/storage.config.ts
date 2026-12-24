import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomBytes } from "crypto";
import path from "path";
import { StorageProviderName } from "./storage.provider";

const DEFAULT_LOCAL_ROOT = path.resolve(
  process.cwd(),
  "server",
  "uploads",
  "storage",
);
const DEFAULT_SIGNED_URL_TTL_SECONDS = 300;
const DEFAULT_MULTIPART_THRESHOLD_BYTES = 5 * 1024 * 1024;

@Injectable()
export class StorageConfigService {
  private readonly fallbackSignedUrlSecret = randomBytes(32).toString("hex");

  constructor(private readonly configService: ConfigService) {}

  get provider(): StorageProviderName {
    const raw = (this.configService.get<string>("STORAGE_PROVIDER") ?? "LOCAL")
      .trim()
      .toUpperCase();
    if (raw === "S3") return "S3";
    return "LOCAL";
  }

  get localStorageRoot(): string {
    const configured = this.configService.get<string>("LOCAL_STORAGE_ROOT");
    return configured?.trim()
      ? path.resolve(configured.trim())
      : DEFAULT_LOCAL_ROOT;
  }

  get signedUrlSecret(): string {
    return (
      this.configService.get<string>("STORAGE_SIGNED_URL_SECRET")?.trim() ||
      this.configService.get<string>("ADMIN_ACCESS_TOKEN_SECRET")?.trim() ||
      this.configService.get<string>("CLINIC_ACCESS_TOKEN_SECRET")?.trim() ||
      this.fallbackSignedUrlSecret
    );
  }

  get defaultSignedUrlTtlSeconds(): number {
    const parsed = Number(
      this.configService.get<string>("STORAGE_SIGNED_URL_TTL_SECONDS"),
    );
    return Number.isFinite(parsed) && parsed > 0
      ? Math.floor(parsed)
      : DEFAULT_SIGNED_URL_TTL_SECONDS;
  }

  get awsRegion(): string {
    return this.configService.get<string>("AWS_REGION")?.trim() ?? "";
  }

  get awsS3Bucket(): string {
    return this.configService.get<string>("AWS_S3_BUCKET")?.trim() ?? "";
  }

  get s3MultipartThresholdBytes(): number {
    const parsed = Number(
      this.configService.get<string>("S3_MULTIPART_THRESHOLD_BYTES"),
    );
    return Number.isFinite(parsed) && parsed > 0
      ? Math.floor(parsed)
      : DEFAULT_MULTIPART_THRESHOLD_BYTES;
  }
}
