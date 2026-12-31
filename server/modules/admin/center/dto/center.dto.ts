import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from "class-validator";
import {
  CreatedByUserType,
  Status,
} from "../../../../../prisma/generated/prisma/client";
import {
  PaginationMetaDto,
  PaginationQueryDto,
} from "../../../../common/dto/pagination.dto";

const trimString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreateCenterDto {
  @ApiProperty({ maxLength: 64 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  centralAccountUid!: string;

  @ApiProperty({ maxLength: 64 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  organizationUid!: string;

  @ApiProperty({ example: "Coastal Renew MedSpa", maxLength: 200 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Clinic name must not be blank" })
  @MaxLength(200)
  clinicName!: string;

  @ApiPropertyOptional({ example: "CRM-0059", maxLength: 100 })
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  identifier?: string;

  @ApiPropertyOptional({ example: "America/New_York", maxLength: 100 })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  timezone?: string;

  @ApiPropertyOptional({ maxLength: 1000 })
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  address?: string;

  @ApiProperty({ example: "clinic@example.com", maxLength: 254 })
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(32)
  countryUid?: string;

  @ApiPropertyOptional({ maxLength: 40 })
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;
}

export class CenterListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description:
      "Search by center, central account, organization, email, phone, or address",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;
}

export class CenterCentralAccountDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty({ type: String, nullable: true })
  owner_user_uid!: string | null;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: Status })
  status!: Status;
}

export class CenterOrganizationDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;
}

export class CenterRecordDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  uid!: string;

  @ApiProperty()
  central_account_uid!: string;

  @ApiProperty({ type: CenterCentralAccountDto })
  central_account!: CenterCentralAccountDto;

  @ApiProperty()
  organization_uid!: string;

  @ApiProperty({ type: CenterOrganizationDto })
  organization!: CenterOrganizationDto;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  code!: string | null;

  @ApiProperty()
  timezone!: string;

  @ApiProperty({ type: String, nullable: true })
  address!: string | null;

  @ApiProperty()
  email!: string;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ enum: Status })
  status!: Status;

  @ApiProperty({ type: String, nullable: true })
  created_by!: string | null;

  @ApiProperty({ enum: CreatedByUserType, nullable: true })
  created_by_user_type!: CreatedByUserType | null;

  @ApiProperty({ type: String, format: "date-time" })
  created_at!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updated_at!: Date;
}

export class CenterSummaryDto {
  @ApiProperty()
  centers!: number;

  @ApiProperty()
  active!: number;

  @ApiProperty()
  pending!: number;

  @ApiProperty()
  centralAccounts!: number;
}

export class CenterCreateResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: CenterRecordDto })
  data!: CenterRecordDto;

  @ApiPropertyOptional({ example: "Clinic created successfully" })
  message?: string;
}

export class CenterListDataDto {
  @ApiProperty({ type: [CenterRecordDto] })
  items!: CenterRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;

  @ApiProperty({ type: CenterSummaryDto })
  summary!: CenterSummaryDto;
}

export class CenterResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: CenterListDataDto })
  data!: CenterListDataDto;
}
