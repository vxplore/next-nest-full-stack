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
exports.CentralAccountController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const api_exception_filter_1 = require("../../../common/api-exception.filter");
const api_response_1 = require("../../../common/helper/api-response");
const auth_guard_1 = require("../auth/auth.guard");
const auth_response_dto_1 = require("../auth/dto/auth-response.dto");
const same_origin_guard_1 = require("../auth/same-origin.guard");
const centralAccount_dto_1 = require("./dto/centralAccount.dto");
const centralAccount_guard_1 = require("./centralAccount.guard");
const centralAccount_service_1 = require("./centralAccount.service");
let CentralAccountController = class CentralAccountController {
    constructor(service) {
        this.service = service;
    }
    async list(query) {
        return (0, api_response_1.apiSuccess)(await this.service.list(query));
    }
};
exports.CentralAccountController = CentralAccountController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
        summary: "List central accounts with pagination and filters",
    }),
    (0, swagger_1.ApiResponse)({ status: 200, type: centralAccount_dto_1.CentralAccountResponseDto }),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [centralAccount_dto_1.CentralAccountListQueryDto]),
    __metadata("design:returntype", Promise)
], CentralAccountController.prototype, "list", null);
exports.CentralAccountController = CentralAccountController = __decorate([
    (0, swagger_1.ApiExtraModels)(centralAccount_dto_1.CentralAccountResponseDto),
    (0, swagger_1.ApiTags)("Platform admin central accounts"),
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
    (0, common_1.UseGuards)(same_origin_guard_1.SameOriginGuard, auth_guard_1.AdminAuthGuard, centralAccount_guard_1.CentralAccountGuard),
    (0, common_1.Controller)("api/admin/central-accounts"),
    __metadata("design:paramtypes", [centralAccount_service_1.CentralAccountService])
], CentralAccountController);
