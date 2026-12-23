import { Type } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsDefined,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateNested,
} from "class-validator";

export enum PatientAddressType {
  SHIPPING = "SHIPPING",
  BILLING = "BILLING",
  HOME = "HOME",
  OTHER = "OTHER",
}

export enum PatientLanguage {
  EN = "en",
  ES = "es",
}

export class CreatePatientAddressDto {
  @IsOptional()
  @IsEnum(PatientAddressType)
  addressType?: PatientAddressType = PatientAddressType.SHIPPING;

  @IsString()
  @MaxLength(200)
  @Matches(/\S/, { message: "addressLine1 must not be blank" })
  addressLine1!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  addressLine2?: string;

  @IsString()
  @MaxLength(100)
  @Matches(/\S/, { message: "city must not be blank" })
  city!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @IsOptional()
  @IsString()
  @Length(2, 2)
  @Matches(/^[A-Za-z]{2}$/, {
    message: "countryCode must be a 2-letter ISO code",
  })
  countryCode?: string = "US";

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean = true;
}

export class CreatePatientDto {
  @IsString()
  @MaxLength(100)
  @IsNotEmpty({ message: "First name is required" })
  @Matches(/\S/, { message: "First name must not be blank" })
  firstName!: string;

  @IsString()
  @MaxLength(100)
  @Matches(/\S/, { message: "Last name must not be blank" })
  lastName!: string;

  // Accepts an ISO date (YYYY-MM-DD).
  @IsDateString()
  @IsNotEmpty({ message: "Date of birth is required" })
  dob!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  sex?: string;

  @IsString()
  @MaxLength(32)
  @Matches(/\S/, { message: "mobile must not be blank" })
  @Matches(/^[0-9+().\s-]{7,32}$/, {
    message: "mobile must be a valid phone number",
  })
  mobile!: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  // Matches the modal's state selector (e.g. "TX") or optional program/language invite fields
  @IsOptional()
  @IsString()
  @MaxLength(50)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  program?: string;

  @IsOptional()
  @IsEnum(PatientLanguage)
  language?: PatientLanguage = PatientLanguage.EN;

  @IsOptional()
  @IsBoolean()
  sendInvite?: boolean = true;

  @IsDefined()
  @ValidateNested()
  @Type(() => CreatePatientAddressDto)
  address!: CreatePatientAddressDto;
}
