"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClinicOnboardingController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const api_exception_filter_1 = require("../../../../common/api-exception.filter");
const api_response_1 = require("../../../../common/helper/api-response");
const onboarding_dto_1 = require("../dto/req/onboarding.dto");
const onboarding_rate_limit_guard_1 = require("../guards/onboarding-rate-limit.guard");
const onboarding_service_1 = require("../onboarding.service");
// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type
function successResponse(model, description) {
    return (0, swagger_1.ApiOkResponse)({
        description,
        schema: {
            type: "object",
            required: ["success", "data"],
            properties: {
                success: { type: "boolean", example: true },
                data: { $ref: (0, swagger_1.getSchemaPath)(model) },
            },
        },
    });
}
let ClinicOnboardingController = class ClinicOnboardingController {
    constructor(onboardingService) {
        this.onboardingService = onboardingService;
    }
    async checkOwnerExists(query) {
        const exists = await this.onboardingService.checkOwnerExists(query.email, query.phone);
        return (0, api_response_1.apiSuccess)({ exists });
    }
    async sendOtps(dto) {
        return (0, api_response_1.apiSuccess)(await this.onboardingService.sendOnboardingOtps(dto.email, dto.phone));
    }
    async verifyOtps(dto) {
        return (0, api_response_1.apiSuccess)(await this.onboardingService.verifyOnboardingOtps(dto));
    }
    submit(dto) {
        return this.onboardingService.submitOnboardingApplication(dto);
    }
};
exports.ClinicOnboardingController = ClinicOnboardingController;
__decorate([
    (0, common_1.Get)("owner/check"),
    (0, swagger_1.ApiOperation)({
        summary: "Check whether clinic owner contact details are registered",
    }),
    successResponse(onboarding_dto_1.CheckOnboardingOwnerResponseDto, "Whether the email or phone is already registered."),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [onboarding_dto_1.CheckOnboardingOwnerQueryDto]),
    __metadata("design:returntype", Promise)
], ClinicOnboardingController.prototype, "checkOwnerExists", null);
__decorate([
    (0, common_1.Post)("otp/send"),
    (0, swagger_1.ApiOperation)({
        summary: "Generate onboarding email and phone OTPs",
        description: "For local development, generated OTPs are printed to the server terminal.",
    }),
    successResponse(onboarding_dto_1.SendOnboardingOtpResponseDto, "Onboarding OTPs were generated."),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [onboarding_dto_1.SendOnboardingOtpDto]),
    __metadata("design:returntype", Promise)
], ClinicOnboardingController.prototype, "sendOtps", null);
__decorate([
    (0, common_1.Post)("otp/verify"),
    (0, swagger_1.ApiOperation)({
        summary: "Verify onboarding email and phone OTPs",
    }),
    successResponse(onboarding_dto_1.VerifyOnboardingOtpResponseDto, "Both onboarding OTPs were verified."),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [onboarding_dto_1.VerifyOnboardingOtpDto]),
    __metadata("design:returntype", Promise)
], ClinicOnboardingController.prototype, "verifyOtps", null);
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({
        summary: "Submit a clinic onboarding application",
        description: "Creates pending tenant entities and an owner account for platform review. Login remains disabled until approval.",
    }),
    (0, swagger_1.ApiCreatedResponse)({
        description: "Pending tenant entities were created for review.",
    }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [onboarding_dto_1.SubmitClinicOnboardingDto]),
    __metadata("design:returntype", void 0)
], ClinicOnboardingController.prototype, "submit", null);
exports.ClinicOnboardingController = ClinicOnboardingController = __decorate([
    (0, swagger_1.ApiTags)("Clinic onboarding"),
    (0, swagger_1.ApiExtraModels)(onboarding_dto_1.CheckOnboardingOwnerResponseDto, onboarding_dto_1.SendOnboardingOtpResponseDto, onboarding_dto_1.VerifyOnboardingOtpResponseDto),
    (0, common_1.Controller)("api/clinic/onboarding"),
    (0, common_1.UseFilters)(api_exception_filter_1.ApiExceptionFilter),
    (0, common_1.UseGuards)(onboarding_rate_limit_guard_1.OnboardingRateLimitGuard),
    __metadata("design:paramtypes", [onboarding_service_1.OnboardingService])
], ClinicOnboardingController);
