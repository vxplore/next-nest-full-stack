"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnboardingModule = void 0;
const common_1 = require("@nestjs/common");
const onboarding_approval_controller_1 = require("./controllers/onboarding-approval.controller");
const onboarding_controller_1 = require("./controllers/onboarding.controller");
const onboarding_service_1 = require("./onboarding.service");
const prisma_module_1 = require("../../prisma/prisma.module");
const auth_module_1 = require("../../admin/auth/auth.module");
const onboarding_rate_limit_guard_1 = require("./guards/onboarding-rate-limit.guard");
const otp_delivery_service_1 = require("../../../common/services/otp-delivery.service");
const file_upload_module_1 = require("../../file-upload/file-upload.module");
let OnboardingModule = class OnboardingModule {
};
exports.OnboardingModule = OnboardingModule;
exports.OnboardingModule = OnboardingModule = __decorate([
    (0, common_1.Module)({
        imports: [prisma_module_1.PrismaModule, auth_module_1.AuthModule, file_upload_module_1.FileUploadModule],
        controllers: [onboarding_approval_controller_1.OnboardingApprovalController, onboarding_controller_1.ClinicOnboardingController],
        providers: [onboarding_service_1.OnboardingService, onboarding_rate_limit_guard_1.OnboardingRateLimitGuard, otp_delivery_service_1.OtpDeliveryService],
        exports: [onboarding_service_1.OnboardingService],
    })
], OnboardingModule);
