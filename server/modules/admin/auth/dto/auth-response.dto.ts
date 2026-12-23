import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class AdminIdentityDto {
  @ApiProperty({
    description:
      "Record UID; application-generated IDs use 8 characters, while Prisma may generate UUIDs",
  })
  uid!: string;

  @ApiPropertyOptional()
  name?: string;

  @ApiPropertyOptional({ format: "email" })
  email?: string;

  @ApiProperty({ enum: ["ADMIN", "SUPER_ADMIN"] })
  type!: string;
}

export class AuthResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiPropertyOptional()
  message?: string;

  @ApiPropertyOptional({ type: AdminIdentityDto })
  data?: AdminIdentityDto;
}

export class ErrorResponseDto {
  @ApiProperty({ example: false })
  success!: boolean;

  @ApiProperty({ example: 401 })
  statusCode!: number;

  @ApiProperty({
    oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
    example: "Authentication required",
  })
  message!: string | string[];
}

export class LoginAttemptDto {
  @ApiProperty({
    description:
      "Record UID; application-generated IDs use 8 characters, while Prisma may generate UUIDs",
  })
  uid!: string;

  @ApiProperty({ format: "email" })
  email!: string;

  @ApiProperty({ enum: ["SUCCESS", "FAILED"] })
  status!: string;

  @ApiProperty({ format: "date-time" })
  attempted_at!: Date;

  @ApiPropertyOptional({ nullable: true })
  platform_admin_uid!: string | null;

  @ApiPropertyOptional({ nullable: true })
  failure_reason!: string | null;

  @ApiPropertyOptional({ nullable: true })
  ip_address!: string | null;

  @ApiPropertyOptional({ nullable: true })
  user_agent!: string | null;
}

export class LoginAttemptsResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: [LoginAttemptDto] })
  data!: LoginAttemptDto[];
}

export class AdminListItemDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ format: "email" })
  email!: string;

  @ApiProperty({ enum: ["ADMIN", "SUPER_ADMIN"] })
  type!: string;

  @ApiProperty({ enum: ["ACTIVE", "INACTIVE"] })
  status!: string;

  @ApiProperty({ type: String, format: "date-time" })
  created_at!: Date;

  @ApiProperty({ type: String, format: "date-time", nullable: true })
  deleted_at!: Date | null;
}
export class AdminsResponseDto {
  @ApiProperty({ example: true })
  success!: boolean;

  @ApiProperty({ type: [AdminListItemDto] })
  data!: AdminListItemDto[];
}
