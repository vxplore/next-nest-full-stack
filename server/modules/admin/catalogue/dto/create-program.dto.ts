import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from "class-validator";
import { ProgramStatus } from "../../../../../prisma/generated/prisma/enums";

export class CreateProgramDto {
  @ApiProperty({ example: "GLP-1 Weight Loss — Semaglutide", maxLength: 150 })
  @IsString()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsNotEmpty()
  @Matches(/\S/, { message: "Program name must not be blank" })
  @MaxLength(150)
  name!: string;

  @ApiProperty({ example: "category-uid" })
  @IsString()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsNotEmpty()
  @MaxLength(100)
  programCategoryUid!: string;

  @ApiPropertyOptional({
    enum: [ProgramStatus.DRAFT, ProgramStatus.ACTIVE],
    default: ProgramStatus.ACTIVE,
  })
  @IsOptional()
  @IsIn([ProgramStatus.DRAFT, ProgramStatus.ACTIVE])
  status?: ProgramStatus;
}
