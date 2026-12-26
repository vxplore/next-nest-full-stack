import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";
import {
  CreatedByUserType,
  Status,
} from "../../../../../prisma/generated/prisma/client";
import {
  PaginationMetaDto,
  PaginationQueryDto,
} from "../../../../common/dto/pagination.dto";

export class CentralAccountListQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description: "Search by account name, UID, or owner name/email",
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

export class CentralAccountOwnerDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ format: "email" })
  email!: string;
}

export class CentralAccountCountsDto {
  @ApiProperty()
  organizations!: number;

  @ApiProperty()
  centers!: number;

  @ApiProperty()
  users!: number;
}

export class CentralAccountRecordDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  uid!: string;

  @ApiProperty({ type: String, nullable: true })
  owner_user_uid!: string | null;

  @ApiProperty({ type: CentralAccountOwnerDto, nullable: true })
  owner_user!: CentralAccountOwnerDto | null;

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

  @ApiProperty({ type: CentralAccountCountsDto })
  _count!: CentralAccountCountsDto;
}

export class CentralAccountSummaryDto {
  @ApiProperty()
  accounts!: number;

  @ApiProperty()
  active!: number;

  @ApiProperty()
  organizations!: number;

  @ApiProperty()
  users!: number;
}

export class CentralAccountListDataDto {
  @ApiProperty({ type: [CentralAccountRecordDto] })
  items!: CentralAccountRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;

  @ApiProperty({ type: CentralAccountSummaryDto })
  summary!: CentralAccountSummaryDto;
}

export class CentralAccountResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: CentralAccountListDataDto })
  data!: CentralAccountListDataDto;
}

export class CentralAccountUidParamsDto {
  @ApiProperty({ description: "Central account UID" })
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Central account UID must not be blank" })
  @MaxLength(64)
  uid!: string;
}

export class UpdateCentralAccountStatusDto {
  @ApiProperty({
    enum: [Status.ACTIVE, Status.INACTIVE],
    example: Status.ACTIVE,
    description: "Target status for the central account",
  })
  @IsIn([Status.ACTIVE, Status.INACTIVE])
  status!: typeof Status.ACTIVE | typeof Status.INACTIVE;
}

export class UpdateCentralAccountStatusResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional({
    example: "Central account status updated successfully",
  })
  message?: string;

  @ApiProperty({ type: CentralAccountRecordDto })
  data!: CentralAccountRecordDto;
}
