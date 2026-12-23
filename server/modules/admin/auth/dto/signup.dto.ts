import { ApiProperty } from "@nestjs/swagger";
import { Transform } from "class-transformer";
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class SignupDto {
  @ApiProperty({ example: "Platform Admin", maxLength: 100 })
  @IsString()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiProperty({ example: "admin@example.com", maxLength: 254 })
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ minLength: 4, maxLength: 72, writeOnly: true })
  @IsString()
  @MinLength(4)
  @MaxLength(72)
  password!: string;
}
