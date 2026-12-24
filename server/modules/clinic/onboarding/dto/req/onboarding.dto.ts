import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

const trimString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

const optionalTrimmedString = ({ value }: { value: unknown }) => {
  const trimmed = trimString({ value });
  return trimmed === "" ? undefined : trimmed;
};

export class CheckOnboardingOwnerQueryDto {
  @ApiProperty({ example: "owner@example.com", maxLength: 254 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: "+1 (555) 010-0200", maxLength: 40 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  phone!: string;
}

export class CheckOnboardingOwnerResponseDto {
  @ApiProperty({ example: false })
  exists!: boolean;
}

export class SendOnboardingOtpDto {
  @ApiProperty({ example: "owner@example.com", maxLength: 254 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: "+1 (555) 010-0200", maxLength: 40 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  phone!: string;
}

export class VerifyOnboardingOtpDto extends SendOnboardingOtpDto {
  @ApiProperty({ example: "123456", minLength: 6, maxLength: 6 })
  @Transform(trimString)
  @IsString()
  @Matches(/^\d{6}$/)
  emailOtp!: string;

  @ApiProperty({ example: "654321", minLength: 6, maxLength: 6 })
  @Transform(trimString)
  @IsString()
  @Matches(/^\d{6}$/)
  phoneOtp!: string;
}

export class SendOnboardingOtpResponseDto {
  @ApiProperty({ example: true })
  emailSent!: boolean;

  @ApiProperty({ example: true })
  phoneSent!: boolean;

  @ApiProperty({ example: 300 })
  expiresInSeconds!: number;
}

export class VerifyOnboardingOtpResponseDto {
  @ApiProperty({ example: true })
  emailVerified!: boolean;

  @ApiProperty({ example: true })
  phoneVerified!: boolean;

  @ApiProperty({ example: "random-verification-token" })
  verificationToken!: string;
}

export class SubmitClinicOnboardingDto {
  @ApiProperty({ example: "Wellness Texas", maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  organizationName!: string;

  @ApiProperty({ example: "Hurst Clinic", maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  initialCenterName!: string;

  @ApiProperty({ example: "Alex Morgan", maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  ownerName!: string;

  @ApiProperty({ example: "owner@example.com", maxLength: 254 })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  ownerEmail!: string;

  @ApiProperty({ example: "+1 (555) 010-0200", maxLength: 40 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  ownerPhone!: string;

  @ApiProperty({ writeOnly: true, maxLength: 128 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  verificationToken!: string;

  @ApiProperty({ minLength: 12, maxLength: 72, writeOnly: true })
  @IsString()
  @MinLength(12)
  @MaxLength(72)
  password!: string;

  @ApiPropertyOptional({ example: "100 Main Street, Hurst, TX 76053" })
  @Transform(optionalTrimmedString)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  initialCenterAddress?: string;

  @ApiPropertyOptional({ example: "+1 (555) 010-0200", maxLength: 40 })
  @Transform(optionalTrimmedString)
  @IsOptional()
  @IsString()
  @MaxLength(40)
  initialCenterPhone?: string;

  @ApiPropertyOptional({ example: "America/Chicago", maxLength: 80 })
  @Transform(optionalTrimmedString)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  initialCenterTimezone?: string;

  @ApiPropertyOptional({
    type: [String],
    description:
      "Temporary file upload UIDs to attach to this onboarding application",
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  documentUploadUids?: string[];

  @ApiPropertyOptional({
    description:
      "Ownership token for pre-authentication temporary file uploads",
    maxLength: 128,
  })
  @Transform(optionalTrimmedString)
  @IsOptional()
  @IsString()
  @MaxLength(128)
  uploadOwnershipToken?: string;
}
