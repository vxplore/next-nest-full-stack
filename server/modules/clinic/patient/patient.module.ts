import { Module } from "@nestjs/common";
import { PrismaModule } from "../../prisma/prisma.module";
import { OtpDeliveryService } from "../../../common/services/otp-delivery.service";
import { ClinicPatientController } from "./patient.controller";
import { ClinicPatientService } from "./patient.service";

@Module({
  imports: [PrismaModule],
  controllers: [ClinicPatientController],
  providers: [ClinicPatientService, OtpDeliveryService],
  exports: [ClinicPatientService],
})
export class ClinicPatientModule {}
