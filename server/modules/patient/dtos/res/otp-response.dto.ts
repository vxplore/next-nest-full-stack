import { ApiProperty } from "@nestjs/swagger";
import { Exclude, Expose } from "class-transformer";

@Exclude()
export class SendOtpResponseDto {
  @Expose()
  @ApiProperty({ example: "(555) ***-4427" })
  maskedDestination!: string;

  @Expose()
  @ApiProperty({ enum: ["sms", "email"], example: "sms" })
  channel!: "sms" | "email";

  @Expose()
  @ApiProperty({ example: 600 })
  expiresInSeconds!: number;

  @Expose()
  @ApiProperty({ example: "Maria" })
  patientFirstName?: string;

  @Expose()
  @ApiProperty({ example: "Wellness Spot" })
  clinicName?: string;

  @Expose()
  @ApiProperty({ example: "(555) 640-2210" })
  clinicPhone?: string;
}
