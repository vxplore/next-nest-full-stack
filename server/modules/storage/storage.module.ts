import { Global, Module } from "@nestjs/common";
import { LocalStorageProvider } from "./providers/local-storage.provider";
import { S3StorageProvider } from "./providers/s3-storage.provider";
import { StorageConfigService } from "./storage.config";
import { StorageController } from "./storage.controller";
import { STORAGE_PROVIDER, StorageProvider } from "./storage.provider";

@Global()
@Module({
  controllers: [StorageController],
  providers: [
    StorageConfigService,
    LocalStorageProvider,
    S3StorageProvider,
    {
      provide: STORAGE_PROVIDER,
      inject: [StorageConfigService, LocalStorageProvider, S3StorageProvider],
      useFactory: (
        config: StorageConfigService,
        localProvider: LocalStorageProvider,
        s3Provider: S3StorageProvider,
      ): StorageProvider => {
        return config.provider === "S3" ? s3Provider : localProvider;
      },
    },
  ],
  exports: [
    STORAGE_PROVIDER,
    StorageConfigService,
    LocalStorageProvider,
    S3StorageProvider,
  ],
})
export class StorageModule {}
