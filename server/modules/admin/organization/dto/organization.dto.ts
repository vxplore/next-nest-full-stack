import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional, IsString, MaxLength } from "class-validator";
import {
  CreatedByUserType,
  Status,
} from "../../../../../prisma/generated/prisma/client";
import {
  PaginationMetaDto,
  PaginationQueryDto,
} from "../../../../common/dto/pagination.dto";

export class OrganizationListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description: "Search by organization name, UID, or central account UID",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional({
    maxLength: 120,
    description: "Filter by central account UID",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  central_account_uid?: string;
}

export class OrganizationRecordDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  uid!: string;

  @ApiProperty()
  central_account_uid!: string;

  @ApiProperty()
  name!: string;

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

export class OrganizationSummaryDto {
  @ApiProperty()
  organizations!: number;

  @ApiProperty()
  active!: number;

  @ApiProperty()
  pending!: number;

  @ApiProperty()
  centralAccounts!: number;
}

export class OrganizationListDataDto {
  @ApiProperty({ type: [OrganizationRecordDto] })
  items!: OrganizationRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;

  @ApiProperty({ type: OrganizationSummaryDto })
  summary!: OrganizationSummaryDto;
}

export class OrganizationOptionsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description: "Search by organization name or UID",
  })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class OrganizationOptionDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;
}

export class OrganizationOptionsDataDto {
  @ApiProperty({ type: [OrganizationOptionDto] })
  items!: OrganizationOptionDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class OrganizationOptionsResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: OrganizationOptionsDataDto })
  data!: OrganizationOptionsDataDto;
}

export class OrganizationResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: OrganizationListDataDto })
  data!: OrganizationListDataDto;
}
