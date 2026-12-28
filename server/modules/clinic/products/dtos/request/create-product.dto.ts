import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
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
  categoryLabel!: string;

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
  @IsIn(["DRAFT"])
  status?: "DRAFT";
}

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
