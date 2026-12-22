import { Module } from "@nestjs/common";
import { ClinicAuthModule } from "./auth/clinic-auth.module";
import { OnboardingModule } from "./onboarding/onboarding.module";
import { ClinicPatientModule } from "./patient/patient.module";

@Module({
  imports: [ClinicAuthModule, OnboardingModule, ClinicPatientModule],
})
export class ClinicModule {}
