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
exports.OrganizationUserController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const api_exception_filter_1 = require("../../../common/api-exception.filter");
const api_response_1 = require("../../../common/helper/api-response");
const auth_guard_1 = require("../auth/auth.guard");
const auth_response_dto_1 = require("../auth/dto/auth-response.dto");
const same_origin_guard_1 = require("../auth/same-origin.guard");
const organizationUser_dto_1 = require("./dto/organizationUser.dto");
const organizationUser_guard_1 = require("./organizationUser.guard");
const organizationUser_service_1 = require("./organizationUser.service");
let OrganizationUserController = class OrganizationUserController {
    constructor(service) {
        this.service = service;
    }
    async list(query) {
        return (0, api_response_1.apiSuccess)(await this.service.list(query));
    }
    async listByOrganization(params, query) {
        return (0, api_response_1.apiSuccess)(await this.service.list(query, params.organizationUid));
    }
};
exports.OrganizationUserController = OrganizationUserController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
        summary: "List organization users with pagination and filters",
    }),
    (0, swagger_1.ApiResponse)({ status: 200, type: organizationUser_dto_1.OrganizationUserResponseDto }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [organizationUser_dto_1.OrganizationUserListQueryDto]),
    __metadata("design:returntype", Promise)
], OrganizationUserController.prototype, "list", null);
__decorate([
    (0, common_1.Get)("by-organization/:organizationUid"),
    (0, swagger_1.ApiOperation)({
        summary: "List users associated with an organization",
    }),
    (0, swagger_1.ApiResponse)({ status: 200, type: organizationUser_dto_1.OrganizationUserResponseDto }),
    __param(0, (0, common_1.Param)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [organizationUser_dto_1.OrganizationUserOrganizationParamDto,
        organizationUser_dto_1.OrganizationUserListQueryDto]),
    __metadata("design:returntype", Promise)
], OrganizationUserController.prototype, "listByOrganization", null);
exports.OrganizationUserController = OrganizationUserController = __decorate([
    (0, swagger_1.ApiExtraModels)(organizationUser_dto_1.OrganizationUserResponseDto),
    (0, swagger_1.ApiTags)("Platform admin organization users"),
    (0, swagger_1.ApiCookieAuth)("platform_admin_access"),
    (0, swagger_1.ApiResponse)({
        status: 401,
        type: auth_response_dto_1.ErrorResponseDto,
        description: "Authentication required",
    }),
    (0, swagger_1.ApiResponse)({
        status: 403,
        type: auth_response_dto_1.ErrorResponseDto,
        description: "Super admin required",
    }),
    (0, common_1.UseFilters)(api_exception_filter_1.ApiExceptionFilter),
    (0, common_1.UseGuards)(same_origin_guard_1.SameOriginGuard, auth_guard_1.AdminAuthGuard, organizationUser_guard_1.OrganizationUserGuard),
    (0, common_1.Controller)("api/admin/organization-users"),
    __metadata("design:paramtypes", [organizationUser_service_1.OrganizationUserService])
], OrganizationUserController);
