import { ApiProperty } from "@nestjs/swagger";

export class ProductDetailsDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  categoryLabel!: string;

  @ApiProperty()
  categoryUid!: string;

  @ApiProperty()
  sku!: string;

  @ApiProperty()
  shortDescription!: string;

  @ApiProperty({ type: [String] })
  tags!: string[];

  @ApiProperty({ enum: ["LIVE", "INVITE_ONLY", "DRAFT"] })
  status!: "LIVE" | "INVITE_ONLY" | "DRAFT";
}

export class ProductEditorPlanDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  courseLabel!: string;

  @ApiProperty()
  durationMonths!: number;

  @ApiProperty()
  patientPriceCents!: number;

  @ApiProperty({
    enum: ["MONTHLY_SUBSCRIPTION", "UPFRONT_3_MONTHS", "UPFRONT_6_MONTHS"],
  })
  billing!: "MONTHLY_SUBSCRIPTION" | "UPFRONT_3_MONTHS" | "UPFRONT_6_MONTHS";

  @ApiProperty()
  billingLabel!: string;

  @ApiProperty()
  visibleOnStorefront!: boolean;

  @ApiProperty({ nullable: true })
  estPharmacyCostCents!: number | null;

  @ApiProperty({ nullable: true })
  shippingCostCents!: number | null;

  @ApiProperty({ nullable: true })
  marginDollars!: number | null;

  @ApiProperty({ nullable: true })
  marginPercent!: number | null;

  @ApiProperty({ nullable: true })
  activePatients!: number | null;
}

export class ProductEditorDetailsDto extends ProductDetailsDto {
  @ApiProperty()
  updatedMeta!: string;

  @ApiProperty({ type: [ProductEditorPlanDto] })
  plansPricing!: { plans: ProductEditorPlanDto[] };

  @ApiProperty({ required: false })
  formsConsents?: { bindings: ProductFormBindingDto[] };
}

export class ProductCategoryDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;
}

export class ProductRowDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  categoryLabel!: string;

  @ApiProperty()
  medicationsSummary!: string;

  @ApiProperty()
  plansSummary!: string;

  @ApiProperty()
  fromPriceLabel!: string;

  @ApiProperty({ enum: ["LIVE", "HIDDEN", "PENDING_APPROVAL", "DRAFT"] })
  storefront!: "LIVE" | "HIDDEN" | "PENDING_APPROVAL" | "DRAFT";

  @ApiProperty({ nullable: true })
  activePatients!: number | null;

  @ApiProperty()
  readinessLabel!: string;

  @ApiProperty({ enum: ["success", "warning", "neutral", "danger"] })
  readinessTone!: "success" | "warning" | "neutral" | "danger";
}

export class ProductListResponseDto {
  @ApiProperty({ type: [ProductRowDto] })
  data!: ProductRowDto[];

  @ApiProperty({
    example: { page: 1, limit: 10, total: 0, totalPages: 0 },
  })
  meta!: { page: number; limit: number; total: number; totalPages: number };

  @ApiProperty({ example: { liveOnStorefront: 0, notLive: 0 } })
  summary!: { liveOnStorefront: number; notLive: number };

  @ApiProperty({
    example: { categories: [], storefronts: ["Any"], readiness: [] },
  })
  facets!: {
    categories: string[];
    storefronts: string[];
    readiness: string[];
  };
}

export class ProductTabCountsDto {
  @ApiProperty()
  products!: number;

  @ApiProperty()
  promoCodes!: number;
}

export class ProductFormOptionDto {
  @ApiProperty()
  uid!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  category!: string;

  @ApiProperty()
  versionLabel!: string;

  @ApiProperty()
  status!: string;
}

export class ProductFormBindingDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  formUid!: string;

  @ApiProperty()
  type!: string;

  @ApiProperty()
  formName!: string;

  @ApiProperty()
  versionLabel!: string;

  @ApiProperty()
  when!: string;

  @ApiProperty()
  status!: string;
}
