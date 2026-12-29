import { Module } from "@nestjs/common";
import { ClinicAuthModule } from "../../clinic/auth/clinic-auth.module";
import { FileUploadModule } from "../../file-upload/file-upload.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { AuthModule } from "../auth/auth.module";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { ClinicController } from "./clinic.controller";
import { ClinicService } from "./clinic.service";

@Module({
  imports: [AuthModule, PrismaModule, FileUploadModule, ClinicAuthModule],
  controllers: [ClinicController],
  providers: [ClinicService, SuperAdminGuard],
})
export class AdminClinicModule {}
