import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsArray,
  IsDateString,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from "class-validator";

export class PatientRepresentativeDto {
  @ApiPropertyOptional({ example: "Jane Doe" })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  fullName?: string;

  @ApiPropertyOptional({ example: "Spouse" })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  relationship?: string;

  @ApiPropertyOptional({ example: "(555) 000-0000" })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  contact?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ["Appointments", "Orders & shipping"],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  permissions?: string[];
}

export class UpdatePatientDetailsDto {
  @ApiPropertyOptional({ example: "Maria" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: "Lopez" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ example: "1986-03-09" })
  @IsOptional()
  @IsDateString()
  dob?: string;

  @ApiPropertyOptional({ example: "(555) 318-4427" })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @ApiPropertyOptional({ example: "maria.lopez@example.com" })
  @IsOptional()
  @IsEmail()
  @MaxLength(200)
  email?: string;

  @ApiPropertyOptional({ example: "812 Pipeline Rd, Apt 4" })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  addressLine1?: string;

  @ApiPropertyOptional({ example: "Hurst" })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: "TX" })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  state?: string;

  @ApiPropertyOptional({ example: "76053" })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @ApiPropertyOptional({ example: "US" })
  @IsOptional()
  @IsString()
  @MaxLength(2)
  countryCode?: string;

  // TODO: Persist currentState in patient/intake table once schema is finalized.
  @ApiPropertyOptional({ example: "Texas" })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  currentState?: string;

  // TODO: Persist contactMethods in patient/intake table once schema is finalized.
  @ApiPropertyOptional({
    type: [String],
    example: ["SMS", "Email", "Phone", "Voicemail", "Patient portal"],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  contactMethods?: string[];

  // TODO: Persist representative in patient_representative table once schema is finalized.
  @ApiPropertyOptional({ type: PatientRepresentativeDto, nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => PatientRepresentativeDto)
  representative?: PatientRepresentativeDto | null;
}
