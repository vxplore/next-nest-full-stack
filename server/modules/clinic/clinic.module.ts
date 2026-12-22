import { Module } from "@nestjs/common";
import { ClinicAuthModule } from "./auth/clinic-auth.module";
import { OnboardingModule } from "./onboarding/onboarding.module";

@Module({
  imports: [ClinicAuthModule, OnboardingModule],
})
export class ClinicModule {}
