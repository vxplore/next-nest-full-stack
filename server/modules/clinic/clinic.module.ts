import { Module } from "@nestjs/common";
import { ClinicAuthModule } from "./auth/clinic-auth.module";
import { OnboardingModule } from "./onboarding/onboarding.module";
import { ClinicPatientModule } from "./patient/patient.module";
import { FormsModule } from "./forms/forms.module";

@Module({
  imports: [
    ClinicAuthModule,
    OnboardingModule,
    ClinicPatientModule,
    FormsModule,
  ],
})
export class ClinicModule {}
