import { Module } from "@nestjs/common";
import { AuthModule } from "../admin/auth/auth.module";
import { ClinicAuthModule } from "../clinic/auth/clinic-auth.module";
import { FileOutboxService } from "./file-outbox.service";
import { FileUploadController } from "./file-upload.controller";
import { FileUploadService } from "./file-upload.service";

@Module({
  imports: [AuthModule, ClinicAuthModule],
  controllers: [FileUploadController],
  providers: [FileUploadService, FileOutboxService],
  exports: [FileUploadService, FileOutboxService],
})
export class FileUploadModule {}
