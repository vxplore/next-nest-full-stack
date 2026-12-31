import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import {
  CreatedByUserType,
  InvitationStatus,
  NotificationChannel,
  NotificationDeliveryAttemptStatus,
  NotificationJobStatus,
  NotificationStatus,
} from "../../../../../prisma/generated/prisma/client";
import {
  PaginationMetaDto,
  PaginationQueryDto,
} from "../../../../common/dto/pagination.dto";

const trimString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim().toLowerCase() : value;

const normalizePhone = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.replace(/[\s()-]/g, "").trim() : value;

export class CreateProviderInvitationDto {
  @ApiPropertyOptional({
    example: "pgrp0001",
    maxLength: 32,
    nullable: true,
    description: "Optional provider group UID",
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(32)
  providerGroupUid?: string | null;

  @ApiProperty({
    example: "Dr. Alicia Moreno",
    maxLength: 120,
    description: "Provider full name",
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({
    example: "alicia.moreno@example.com",
    maxLength: 255,
    description:
      "Provider email address (required if whatsapp_number is omitted)",
  })
  @Transform(normalizeEmail)
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @ApiPropertyOptional({
    example: "+15551234567",
    maxLength: 20,
    description:
      "Provider WhatsApp number in international format (required if email is omitted)",
  })
  @Transform(normalizePhone)
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9]\d{6,14}$/, {
    message: "whatsapp_number must be a valid phone number",
  })
  whatsapp_number?: string;

  @ApiPropertyOptional({
    example: "1234567890",
    maxLength: 20,
    description: "Optional intended NPI number",
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  intended_npi?: string;

  @ApiPropertyOptional({
    example: 7,
    minimum: 1,
    maximum: 90,
    default: 7,
    description: "Invitation expiry duration in days",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(90)
  expires_in_days?: number;
}

export class ProviderInvitationListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description:
      "Search by invitation UID, NPI, or provider name/email/WhatsApp",
  })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: InvitationStatus })
  @IsOptional()
  @IsEnum(InvitationStatus)
  status?: InvitationStatus;

  @ApiPropertyOptional({ enum: NotificationChannel })
  @IsOptional()
  @IsEnum(NotificationChannel)
  channel?: NotificationChannel;
}

export class ProviderInvitationUidParamDto {
  @ApiProperty({ example: "pinv0001", maxLength: 32 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  uid!: string;
}

export class NotificationJobRecordDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  notification_uid!: string;

  @ApiProperty({ enum: NotificationJobStatus })
  status!: NotificationJobStatus;

  @ApiProperty()
  attempts!: number;

  @ApiProperty()
  max_attempts!: number;

  @ApiProperty({ type: String, nullable: true })
  last_error!: string | null;

  @ApiProperty({ type: String, format: "date-time" })
  available_at!: Date;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  completed_at!: Date | null;
}

export class NotificationDeliveryAttemptRecordDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  notification_uid!: string;

  @ApiProperty()
  attempt_no!: number;

  @ApiProperty()
  provider!: string;

  @ApiProperty({ type: String, nullable: true })
  external_id!: string | null;

  @ApiProperty({ type: Object, nullable: true })
  provider_response!: Record<string, unknown> | null;

  @ApiProperty({ enum: NotificationDeliveryAttemptStatus })
  status!: NotificationDeliveryAttemptStatus;

  @ApiProperty({ type: String, format: "date-time" })
  attempted_at!: Date;
}

export class NotificationRecordDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  type!: string;

  @ApiProperty({ enum: NotificationChannel })
  channel!: NotificationChannel;

  @ApiProperty()
  destination_snapshot!: string;

  @ApiProperty({ type: Object })
  message_content!: Record<string, unknown>;

  @ApiProperty()
  template_version!: number;

  @ApiProperty({ enum: NotificationStatus })
  status!: NotificationStatus;

  @ApiProperty({ type: [NotificationJobRecordDto] })
  jobs!: NotificationJobRecordDto[];

  @ApiProperty({ type: [NotificationDeliveryAttemptRecordDto] })
  delivery_attempts!: NotificationDeliveryAttemptRecordDto[];

  @ApiProperty({ type: String, format: "date-time" })
  created_at!: Date;
}

export class ProviderInvitationRecordDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  uid!: string;

  @ApiProperty({ type: String, nullable: true })
  intended_npi!: string | null;

  @ApiProperty({
    type: Object,
    example: {
      name: "Dr. Alicia Moreno",
      email: "alicia.moreno@example.com",
      whatsapp_number: "+15551234567",
    },
  })
  data!: Record<string, unknown>;

  @ApiProperty()
  token_generation!: number;

  @ApiProperty({ enum: InvitationStatus })
  status!: InvitationStatus;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  expires_at!: Date | null;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  consumed_at!: Date | null;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  revoked_at!: Date | null;

  @ApiProperty({ type: String, nullable: true })
  created_by!: string | null;

  @ApiProperty({ enum: CreatedByUserType, nullable: true })
  created_by_user_type!: CreatedByUserType | null;

  @ApiProperty({ type: String, format: "date-time" })
  created_at!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updated_at!: Date;

  @ApiProperty({ type: [NotificationRecordDto] })
  notifications!: NotificationRecordDto[];
}

export class ProviderInvitationListDataDto {
  @ApiProperty({ type: [ProviderInvitationRecordDto] })
  items!: ProviderInvitationRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class ProviderInvitationSingleResponseDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ type: ProviderInvitationRecordDto })
  data!: ProviderInvitationRecordDto;
}

export class ProviderInvitationListResponseDto {
  @ApiProperty({ example: true })
  success!: true;

  @ApiProperty({ type: ProviderInvitationListDataDto })
  data!: ProviderInvitationListDataDto;
}
