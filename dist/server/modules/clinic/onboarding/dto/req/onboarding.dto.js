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
exports.SubmitClinicOnboardingDto = exports.VerifyOnboardingOtpResponseDto = exports.SendOnboardingOtpResponseDto = exports.VerifyOnboardingOtpDto = exports.SendOnboardingOtpDto = exports.CheckOnboardingOwnerResponseDto = exports.CheckOnboardingOwnerQueryDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const trimString = ({ value }) => typeof value === "string" ? value.trim() : value;
const optionalTrimmedString = ({ value }) => {
    const trimmed = trimString({ value });
    return trimmed === "" ? undefined : trimmed;
};
class CheckOnboardingOwnerQueryDto {
}
exports.CheckOnboardingOwnerQueryDto = CheckOnboardingOwnerQueryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: "owner@example.com", maxLength: 254 }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === "string" ? value.trim().toLowerCase() : value),
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(254),
    __metadata("design:type", String)
], CheckOnboardingOwnerQueryDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "+1 (555) 010-0200", maxLength: 40 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], CheckOnboardingOwnerQueryDto.prototype, "phone", void 0);
class CheckOnboardingOwnerResponseDto {
}
exports.CheckOnboardingOwnerResponseDto = CheckOnboardingOwnerResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: false }),
    __metadata("design:type", Boolean)
], CheckOnboardingOwnerResponseDto.prototype, "exists", void 0);
class SendOnboardingOtpDto {
}
exports.SendOnboardingOtpDto = SendOnboardingOtpDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: "owner@example.com", maxLength: 254 }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === "string" ? value.trim().toLowerCase() : value),
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(254),
    __metadata("design:type", String)
], SendOnboardingOtpDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "+1 (555) 010-0200", maxLength: 40 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], SendOnboardingOtpDto.prototype, "phone", void 0);
class VerifyOnboardingOtpDto extends SendOnboardingOtpDto {
}
exports.VerifyOnboardingOtpDto = VerifyOnboardingOtpDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: "123456", minLength: 6, maxLength: 6 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^\d{6}$/),
    __metadata("design:type", String)
], VerifyOnboardingOtpDto.prototype, "emailOtp", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "654321", minLength: 6, maxLength: 6 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^\d{6}$/),
    __metadata("design:type", String)
], VerifyOnboardingOtpDto.prototype, "phoneOtp", void 0);
class SendOnboardingOtpResponseDto {
}
exports.SendOnboardingOtpResponseDto = SendOnboardingOtpResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], SendOnboardingOtpResponseDto.prototype, "emailSent", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], SendOnboardingOtpResponseDto.prototype, "phoneSent", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 300 }),
    __metadata("design:type", Number)
], SendOnboardingOtpResponseDto.prototype, "expiresInSeconds", void 0);
class VerifyOnboardingOtpResponseDto {
}
exports.VerifyOnboardingOtpResponseDto = VerifyOnboardingOtpResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], VerifyOnboardingOtpResponseDto.prototype, "emailVerified", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: true }),
    __metadata("design:type", Boolean)
], VerifyOnboardingOtpResponseDto.prototype, "phoneVerified", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "random-verification-token" }),
    __metadata("design:type", String)
], VerifyOnboardingOtpResponseDto.prototype, "verificationToken", void 0);
class SubmitClinicOnboardingDto {
}
exports.SubmitClinicOnboardingDto = SubmitClinicOnboardingDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: "Wellness Texas", maxLength: 120 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "organizationName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "Hurst Clinic", maxLength: 120 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "initialCenterName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "Alex Morgan", maxLength: 120 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "ownerName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "owner@example.com", maxLength: 254 }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === "string" ? value.trim().toLowerCase() : value),
    (0, class_validator_1.IsEmail)(),
    (0, class_validator_1.MaxLength)(254),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "ownerEmail", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: "+1 (555) 010-0200", maxLength: 40 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "ownerPhone", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ writeOnly: true, maxLength: 128 }),
    (0, class_transformer_1.Transform)(trimString),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(128),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "verificationToken", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ minLength: 12, maxLength: 72, writeOnly: true }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(12),
    (0, class_validator_1.MaxLength)(72),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "password", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: "100 Main Street, Hurst, TX 76053" }),
    (0, class_transformer_1.Transform)(optionalTrimmedString),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "initialCenterAddress", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: "+1 (555) 010-0200", maxLength: 40 }),
    (0, class_transformer_1.Transform)(optionalTrimmedString),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(40),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "initialCenterPhone", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: "America/Chicago", maxLength: 80 }),
    (0, class_transformer_1.Transform)(optionalTrimmedString),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(80),
    __metadata("design:type", String)
], SubmitClinicOnboardingDto.prototype, "initialCenterTimezone", void 0);
