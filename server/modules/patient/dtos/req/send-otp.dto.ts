import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

export class SendPatientOtpDto {
  @ApiProperty({
    description: "Patient email address or mobile phone number",
    example: "(555) 318-4427",
  })
  @IsString()
  @IsNotEmpty({ message: "Email or mobile phone is required" })
  @MaxLength(200)
  identifier!: string;

  @ApiPropertyOptional({
    description: "Optional center UID to scope patient lookup",
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  centerUid?: string;
}
