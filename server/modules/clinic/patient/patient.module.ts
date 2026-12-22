import { Module } from "@nestjs/common";
import { ClinicPatientController } from "./patient.controller";
import { ClinicPatientService } from "./patient.service";
import { PrismaModule } from "../../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [ClinicPatientController],
  providers: [ClinicPatientService],
  exports: [ClinicPatientService],
})
export class ClinicPatientModule {}
