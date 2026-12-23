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
exports.AdminsResponseDto = exports.AdminListItemDto = exports.LoginAttemptsResponseDto = exports.LoginAttemptDto = exports.ErrorResponseDto = exports.AuthResponseDto = exports.AdminIdentityDto = void 0;
const swagger_1 = require("@nestjs/swagger");
class AdminIdentityDto {
}
exports.AdminIdentityDto = AdminIdentityDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: "Record UID; application-generated IDs use 8 characters, while Prisma may generate UUIDs",
    }),
    __metadata("design:type", String)
], AdminIdentityDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    __metadata("design:type", String)
], AdminIdentityDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ format: "email" }),
    __metadata("design:type", String)
], AdminIdentityDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ["ADMIN", "SUPER_ADMIN"] }),
    __metadata("design:type", String)
], AdminIdentityDto.prototype, "type", void 0);
class AuthResponseDto {
}
exports.AuthResponseDto = AuthResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], AuthResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    __metadata("design:type", String)
], AuthResponseDto.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: AdminIdentityDto }),
    __metadata("design:type", AdminIdentityDto)
], AuthResponseDto.prototype, "data", void 0);
class ErrorResponseDto {
}
exports.ErrorResponseDto = ErrorResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: false }),
    __metadata("design:type", Boolean)
], ErrorResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 401 }),
    __metadata("design:type", Number)
], ErrorResponseDto.prototype, "statusCode", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
        example: "Authentication required",
    }),
    __metadata("design:type", Object)
], ErrorResponseDto.prototype, "message", void 0);
class LoginAttemptDto {
}
exports.LoginAttemptDto = LoginAttemptDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: "Record UID; application-generated IDs use 8 characters, while Prisma may generate UUIDs",
    }),
    __metadata("design:type", String)
], LoginAttemptDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ format: "email" }),
    __metadata("design:type", String)
], LoginAttemptDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ["SUCCESS", "FAILED"] }),
    __metadata("design:type", String)
], LoginAttemptDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ format: "date-time" }),
    __metadata("design:type", Date)
], LoginAttemptDto.prototype, "attempted_at", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ nullable: true }),
    __metadata("design:type", Object)
], LoginAttemptDto.prototype, "platform_admin_uid", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ nullable: true }),
    __metadata("design:type", Object)
], LoginAttemptDto.prototype, "failure_reason", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ nullable: true }),
    __metadata("design:type", Object)
], LoginAttemptDto.prototype, "ip_address", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ nullable: true }),
    __metadata("design:type", Object)
], LoginAttemptDto.prototype, "user_agent", void 0);
class LoginAttemptsResponseDto {
}
exports.LoginAttemptsResponseDto = LoginAttemptsResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], LoginAttemptsResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [LoginAttemptDto] }),
    __metadata("design:type", Array)
], LoginAttemptsResponseDto.prototype, "data", void 0);
class AdminListItemDto {
}
exports.AdminListItemDto = AdminListItemDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], AdminListItemDto.prototype, "uid", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], AdminListItemDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ format: "email" }),
    __metadata("design:type", String)
], AdminListItemDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ["ADMIN", "SUPER_ADMIN"] }),
    __metadata("design:type", String)
], AdminListItemDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ["ACTIVE", "INACTIVE"] }),
    __metadata("design:type", String)
], AdminListItemDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time" }),
    __metadata("design:type", Date)
], AdminListItemDto.prototype, "created_at", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: String, format: "date-time", nullable: true }),
    __metadata("design:type", Object)
], AdminListItemDto.prototype, "deleted_at", void 0);
class AdminsResponseDto {
}
exports.AdminsResponseDto = AdminsResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], AdminsResponseDto.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ type: [AdminListItemDto] }),
    __metadata("design:type", Array)
], AdminsResponseDto.prototype, "data", void 0);
