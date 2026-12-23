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
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrganizationUserResponseDto = exports.OrganizationUserListDataDto = exports.OrganizationUserSummaryDto = exports.OrganizationUserRecordDto = exports.OrganizationUserOrganizationParamDto = exports.OrganizationUserListQueryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const client_1 = require("../../../../../prisma/generated/prisma/client");
const pagination_dto_1 = require("../../../../common/dto/pagination.dto");
class OrganizationUserListQueryDto extends pagination_dto_1.PaginationQueryDto {
}
exports.OrganizationUserListQueryDto = OrganizationUserListQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        maxLength: 120,
        description: "Search by name, email, UID, or central account UID",
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], OrganizationUserListQueryDto.prototype, "search", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: client_1.Status }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(client_1.Status),
    __metadata("design:type", String)
], OrganizationUserListQueryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: client_1.OrganizationUserType }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(client_1.OrganizationUserType),
    __metadata("design:type", String)
], OrganizationUserListQueryDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        maxLength: 120,
        description: "Filter by central account UID",
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], OrganizationUserListQueryDto.prototype, "central_account_uid", void 0);
class OrganizationUserOrganizationParamDto {
}
exports.OrganizationUserOrganizationParamDto = OrganizationUserOrganizationParamDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], OrganizationUserOrganizationParamDto.prototype, "organizationUid", void 0);
class OrganizationUserRecordDto {
}
exports.OrganizationUserRecordDto = OrganizationUserRecordDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationUserRecordDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], OrganizationUserRecordDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], OrganizationUserRecordDto.prototype, "central_account_uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], OrganizationUserRecordDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.OrganizationUserType }),
    __metadata("design:type", String)
], OrganizationUserRecordDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ format: "email" }),
    __metadata("design:type", String)
], OrganizationUserRecordDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.Status }),
    __metadata("design:type", String)
], OrganizationUserRecordDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time", nullable: true }),
    __metadata("design:type", Object)
], OrganizationUserRecordDto.prototype, "deleted_at", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time", nullable: true }),
    __metadata("design:type", Object)
], OrganizationUserRecordDto.prototype, "last_login_at", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, nullable: true }),
    __metadata("design:type", Object)
], OrganizationUserRecordDto.prototype, "created_by", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.CreatedByUserType, nullable: true }),
    __metadata("design:type", Object)
], OrganizationUserRecordDto.prototype, "created_by_user_type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time" }),
    __metadata("design:type", Date)
], OrganizationUserRecordDto.prototype, "created_at", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time" }),
    __metadata("design:type", Date)
], OrganizationUserRecordDto.prototype, "updated_at", void 0);
class OrganizationUserSummaryDto {
}
exports.OrganizationUserSummaryDto = OrganizationUserSummaryDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationUserSummaryDto.prototype, "users", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationUserSummaryDto.prototype, "active", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationUserSummaryDto.prototype, "pending", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationUserSummaryDto.prototype, "centralAccounts", void 0);
class OrganizationUserListDataDto {
}
exports.OrganizationUserListDataDto = OrganizationUserListDataDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: [OrganizationUserRecordDto] }),
    __metadata("design:type", Array)
], OrganizationUserListDataDto.prototype, "items", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: pagination_dto_1.PaginationMetaDto }),
    __metadata("design:type", pagination_dto_1.PaginationMetaDto)
], OrganizationUserListDataDto.prototype, "meta", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: OrganizationUserSummaryDto }),
    __metadata("design:type", OrganizationUserSummaryDto)
], OrganizationUserListDataDto.prototype, "summary", void 0);
class OrganizationUserResponseDto {
}
exports.OrganizationUserResponseDto = OrganizationUserResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], OrganizationUserResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: OrganizationUserListDataDto }),
    __metadata("design:type", OrganizationUserListDataDto)
], OrganizationUserResponseDto.prototype, "data", void 0);
