import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";
import {
  CenterServiceModelStatus,
  CenterServicePayerType,
  CenterServiceType,
  ProviderReviewMode,
} from "../../../../../prisma/generated/prisma/client";

const trimString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

const trimOptionalString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() || undefined : value;

export class CreateClinicBasicsDto {
  @ApiProperty({ example: "Coastal Renew MedSpa", maxLength: 200 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Clinic name must not be blank" })
  @MaxLength(200)
  clinicName!: string;

  @ApiProperty({ example: "Coastal Renew Health LLC", maxLength: 200 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Organization name must not be blank" })
  @MaxLength(200)
  organizationName!: string;

  @ApiProperty({ example: "CRM-0059", maxLength: 100 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Identifier must not be blank" })
  @MaxLength(100)
  identifier!: string;

  @ApiPropertyOptional({ example: "https://clinic.example", maxLength: 500 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  website?: string;

  @ApiPropertyOptional({ example: "US", maxLength: 10 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(10)
  country?: string;

  @ApiPropertyOptional({ example: "America/New_York", maxLength: 100 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  timezone?: string;

  @ApiPropertyOptional({ example: "logo.png", maxLength: 500 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoPath?: string;

  @ApiPropertyOptional({ example: "icon.png", maxLength: 500 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(500)
  iconPath?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(64)
  logoFileUid?: string;

  @ApiPropertyOptional({ maxLength: 64 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(64)
  iconFileUid?: string;

  @ApiProperty({ example: "123 Ocean Ave", maxLength: 255 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  street!: string;

  @ApiProperty({ example: "Miami", maxLength: 120 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  city!: string;

  @ApiProperty({ example: "FL", maxLength: 100 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  state!: string;

  @ApiProperty({ example: "33139", maxLength: 30 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  zip!: string;

  @ApiProperty({ example: "Jane Doe", maxLength: 200 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Contact name must not be blank" })
  @MaxLength(200)
  contactName!: string;

  @ApiProperty({ example: "jane@clinic.com", maxLength: 254 })
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  contactEmail!: string;

  @ApiPropertyOptional({ example: "(555) 381-2204", maxLength: 40 })
  @Transform(trimOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(40)
  contactPhone?: string;
}

export class CreateClinicBasicsDataDto {
  @ApiProperty()
  centralAccountUid!: string;

  @ApiProperty()
  organizationUid!: string;

  @ApiProperty()
  centerUid!: string;

  @ApiProperty()
  centerBrandingUid!: string;

  @ApiProperty()
  organizationUserUid!: string;
}

export class CreateClinicBasicsResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional({ example: "Clinic basics saved successfully" })
  message?: string;

  @ApiProperty({ type: CreateClinicBasicsDataDto })
  data!: CreateClinicBasicsDataDto;
}

export class SaveClinicServiceModelDto {
  @ApiProperty({
    enum: CenterServiceType,
    example: CenterServiceType.REVIEW_AND_PRESCRIBE,
  })
  @IsEnum(CenterServiceType)
  serviceType!: CenterServiceType;

  @ApiProperty({
    enum: CenterServicePayerType,
    example: CenterServicePayerType.PATIENT,
  })
  @IsEnum(CenterServicePayerType)
  payerType!: CenterServicePayerType;

  @ApiProperty({
    enum: ProviderReviewMode,
    example: ProviderReviewMode.NETWORK,
  })
  @IsEnum(ProviderReviewMode)
  providerReviewMode!: ProviderReviewMode;

  @ApiProperty({ example: false })
  @IsBoolean()
  autoDeclineEnabled!: boolean;
}

export class SaveClinicServiceModelDataDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  centralAccountUid!: string;

  @ApiProperty()
  organizationUid!: string;

  @ApiProperty()
  centerUid!: string;

  @ApiProperty({ example: 1 })
  versionNo!: number;

  @ApiProperty({ enum: CenterServiceType })
  serviceType!: CenterServiceType;

  @ApiProperty({ enum: CenterServicePayerType })
  payerType!: CenterServicePayerType;

  @ApiProperty({ enum: ProviderReviewMode })
  providerReviewMode!: ProviderReviewMode;

  @ApiProperty()
  autoDeclineEnabled!: boolean;

  @ApiProperty({ enum: CenterServiceModelStatus })
  status!: CenterServiceModelStatus;
}

export class SaveClinicServiceModelResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional({ example: "Clinic service model saved successfully" })
  message?: string;

  @ApiProperty({ type: SaveClinicServiceModelDataDto })
  data!: SaveClinicServiceModelDataDto;
}

export class CheckClinicIdentifierParamsDto {
  @ApiProperty({ example: "CLINIC001", maxLength: 100 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Identifier must not be blank" })
  @MaxLength(100)
  identifier!: string;
}

export class CheckClinicIdentifierDataDto {
  @ApiProperty({ example: "CLINIC001" })
  identifier!: string;

  @ApiProperty({ example: true })
  available!: boolean;
}

export class CheckClinicIdentifierResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional({ example: "Identifier is available" })
  message?: string;

  @ApiProperty({ type: CheckClinicIdentifierDataDto })
  data!: CheckClinicIdentifierDataDto;
}
