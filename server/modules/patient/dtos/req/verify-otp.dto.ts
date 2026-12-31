import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from "class-validator";

export class VerifyPatientOtpDto {
  @ApiProperty({
    description: "Patient email address or mobile phone number",
    example: "(555) 318-4427",
  })
  @IsString()
  @IsNotEmpty({ message: "Email or mobile phone is required" })
  @MaxLength(200)
  identifier!: string;

  @ApiProperty({
    description: "5-digit verification code",
    example: "24816",
  })
  @IsString()
  @Length(5, 5, { message: "Verification code must be 5 digits" })
  @Matches(/^\d{5}$/, { message: "Verification code must be 5 digits" })
  otp!: string;

  @ApiPropertyOptional({
    description: "Optional center UID to scope patient lookup",
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  centerUid?: string;
}
