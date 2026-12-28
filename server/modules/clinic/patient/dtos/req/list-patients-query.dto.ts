import { ApiPropertyOptional } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { Status } from "../../../../../../prisma/generated/prisma/enums";

const optionalTrimmedString = ({ value }: { value: unknown }) => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

export class ListPatientsQueryDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @Transform(optionalTrimmedString)
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: Status })
  @IsOptional()
  @IsEnum(Status)
  status?: Status;

  @ApiPropertyOptional({ maxLength: 50 })
  @IsOptional()
  @Transform(optionalTrimmedString)
  @IsString()
  @MaxLength(50)
  state?: string;

  @ApiPropertyOptional({ maxLength: 32 })
  @IsOptional()
  @Transform(optionalTrimmedString)
  @IsString()
  @MaxLength(32)
  gender?: string;

  @ApiPropertyOptional({
    enum: ["name", "createdAt", "dob"],
    default: "createdAt",
  })
  @IsOptional()
  @IsIn(["name", "createdAt", "dob"])
  sortBy: "name" | "createdAt" | "dob" = "createdAt";

  @ApiPropertyOptional({ enum: ["asc", "desc"], default: "desc" })
  @IsOptional()
  @IsIn(["asc", "desc"])
  sortOrder: "asc" | "desc" = "desc";
}
