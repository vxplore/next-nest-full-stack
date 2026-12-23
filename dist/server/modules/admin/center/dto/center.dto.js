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
exports.CenterResponseDto = exports.CenterListDataDto = exports.CenterSummaryDto = exports.CenterRecordDto = exports.CenterOrganizationDto = exports.CenterCentralAccountDto = exports.CenterListQueryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const client_1 = require("../../../../../prisma/generated/prisma/client");
const pagination_dto_1 = require("../../../../common/dto/pagination.dto");
class CenterListQueryDto extends pagination_dto_1.PaginationQueryDto {
}
exports.CenterListQueryDto = CenterListQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        maxLength: 120,
        description: "Search by center, central account, organization, email, phone, or address",
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CenterListQueryDto.prototype, "search", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: client_1.Status }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(client_1.Status),
    __metadata("design:type", String)
], CenterListQueryDto.prototype, "status", void 0);
class CenterCentralAccountDto {
}
exports.CenterCentralAccountDto = CenterCentralAccountDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterCentralAccountDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CenterCentralAccountDto.prototype, "owner_user_uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterCentralAccountDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.Status }),
    __metadata("design:type", String)
], CenterCentralAccountDto.prototype, "status", void 0);
class CenterOrganizationDto {
}
exports.CenterOrganizationDto = CenterOrganizationDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterOrganizationDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterOrganizationDto.prototype, "name", void 0);
class CenterRecordDto {
}
exports.CenterRecordDto = CenterRecordDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], CenterRecordDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterRecordDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterRecordDto.prototype, "central_account_uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: CenterCentralAccountDto }),
    __metadata("design:type", CenterCentralAccountDto)
], CenterRecordDto.prototype, "central_account", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterRecordDto.prototype, "organization_uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: CenterOrganizationDto }),
    __metadata("design:type", CenterOrganizationDto)
], CenterRecordDto.prototype, "organization", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterRecordDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CenterRecordDto.prototype, "code", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterRecordDto.prototype, "timezone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CenterRecordDto.prototype, "address", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], CenterRecordDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CenterRecordDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.Status }),
    __metadata("design:type", String)
], CenterRecordDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CenterRecordDto.prototype, "created_by", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.CreatedByUserType, nullable: true }),
    __metadata("design:type", Object)
], CenterRecordDto.prototype, "created_by_user_type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time" }),
    __metadata("design:type", Date)
], CenterRecordDto.prototype, "created_at", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time" }),
    __metadata("design:type", Date)
], CenterRecordDto.prototype, "updated_at", void 0);
class CenterSummaryDto {
}
exports.CenterSummaryDto = CenterSummaryDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], CenterSummaryDto.prototype, "centers", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], CenterSummaryDto.prototype, "active", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], CenterSummaryDto.prototype, "pending", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], CenterSummaryDto.prototype, "centralAccounts", void 0);
class CenterListDataDto {
}
exports.CenterListDataDto = CenterListDataDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: [CenterRecordDto] }),
    __metadata("design:type", Array)
], CenterListDataDto.prototype, "items", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: pagination_dto_1.PaginationMetaDto }),
    __metadata("design:type", pagination_dto_1.PaginationMetaDto)
], CenterListDataDto.prototype, "meta", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: CenterSummaryDto }),
    __metadata("design:type", CenterSummaryDto)
], CenterListDataDto.prototype, "summary", void 0);
class CenterResponseDto {
}
exports.CenterResponseDto = CenterResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], CenterResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: CenterListDataDto }),
    __metadata("design:type", CenterListDataDto)
], CenterResponseDto.prototype, "data", void 0);
