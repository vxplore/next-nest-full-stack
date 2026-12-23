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
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const auth_guard_1 = require("./auth.guard");
const auth_service_1 = require("./auth.service");
const login_dto_1 = require("./dto/login.dto");
const signup_dto_1 = require("./dto/signup.dto");
const api_exception_filter_1 = require("../../../common/api-exception.filter");
const api_response_1 = require("../../../common/helper/api-response");
const same_origin_guard_1 = require("./same-origin.guard");
const auth_response_dto_1 = require("./dto/auth-response.dto");
const admin_management_dto_1 = require("./dto/admin-management.dto");
let AuthController = class AuthController {
    constructor(authService) {
        this.authService = authService;
    }
    login(data, request, response) {
        return this.authService.login(data, request, response);
    }
    signup(data, request) {
        return this.authService.signup(data, request.admin);
    }
    refresh(request, response) {
        return this.authService.refresh(request, response);
    }
    logout(request, response) {
        return this.authService.logout(request, response);
    }
    loginAttempts(request) {
        return this.authService.loginAttempts(request.admin);
    }
    me(request) {
        return (0, api_response_1.apiSuccess)(request.admin);
    }
    listAdmin(request) {
        return this.authService.listAdmins(request.admin);
    }
    updateAdmin(params, data, request) {
        return this.authService.updateAdmin(params.uid, data, request.admin);
    }
    deleteAdmin(params, request) {
        return this.authService.deleteAdmin(params.uid, request.admin);
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.Post)("login"),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: "Sign in and set session cookies" }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "Authenticated",
        type: auth_response_dto_1.AuthResponseDto,
    }),
    (0, swagger_1.ApiResponse)({ status: 401, description: "Invalid credentials" }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_dto_1.LoginDto, Object, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "login", null);
__decorate([
    (0, common_1.Post)("signup"),
    (0, common_1.UseGuards)(auth_guard_1.AdminAuthGuard),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    (0, swagger_1.ApiOperation)({ summary: "Create a platform admin (super admin only)" }),
    (0, swagger_1.ApiResponse)({
        status: 201,
        description: "Admin created",
        type: auth_response_dto_1.AuthResponseDto,
    }),
    (0, swagger_1.ApiResponse)({ status: 403, description: "Super admin required" }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [signup_dto_1.SignupDto, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "signup", null);
__decorate([
    (0, common_1.Post)("refresh"),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({ summary: "Rotate the refresh session cookie" }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "Session refreshed",
        type: auth_response_dto_1.AuthResponseDto,
    }),
    (0, swagger_1.ApiResponse)({ status: 401, description: "Invalid or expired session" }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "refresh", null);
__decorate([
    (0, common_1.Post)("logout"),
    (0, common_1.HttpCode)(200),
    (0, swagger_1.ApiOperation)({
        summary: "Revoke the current refresh session and clear cookies",
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "Logged out",
        type: auth_response_dto_1.AuthResponseDto,
    }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "logout", null);
__decorate([
    (0, common_1.Get)("login-attempts"),
    (0, common_1.UseGuards)(auth_guard_1.AdminAuthGuard),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    (0, swagger_1.ApiOperation)({
        summary: "List the latest login attempts (super admin only)",
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "Latest 50 login attempts",
        type: auth_response_dto_1.LoginAttemptsResponseDto,
    }),
    (0, swagger_1.ApiResponse)({ status: 403, description: "Super admin required" }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "loginAttempts", null);
__decorate([
    (0, common_1.Get)("me"),
    (0, common_1.UseGuards)(auth_guard_1.AdminAuthGuard),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    (0, swagger_1.ApiOperation)({ summary: "Get the authenticated admin identity" }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "Authenticated admin",
        type: auth_response_dto_1.AuthResponseDto,
    }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
__decorate([
    (0, common_1.Get)("list-admin"),
    (0, common_1.UseGuards)(auth_guard_1.AdminAuthGuard),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    (0, swagger_1.ApiOperation)({ summary: "List all platform admins (super admin only)" }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "All platform admins",
        type: auth_response_dto_1.AdminsResponseDto,
    }),
    (0, swagger_1.ApiResponse)({ status: 403, description: "Super admin required" }),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "listAdmin", null);
__decorate([
    (0, common_1.Patch)("admin/:uid"),
    (0, common_1.UseGuards)(auth_guard_1.AdminAuthGuard),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    (0, swagger_1.ApiOperation)({
        summary: "Update a normal platform admin (super admin only)",
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "Admin updated",
        type: auth_response_dto_1.AuthResponseDto,
    }),
    __param(0, (0, common_1.Param)()),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_management_dto_1.AdminUidParamDto,
        admin_management_dto_1.UpdateAdminDto, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "updateAdmin", null);
__decorate([
    (0, common_1.Delete)("admin/:uid"),
    (0, common_1.UseGuards)(auth_guard_1.AdminAuthGuard),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    (0, swagger_1.ApiOperation)({
        summary: "Delete a normal platform admin (super admin only)",
    }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: "Admin deleted",
        type: auth_response_dto_1.AuthResponseDto,
    }),
    __param(0, (0, common_1.Param)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [admin_management_dto_1.AdminUidParamDto, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "deleteAdmin", null);
exports.AuthController = AuthController = __decorate([
    (0, swagger_1.ApiTags)("Platform admin authentication"),
    (0, common_1.Controller)("api/admin/auth"),
    (0, common_1.UseGuards)(same_origin_guard_1.SameOriginGuard),
    (0, common_1.UseFilters)(api_exception_filter_1.ApiExceptionFilter),
    (0, swagger_1.ApiResponse)({
        status: 401,
        description: "Authentication required or session invalid",
        type: auth_response_dto_1.ErrorResponseDto,
    }),
    (0, swagger_1.ApiResponse)({
        status: 403,
        description: "Operation not permitted",
        type: auth_response_dto_1.ErrorResponseDto,
    }),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
