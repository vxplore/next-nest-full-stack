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
exports.ClinicAuthController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const api_exception_filter_1 = require("../../../common/api-exception.filter");
const same_origin_guard_1 = require("../../admin/auth/same-origin.guard");
const clinic_auth_service_1 = require("./clinic-auth.service");
const clinic_login_dto_1 = require("./dto/clinic-login.dto");
let ClinicAuthController = class ClinicAuthController {
    constructor(clinicAuthService) {
        this.clinicAuthService = clinicAuthService;
    }
    login(dto, request, response) {
        return this.clinicAuthService.login(dto, request, response);
    }
    refresh(request, response) {
        return this.clinicAuthService.refresh(request, response);
    }
    logout(request, response) {
        return this.clinicAuthService.logout(request, response);
    }
};
exports.ClinicAuthController = ClinicAuthController;
__decorate([
    (0, common_1.Post)("clinic/login"),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: "Sign in to an approved clinic workspace" }),
    (0, swagger_1.ApiResponse)({ status: 200, description: "Login cookies were set" }),
    (0, swagger_1.ApiResponse)({ status: 403, description: "Clinic account is pending review" }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [clinic_login_dto_1.ClinicLoginDto, Object, Object]),
    __metadata("design:returntype", void 0)
], ClinicAuthController.prototype, "login", null);
__decorate([
    (0, common_1.Post)("refresh"),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiCookieAuth)("clinic_refresh_token"),
    (0, swagger_1.ApiOperation)({ summary: "Rotate the clinic refresh session" }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ClinicAuthController.prototype, "refresh", null);
__decorate([
    (0, common_1.Post)("logout"),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiCookieAuth)("clinic_refresh_token"),
    (0, swagger_1.ApiOperation)({ summary: "Revoke and clear the clinic session" }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ClinicAuthController.prototype, "logout", null);
exports.ClinicAuthController = ClinicAuthController = __decorate([
    (0, swagger_1.ApiTags)("Clinic authentication"),
    (0, common_1.Controller)("api/auth"),
    (0, common_1.UseFilters)(api_exception_filter_1.ApiExceptionFilter),
    (0, common_1.UseGuards)(same_origin_guard_1.SameOriginGuard),
    __metadata("design:paramtypes", [clinic_auth_service_1.ClinicAuthService])
], ClinicAuthController);
