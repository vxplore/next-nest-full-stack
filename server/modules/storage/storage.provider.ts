import { Readable } from "stream";

export const STORAGE_PROVIDER = Symbol("STORAGE_PROVIDER");

export type StorageProviderName = "LOCAL" | "S3";

export interface UploadObjectParams {
  key: string;
  body: Buffer;
  mimeType: string;
  metadata?: Record<string, string>;
}

export interface UploadObjectResult {
  provider: StorageProviderName;
  key: string;
  size: number;
  etag?: string;
}

export interface SignedUrlOptions {
  action?: "get" | "put";
  expiresInSeconds?: number;
  contentType?: string;
  downloadFilename?: string;
}

export interface StorageObjectStream {
  stream: Readable;
  size?: number;
}

export interface StorageProvider {
  readonly providerName: StorageProviderName;

  upload(params: UploadObjectParams): Promise<UploadObjectResult>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  getSignedUrl(key: string, options?: SignedUrlOptions): Promise<string>;
  move(sourceKey: string, destinationKey: string): Promise<void>;
  copy(sourceKey: string, destinationKey: string): Promise<void>;
  getObjectStream?(key: string): Promise<StorageObjectStream>;
}
