import { Module } from "@nestjs/common";
<<<<<<< HEAD
import { PrismaModule } from "../../prisma/prisma.module";
=======
>>>>>>> 0685b0b09dddcc71e72e2a9ac280f7e4b40f1c7e
import { OtpDeliveryService } from "../../../common/services/otp-delivery.service";
import { ClinicPatientController } from "./patient.controller";
import { ClinicPatientService } from "./patient.service";

@Module({
  imports: [PrismaModule],
  controllers: [ClinicPatientController],
  providers: [ClinicPatientService, OtpDeliveryService],
<<<<<<< HEAD
=======
  exports: [ClinicPatientService],
>>>>>>> 0685b0b09dddcc71e72e2a9ac280f7e4b40f1c7e
})
export class ClinicPatientModule {}
