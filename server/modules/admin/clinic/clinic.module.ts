import { Module } from "@nestjs/common";
import { FileUploadModule } from "../../file-upload/file-upload.module";
import { PrismaModule } from "../../prisma/prisma.module";
import { AuthModule } from "../auth/auth.module";
import { SuperAdminGuard } from "../pharmacy/super-admin.guard";
import { ClinicController } from "./clinic.controller";
import { ClinicService } from "./clinic.service";

@Module({
  imports: [AuthModule, PrismaModule, FileUploadModule],
  controllers: [ClinicController],
  providers: [ClinicService, SuperAdminGuard],
})
export class AdminClinicModule {}
