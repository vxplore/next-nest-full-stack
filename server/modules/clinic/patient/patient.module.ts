import { Module } from "@nestjs/common";
import { OtpDeliveryService } from "../../../common/services/otp-delivery.service";
import { ClinicPatientController } from "./patient.controller";
import { ClinicPatientService } from "./patient.service";
import { PrismaModule } from "../../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [ClinicPatientController],
  providers: [ClinicPatientService, OtpDeliveryService],
  exports: [ClinicPatientService],
})
export class ClinicPatientModule {}
