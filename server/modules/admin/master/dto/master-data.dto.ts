import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PartialType,
} from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";
import {
  CreatedByUserType,
  Status,
} from "../../../../../prisma/generated/prisma/enums";
import {
  PaginationMetaDto,
  PaginationQueryDto,
} from "../../../../common/dto/pagination.dto";

const trimString = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

const trimOptionalString = ({ value }: { value: unknown }) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

export class MasterDataScopeDto {
  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 120 })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(120)
  centralAccountUid?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 120 })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(120)
  organizationUid?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 120 })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(120)
  centerUid?: string | null;
}

export class CreateMasterQualificationDto extends MasterDataScopeDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  uid?: string;

  @ApiProperty({ maxLength: 150 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Qualification name must not be blank" })
  @MaxLength(150)
  name!: string;

  @ApiProperty({ maxLength: 30 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Abbreviation must not be blank" })
  @MaxLength(30)
  abbreviation!: string;

  @ApiPropertyOptional({ enum: Status, default: Status.ACTIVE })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;
}

export class UpdateMasterQualificationDto extends PartialType(
  OmitType(CreateMasterQualificationDto, ["uid"] as const),
) {}

export class CreateMasterSpecialtyDto extends MasterDataScopeDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  uid?: string;

  @ApiProperty({ maxLength: 150 })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: "Specialty name must not be blank" })
  @MaxLength(150)
  name!: string;

  @ApiPropertyOptional({ enum: Status, default: Status.ACTIVE })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;
}

export class UpdateMasterSpecialtyDto extends PartialType(
  OmitType(CreateMasterSpecialtyDto, ["uid"] as const),
) {}

export class ListMasterDataQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    maxLength: 120,
    description: "Search by name or UID",
  })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;
}

export class MasterDataUidParamDto {
  @ApiProperty({ maxLength: 120 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  uid!: string;
}

export class MasterDataRecordDto {
  @ApiProperty()
  id!: number;

  @ApiProperty()
  uid!: string;

  @ApiProperty({ type: String, nullable: true })
  centralAccountUid!: string | null;

  @ApiProperty({ type: String, nullable: true })
  organizationUid!: string | null;

  @ApiProperty({ type: String, nullable: true })
  centerUid!: string | null;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: Status })
  status!: Status;

  @ApiProperty({ type: String, nullable: true })
  createdBy!: string | null;

  @ApiProperty({ enum: CreatedByUserType, nullable: true })
  createdByUserType!: CreatedByUserType | null;

  @ApiProperty({ type: String, nullable: true })
  updatedBy!: string | null;

  @ApiProperty({ enum: CreatedByUserType, nullable: true })
  updatedByUserType!: CreatedByUserType | null;

  @ApiProperty({ type: String, format: "date-time" })
  createdAt!: Date;

  @ApiProperty({ type: String, format: "date-time" })
  updatedAt!: Date;
}

export class MasterQualificationRecordDto extends MasterDataRecordDto {
  @ApiProperty()
  abbreviation!: string;
}

export class MasterSpecialtyRecordDto extends MasterDataRecordDto {}

export class MasterQualificationListDataDto {
  @ApiProperty({ type: [MasterQualificationRecordDto] })
  items!: MasterQualificationRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class MasterSpecialtyListDataDto {
  @ApiProperty({ type: [MasterSpecialtyRecordDto] })
  items!: MasterSpecialtyRecordDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}

export class MasterQualificationResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ type: MasterQualificationRecordDto })
  data!: MasterQualificationRecordDto;
}

export class MasterSpecialtyResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ type: MasterSpecialtyRecordDto })
  data!: MasterSpecialtyRecordDto;
}

export class MasterQualificationListResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ type: MasterQualificationListDataDto })
  data!: MasterQualificationListDataDto;
}

export class MasterSpecialtyListResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional()
  message?: string;

  @ApiProperty({ type: MasterSpecialtyListDataDto })
  data!: MasterSpecialtyListDataDto;
}
