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
exports.OnboardingApprovalController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const api_exception_filter_1 = require("../../../../common/api-exception.filter");
const auth_guard_1 = require("../../../admin/auth/auth.guard");
const same_origin_guard_1 = require("../../../admin/auth/same-origin.guard");
const approve_onboarding_dto_1 = require("../dto/req/approve-onboarding.dto");
const onboarding_service_1 = require("../onboarding.service");
let OnboardingApprovalController = class OnboardingApprovalController {
    constructor(onboardingService) {
        this.onboardingService = onboardingService;
    }
    approve(params, request) {
        return this.onboardingService.approveOnboarding(params.centralAccountUid, request.admin.uid);
    }
};
exports.OnboardingApprovalController = OnboardingApprovalController;
__decorate([
    (0, common_1.Patch)(":centralAccountUid/approve"),
    (0, swagger_1.ApiOperation)({ summary: "Approve a pending clinic onboarding" }),
    __param(0, (0, common_1.Param)(new common_1.ValidationPipe({ transform: true, whitelist: true }))),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [approve_onboarding_dto_1.ApproveOnboardingParamDto, Object]),
    __metadata("design:returntype", void 0)
], OnboardingApprovalController.prototype, "approve", null);
exports.OnboardingApprovalController = OnboardingApprovalController = __decorate([
    (0, swagger_1.ApiTags)("Clinic onboarding administration"),
    (0, common_1.Controller)("api/admin/onboarding"),
    (0, common_1.UseFilters)(api_exception_filter_1.ApiExceptionFilter),
    (0, common_1.UseGuards)(same_origin_guard_1.SameOriginGuard, auth_guard_1.AdminAuthGuard),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    __metadata("design:paramtypes", [onboarding_service_1.OnboardingService])
], OnboardingApprovalController);
