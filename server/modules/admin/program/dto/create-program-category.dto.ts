import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from "class-validator";
import { Status } from "../../../../../prisma/generated/prisma/enums";

export class CreateProgramCategoryDto {
  @ApiProperty({ example: "GLP1_WEIGHT_LOSS", maxLength: 100 })
  @IsString()
  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toUpperCase() : value,
  )
  @IsNotEmpty()
  @Matches(/^[A-Z0-9]+(?:_[A-Z0-9]+)*$/, {
    message:
      "Code may contain uppercase letters, numbers, and single underscores",
  })
  @MaxLength(100)
  code!: string;

  @ApiProperty({ example: "GLP-1 weight loss", maxLength: 150 })
  @IsString()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsNotEmpty()
  @Matches(/\S/, { message: "Category name must not be blank" })
  @MaxLength(150)
  name!: string;

  @ApiProperty({ enum: Status, default: Status.ACTIVE })
  @IsEnum(Status)
  status: Status = Status.ACTIVE;
}
