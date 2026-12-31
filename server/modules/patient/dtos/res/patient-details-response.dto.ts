import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Exclude, Expose, Type } from "class-transformer";

@Exclude()
export class PatientRepresentativeResponseDto {
  @Expose()
  @ApiProperty({ example: "Jane Doe" })
  fullName!: string;

  @Expose()
  @ApiProperty({ example: "Spouse" })
  relationship!: string;

  @Expose()
  @ApiProperty({ example: "(555) 000-0000" })
  contact!: string;

  @Expose()
  @ApiProperty({ type: [String] })
  permissions!: string[];
}

@Exclude()
export class PatientDetailsResponseDto {
  @Expose()
  @ApiProperty({ example: "P1234567" })
  uid!: string;

  @Expose()
  @ApiProperty({ example: "Maria Lopez" })
  legalName!: string;

  @Expose()
  @ApiProperty({ example: "Maria" })
  firstName!: string;

  @Expose()
  @ApiProperty({ example: "Lopez" })
  lastName!: string;

  @Expose()
  @ApiPropertyOptional({ example: "1986-03-09", nullable: true })
  dob!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: "Female", nullable: true })
  sexAtBirth!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: "(555) 318-4427", nullable: true })
  phone!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: "maria.lopez@example.com", nullable: true })
  email!: string | null;

  @Expose()
  @ApiProperty({ example: "812 Pipeline Rd, Apt 4" })
  addressLine1!: string;

  @Expose()
  @ApiProperty({ example: "Hurst" })
  city!: string;

  @Expose()
  @ApiProperty({ example: "TX" })
  state!: string;

  @Expose()
  @ApiProperty({ example: "76053" })
  postalCode!: string;

  @Expose()
  @ApiProperty({ example: "US" })
  countryCode!: string;

  @Expose()
  @ApiProperty({ example: "Texas" })
  currentState!: string;

  @Expose()
  @ApiProperty({
    type: [String],
    example: ["SMS", "Email", "Phone", "Voicemail", "Patient portal"],
  })
  contactMethods!: string[];

  @Expose()
  @ApiPropertyOptional({
    type: PatientRepresentativeResponseDto,
    nullable: true,
  })
  @Type(() => PatientRepresentativeResponseDto)
  representative!: PatientRepresentativeResponseDto | null;

  @Expose()
  @ApiProperty({ example: "Wellness Spot" })
  clinicName!: string;

  @Expose()
  @ApiPropertyOptional({ example: "Weight Loss Clinic · Hurst, TX" })
  clinicSubtitle!: string | null;

  @Expose()
  @ApiPropertyOptional({ example: "(555) 640-2210" })
  clinicPhone!: string | null;
}
