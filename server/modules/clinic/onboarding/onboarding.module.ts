import { Module } from "@nestjs/common";
import { OnboardingApprovalController } from "./controllers/onboarding-approval.controller";
import { ClinicOnboardingController } from "./controllers/onboarding.controller";
import { OnboardingService } from "./onboarding.service";
import { PrismaModule } from "../../prisma/prisma.module";
import { AuthModule as AdminAuthModule } from "../../admin/auth/auth.module";
import { OnboardingRateLimitGuard } from "./guards/onboarding-rate-limit.guard";
import { OtpDeliveryService } from "../../../common/services/otp-delivery.service";
import { FileUploadModule } from "../../file-upload/file-upload.module";

@Module({
  imports: [PrismaModule, AdminAuthModule, FileUploadModule],
  controllers: [OnboardingApprovalController, ClinicOnboardingController],
  providers: [OnboardingService, OnboardingRateLimitGuard, OtpDeliveryService],
  exports: [OnboardingService],
})
export class OnboardingModule {}
