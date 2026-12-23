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
exports.OrganizationResponseDto = exports.OrganizationListDataDto = exports.OrganizationSummaryDto = exports.OrganizationRecordDto = exports.OrganizationListQueryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const client_1 = require("../../../../../prisma/generated/prisma/client");
const pagination_dto_1 = require("../../../../common/dto/pagination.dto");
class OrganizationListQueryDto extends pagination_dto_1.PaginationQueryDto {
}
exports.OrganizationListQueryDto = OrganizationListQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        maxLength: 120,
        description: "Search by organization name, UID, or central account UID",
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], OrganizationListQueryDto.prototype, "search", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: client_1.Status }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(client_1.Status),
    __metadata("design:type", String)
], OrganizationListQueryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        maxLength: 120,
        description: "Filter by central account UID",
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], OrganizationListQueryDto.prototype, "central_account_uid", void 0);
class OrganizationRecordDto {
}
exports.OrganizationRecordDto = OrganizationRecordDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationRecordDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], OrganizationRecordDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], OrganizationRecordDto.prototype, "central_account_uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], OrganizationRecordDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.Status }),
    __metadata("design:type", String)
], OrganizationRecordDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, nullable: true }),
    __metadata("design:type", Object)
], OrganizationRecordDto.prototype, "created_by", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: client_1.CreatedByUserType, nullable: true }),
    __metadata("design:type", Object)
], OrganizationRecordDto.prototype, "created_by_user_type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time" }),
    __metadata("design:type", Date)
], OrganizationRecordDto.prototype, "created_at", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time" }),
    __metadata("design:type", Date)
], OrganizationRecordDto.prototype, "updated_at", void 0);
class OrganizationSummaryDto {
}
exports.OrganizationSummaryDto = OrganizationSummaryDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationSummaryDto.prototype, "organizations", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationSummaryDto.prototype, "active", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationSummaryDto.prototype, "pending", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], OrganizationSummaryDto.prototype, "centralAccounts", void 0);
class OrganizationListDataDto {
}
exports.OrganizationListDataDto = OrganizationListDataDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: [OrganizationRecordDto] }),
    __metadata("design:type", Array)
], OrganizationListDataDto.prototype, "items", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: pagination_dto_1.PaginationMetaDto }),
    __metadata("design:type", pagination_dto_1.PaginationMetaDto)
], OrganizationListDataDto.prototype, "meta", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: OrganizationSummaryDto }),
    __metadata("design:type", OrganizationSummaryDto)
], OrganizationListDataDto.prototype, "summary", void 0);
class OrganizationResponseDto {
}
exports.OrganizationResponseDto = OrganizationResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], OrganizationResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: OrganizationListDataDto }),
    __metadata("design:type", OrganizationListDataDto)
], OrganizationResponseDto.prototype, "data", void 0);
