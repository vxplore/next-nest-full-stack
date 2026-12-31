import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";

export class SaveHealthFormDraftDto {
  @ApiProperty({ example: "FS123456" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  submissionUid!: string;

  @ApiProperty({
    description: "Map of questionId -> answer string or string[]",
    example: { q1: "Yes", q2: ["Nausea"] },
  })
  @IsObject()
  answers!: Record<string, string | string[]>;

  @ApiPropertyOptional({ minimum: 0, maximum: 100, example: 50 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  completionPercent?: number;
}

export class SubmitHealthFormDto extends SaveHealthFormDraftDto {}
