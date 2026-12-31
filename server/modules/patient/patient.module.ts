import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { OtpDeliveryService } from "../../common/services/otp-delivery.service";
import { PatientController } from "./patient.controller";
import { PatientService } from "./patient.service";
import { PatientAuthGuard } from "./guards/patient-auth.guard";

@Module({
  imports: [PrismaModule],
  controllers: [PatientController],
  providers: [PatientService, OtpDeliveryService, PatientAuthGuard],
  exports: [PatientService],
})
export class PatientModule {}
