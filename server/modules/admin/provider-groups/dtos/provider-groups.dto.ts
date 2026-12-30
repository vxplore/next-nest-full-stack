import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";
import { Status } from "../../../../../prisma/generated/prisma/enums";

export class ListProviderGroupsQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ enum: ["ALL", "ACTIVE", "INACTIVE"], default: "ALL" })
  @IsOptional()
  @IsIn(["ALL", "ACTIVE", "INACTIVE"])
  status: "ALL" | "ACTIVE" | "INACTIVE" = "ALL";
}

export class CreateProviderGroupDto {
  @ApiProperty({ example: "Lone Star Clinical Group" })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ enum: Status, default: Status.ACTIVE })
  @IsOptional()
  @IsIn([Status.ACTIVE, Status.INACTIVE])
  status?: Status;
}

export class UpdateProviderGroupDto {
  @ApiPropertyOptional({ example: "Lone Star Clinical Group" })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsIn([Status.ACTIVE, Status.INACTIVE])
  status?: Status;
}

export class ProviderGroupRowDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ enum: Status })
  status!: Status;

  @ApiProperty()
  createdAt!: string;

  @ApiProperty()
  updatedAt!: string;
}

export class ProviderGroupListResponseDto {
  @ApiProperty({ type: [ProviderGroupRowDto] })
  data!: ProviderGroupRowDto[];

  @ApiProperty({
    example: { page: 1, limit: 10, total: 0, totalPages: 1 },
  })
  meta!: { page: number; limit: number; total: number; totalPages: number };

  @ApiProperty({
    example: { all: 0, active: 0, inactive: 0 },
  })
  counts!: { all: number; active: number; inactive: number };
}
