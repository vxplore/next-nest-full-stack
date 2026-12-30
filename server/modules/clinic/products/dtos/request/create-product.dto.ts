import { Type } from "class-transformer";
import { PartialType } from "@nestjs/swagger";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from "class-validator";

const PRODUCT_TABS = [
  "products",
  "storefront_studio",
  "promo_codes",
  "smart_upload",
] as const;
const STOREFRONT_STATUSES = [
  "Any",
  "LIVE",
  "HIDDEN",
  "PENDING_APPROVAL",
  "DRAFT",
] as const;
const READINESS_FILTERS = [
  "Any",
  "Ready",
  "States unavailable",
  "Margin < 10%",
  "Backordered",
  "Waiting on network",
  "No intake form",
] as const;

export class CreateProductDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  categoryUid!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  shortDescription?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @IsOptional()
  @IsIn(["LIVE", "INVITE_ONLY", "DRAFT"])
  status?: "LIVE" | "INVITE_ONLY" | "DRAFT";

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => CreateProductPlanDto)
  plans?: CreateProductPlanDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ProductFormBindingInputDto)
  forms?: ProductFormBindingInputDto[];
}

export class ProductFormBindingInputDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  formUid!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(60)
  type!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  when?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  status?: string;
}

export class CreateProductPlanDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  courseLabel!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  durationMonths!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(999_999_999_999)
  patientPriceCents!: number;

  @IsIn(["MONTHLY_SUBSCRIPTION", "UPFRONT_3_MONTHS", "UPFRONT_6_MONTHS"])
  billing!: "MONTHLY_SUBSCRIPTION" | "UPFRONT_3_MONTHS" | "UPFRONT_6_MONTHS";

  @IsBoolean()
  visibleOnStorefront!: boolean;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class ListProductsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsIn(PRODUCT_TABS)
  tab: (typeof PRODUCT_TABS)[number] = "products";

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search = "";

  @IsOptional()
  @IsString()
  @MaxLength(80)
  category = "All";

  @IsOptional()
  @IsIn(STOREFRONT_STATUSES)
  storefront: (typeof STOREFRONT_STATUSES)[number] = "Any";

  @IsOptional()
  @IsIn(READINESS_FILTERS)
  readiness: (typeof READINESS_FILTERS)[number] = "Any";
}
