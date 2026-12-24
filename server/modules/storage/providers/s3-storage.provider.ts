import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { StorageConfigService } from "../storage.config";
import { normalizeStorageKey } from "../storage-keys";
import {
  SignedUrlOptions,
  StorageProvider,
  UploadObjectParams,
  UploadObjectResult,
} from "../storage.provider";

type AwsS3Runtime = {
  client: {
    send(command: unknown): Promise<unknown>;
  };
  commands: {
    PutObjectCommand: new (input: Record<string, unknown>) => unknown;
    DeleteObjectCommand: new (input: Record<string, unknown>) => unknown;
    HeadObjectCommand: new (input: Record<string, unknown>) => unknown;
    CopyObjectCommand: new (input: Record<string, unknown>) => unknown;
    GetObjectCommand: new (input: Record<string, unknown>) => unknown;
  };
  getSignedUrl: (
    client: unknown,
    command: unknown,
    options: { expiresIn: number },
  ) => Promise<string>;
  Upload?: new (input: Record<string, unknown>) => {
    done(): Promise<{ ETag?: string }>;
  };
};

/**
 * Architecture-ready AWS S3 provider using AWS SDK v3.
 * Uses IAM default credential chain (no static credentials in code or frontend)
 * and private bucket object keys. Dynamically loads @aws-sdk/* only when S3
 * is selected so local development works without AWS SDKs or credentials.
 */
@Injectable()
export class S3StorageProvider implements StorageProvider {
  readonly providerName = "S3" as const;
  private runtimePromise: Promise<AwsS3Runtime> | null = null;

  constructor(private readonly config: StorageConfigService) {}

  private assertConfigured(): { region: string; bucket: string } {
    const region = this.config.awsRegion;
    const bucket = this.config.awsS3Bucket;
    if (!region || !bucket) {
      throw new ServiceUnavailableException(
        "AWS S3 storage requires AWS_REGION and AWS_S3_BUCKET to be configured.",
      );
    }
    return { region, bucket };
  }

  private async getRuntime(): Promise<AwsS3Runtime> {
    const { region } = this.assertConfigured();
    if (!this.runtimePromise) {
      this.runtimePromise = this.loadRuntime(region);
    }
    return this.runtimePromise;
  }

  private async loadRuntime(region: string): Promise<AwsS3Runtime> {
    try {
      const dynamicImport = new Function(
        "specifier",
        "return import(specifier)",
      ) as (specifier: string) => Promise<Record<string, unknown>>;

      const s3Pkg = await dynamicImport("@aws-sdk/client-s3");
      const presignerPkg = await dynamicImport("@aws-sdk/s3-request-presigner");
      let libStoragePkg: Record<string, unknown> | null = null;
      try {
        libStoragePkg = await dynamicImport("@aws-sdk/lib-storage");
      } catch {
        libStoragePkg = null;
      }

      const S3Client = s3Pkg.S3Client as new (
        cfg: Record<string, unknown>,
      ) => AwsS3Runtime["client"];

      return {
        client: new S3Client({ region }),
        commands: {
          PutObjectCommand:
            s3Pkg.PutObjectCommand as AwsS3Runtime["commands"]["PutObjectCommand"],
          DeleteObjectCommand:
            s3Pkg.DeleteObjectCommand as AwsS3Runtime["commands"]["DeleteObjectCommand"],
          HeadObjectCommand:
            s3Pkg.HeadObjectCommand as AwsS3Runtime["commands"]["HeadObjectCommand"],
          CopyObjectCommand:
            s3Pkg.CopyObjectCommand as AwsS3Runtime["commands"]["CopyObjectCommand"],
          GetObjectCommand:
            s3Pkg.GetObjectCommand as AwsS3Runtime["commands"]["GetObjectCommand"],
        },
        getSignedUrl: presignerPkg.getSignedUrl as AwsS3Runtime["getSignedUrl"],
        Upload: libStoragePkg?.Upload as AwsS3Runtime["Upload"],
      };
    } catch {
      this.runtimePromise = null;
      throw new ServiceUnavailableException(
        "AWS SDK v3 packages (@aws-sdk/client-s3, @aws-sdk/s3-request-presigner) are not installed.",
      );
    }
  }

