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
