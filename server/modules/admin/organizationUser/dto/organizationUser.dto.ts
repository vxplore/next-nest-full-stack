import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import {
  CreatedByUserType,
  OrganizationAccessRole,
  OrganizationUserType,
  Status,
} from "../../../../../prisma/generated/prisma/client";
import {
  PaginationMetaDto,
  PaginationQueryDto,
} from "../../../../common/dto/pagination.dto";

export class OrganizationUserListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description: "Search by name, email, UID, or central account UID",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional({ enum: OrganizationUserType })
  @IsOptional()
  @IsEnum(OrganizationUserType)
  type?: OrganizationUserType;

  @ApiPropertyOptional({
    maxLength: 120,
    description: "Filter by central account UID",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  central_account_uid?: string;
}

export class OrganizationUserOrganizationParamDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  organizationUid!: string;
}

export class OrganizationUserRecordDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  uid!: string;

  @ApiProperty()
  central_account_uid!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: OrganizationUserType })
  type!: OrganizationUserType;

  @ApiProperty({ format: "email" })
  email!: string;

  @ApiProperty({ enum: Status })
  status!: Status;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  deleted_at!: Date | null;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  last_login_at!: Date | null;

  @ApiProperty({ type: String, nullable: true })
  created_by!: string | null;

  @ApiProperty({ enum: CreatedByUserType, nullable: true })
  created_by_user_type!: CreatedByUserType | null;

  @ApiProperty({ type: String, format: "date-time" })
  created_at!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updated_at!: Date;
}

export class OrganizationUserSummaryDto {
  @ApiProperty()
  users!: number;

  @ApiProperty()
  active!: number;

  @ApiProperty()
  pending!: number;

  @ApiProperty()
  centralAccounts!: number;
}

export class OrganizationUserListDataDto {
  @ApiProperty({ type: [OrganizationUserRecordDto] })
  items!: OrganizationUserRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;

  @ApiProperty({ type: OrganizationUserSummaryDto })
  summary!: OrganizationUserSummaryDto;
}

export class OrganizationUserResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: OrganizationUserListDataDto })
  data!: OrganizationUserListDataDto;
}

export class OrganizationUserAccessListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description: "Search by user name, email, center name, or UID",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional({ enum: OrganizationAccessRole })
  @IsOptional()
  @IsEnum(OrganizationAccessRole)
  role?: OrganizationAccessRole;

  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  center_uid?: string;
}

export class OrganizationUserAccessUserDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ format: "email" })
  email!: string;

  @ApiProperty({ enum: OrganizationUserType })
  type!: OrganizationUserType;
}

export class OrganizationUserAccessCenterDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: String, nullable: true })
  code!: string | null;
}

export class OrganizationUserAccessRecordDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  uid!: string;

  @ApiProperty()
  user_uid!: string;

  @ApiProperty()
  center_uid!: string;

  @ApiProperty()
  organization_uid!: string;

  @ApiProperty()
  central_account_uid!: string;

  @ApiProperty({ enum: OrganizationAccessRole })
  role!: OrganizationAccessRole;

  @ApiProperty({ enum: Status })
  status!: Status;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  valid_from!: Date | null;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  valid_to!: Date | null;

  @ApiProperty({ type: String, format: "date-time" })
  created_at!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updated_at!: Date;

  @ApiProperty({ type: OrganizationUserAccessUserDto })
  user!: OrganizationUserAccessUserDto;

  @ApiProperty({ type: OrganizationUserAccessCenterDto })
  center!: OrganizationUserAccessCenterDto;
}

export class OrganizationUserAccessListDataDto {
  @ApiProperty({ type: [OrganizationUserAccessRecordDto] })
  items!: OrganizationUserAccessRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class OrganizationUserAccessResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: OrganizationUserAccessListDataDto })
  data!: OrganizationUserAccessListDataDto;
}
