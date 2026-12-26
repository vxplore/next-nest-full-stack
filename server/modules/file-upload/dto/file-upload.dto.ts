import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, MaxLength } from "class-validator";

export class UploadTempFileBodyDto {
  @ApiPropertyOptional({
    description: "Optional idempotency key to prevent duplicate submissions",
    maxLength: 128,
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  idempotencyKey?: string;
}

export class FileUidParamDto {
  @ApiProperty({ example: "a1b2c3d4" })
  @IsString()
  @MaxLength(64)
  uid!: string;
}

export class OrganizationUidParamDto {
  @ApiProperty({ example: "org12345" })
  @IsString()
  @MaxLength(64)
  organizationUid!: string;
}

export class TempUploadResponseDto {
  @ApiProperty({ example: "a1b2c3d4" })
  uid!: string;

  @ApiProperty({ example: "license.pdf" })
  originalFilename!: string;

  @ApiProperty({ example: "a1b2c3d4-license.pdf" })
  storedFilename!: string;

  @ApiProperty({ example: "application/pdf" })
  mimeType!: string;

  @ApiProperty({ example: 102400 })
  fileSize!: number;

  @ApiProperty({ example: "TEMPORARY" })
  status!: string;

  @ApiProperty({ example: "LOCAL" })
  storageProvider!: string;

  @ApiProperty({ nullable: true })
  expiresAt!: Date | null;

  @ApiProperty({
    description:
      "Ownership proof token for pre-authentication temporary file deletion or onboarding attachment",
  })
  ownershipToken!: string;
}

export class GlobalUploadResponseDto {
  @ApiProperty({ example: "a1b2c3d4" })
  uid!: string;

  @ApiProperty({ example: "license.pdf" })
  originalFilename!: string;

  @ApiProperty({ example: "a1b2c3d4-license.pdf" })
  storedFilename!: string;

  @ApiProperty({ example: "application/pdf" })
  mimeType!: string;

  @ApiProperty({ example: 102400 })
  fileSize!: number;

  @ApiProperty({ example: "pdf", enum: ["pdf", "images", "documents"] })
  folder!: "pdf" | "images" | "documents";

  @ApiProperty({ example: "uploads/global/pdf/a1b2c3d4-license.pdf" })
  storageKey!: string;

  @ApiProperty({ example: "ACTIVE" })
  status!: string;

  @ApiProperty({ example: "LOCAL" })
  storageProvider!: string;

  @ApiProperty({
    description: "Ownership proof token for accessing the uploaded file",
  })
  ownershipToken!: string;
}
