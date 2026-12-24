import { Type } from "class-transformer";
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class ListFormsQueryDto {
  @IsOptional()
  @IsIn([
    "patient_intakes",
    "clinical_intakes",
    "consents",
    "submissions",
    "PATIENT_INTAKE",
    "CLINICAL_INTAKE",
    "CONSENT",
  ])
  category?: string;
  @IsOptional()
  @IsIn(["patient_intakes", "clinical_intakes", "consents", "submissions"])
  tab?: string;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

export class CreateFormDto {
  @IsString() title!: string;
  @IsOptional()
  @IsIn(["PATIENT_INTAKE", "CLINICAL_INTAKE", "CONSENT"])
  category?: "PATIENT_INTAKE" | "CLINICAL_INTAKE" | "CONSENT";
  @IsOptional() @IsString() description?: string;
}

export class IntakeFormsQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional()
  @IsIn(["all", "pending_review", "awaiting_patient", "completed"])
  queue = "all";
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() program?: string;
  @IsOptional() @IsString() provider?: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsIn(["lastActivity"]) sortBy = "lastActivity";
  @IsOptional() @IsIn(["asc", "desc"]) sortOrder: "asc" | "desc" = "desc";
}

export class CreateSubmissionDto {
  @IsString() patient_uid!: string;
  @IsString() form_uid!: string;
  @IsOptional() @IsString() assigned_provider_uid?: string;
}