  async upload(params: UploadObjectParams): Promise<UploadObjectResult> {
    const { bucket } = this.assertConfigured();
    const { client, commands, Upload } = await this.getRuntime();
    const key = normalizeStorageKey(params.key);

    if (
      Upload &&
      params.body.byteLength >= this.config.s3MultipartThresholdBytes
    ) {
      const upload = new Upload({
        client,
        params: {
          Bucket: bucket,
          Key: key,
          Body: params.body,
          ContentType: params.mimeType,
          Metadata: params.metadata,
        },
      });
      const result = await upload.done();
      return {
        provider: this.providerName,
        key,
        size: params.body.byteLength,
        etag: result.ETag,
      };
    }

    const result = (await client.send(
      new commands.PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: params.body,
        ContentType: params.mimeType,
        Metadata: params.metadata,
      }),
    )) as { ETag?: string };

    return {
      provider: this.providerName,
      key,
      size: params.body.byteLength,
      etag: result?.ETag,
    };
  }

  async delete(key: string): Promise<void> {
    const { bucket } = this.assertConfigured();
    const { client, commands } = await this.getRuntime();
    await client.send(
      new commands.DeleteObjectCommand({
        Bucket: bucket,
        Key: normalizeStorageKey(key),
      }),
    );
  }

  async exists(key: string): Promise<boolean> {
    const { bucket } = this.assertConfigured();
    const { client, commands } = await this.getRuntime();
    try {
      await client.send(
        new commands.HeadObjectCommand({
          Bucket: bucket,
          Key: normalizeStorageKey(key),
        }),
      );
      return true;
    } catch (error) {
      const status = (
        error as { $metadata?: { httpStatusCode?: number }; name?: string }
      )?.$metadata?.httpStatusCode;
      const name = (error as { name?: string })?.name;
      if (status === 404 || name === "NotFound") {
        return false;
      }
      throw error;
    }
  }

  async copy(sourceKey: string, destinationKey: string): Promise<void> {
    const { bucket } = this.assertConfigured();
    const { client, commands } = await this.getRuntime();
    const encodedSource = `${bucket}/${normalizeStorageKey(sourceKey)
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;

    await client.send(
      new commands.CopyObjectCommand({
        Bucket: bucket,
        CopySource: encodedSource,
        Key: normalizeStorageKey(destinationKey),
      }),
    );
  }

  async move(sourceKey: string, destinationKey: string): Promise<void> {
    const normalizedSource = normalizeStorageKey(sourceKey);
    const normalizedDest = normalizeStorageKey(destinationKey);
    if (normalizedSource === normalizedDest) return;

    await this.copy(normalizedSource, normalizedDest);
    const copied = await this.exists(normalizedDest);
    if (!copied) {
      throw new Error(
        `S3 copy verification failed for destination key: ${normalizedDest}`,
      );
    }
    await this.delete(normalizedSource);
  }

  async getSignedUrl(key: string, options?: SignedUrlOptions): Promise<string> {
    const { bucket } = this.assertConfigured();
    const { client, commands, getSignedUrl } = await this.getRuntime();
    const normalizedKey = normalizeStorageKey(key);
    const expiresIn =
      options?.expiresInSeconds ?? this.config.defaultSignedUrlTtlSeconds;

    const command =
      options?.action === "put"
        ? new commands.PutObjectCommand({
            Bucket: bucket,
            Key: normalizedKey,
            ...(options.contentType
              ? { ContentType: options.contentType }
              : {}),
          })
        : new commands.GetObjectCommand({
            Bucket: bucket,
            Key: normalizedKey,
            ...(options?.downloadFilename
              ? {
                  ResponseContentDisposition: `attachment; filename="${options.downloadFilename.replace(/"/g, "")}"`,
                }
              : {}),
          });

    return getSignedUrl(client, command, { expiresIn });
  }
}
