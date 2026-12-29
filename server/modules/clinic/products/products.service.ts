import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../../../prisma/generated/prisma/client";
import {
  CreatedByUserType,
  CenterProgramProductStatus,
  DurationUnit,
  ProgramOwnerType,
  ProgramStatus,
  ProgramPlanBillingType,
  ProgramVersionStatus,
  Status,
} from "../../../../prisma/generated/prisma/enums";
import { createUid, withUidRetry } from "../../../common/uid";
import { PrismaService } from "../../prisma/prisma.service";
import type { ClinicRequest } from "../auth/clinic-access.guard";
import type {
  CreateProductDto,
  ListProductsQueryDto,
} from "./dtos/request/create-product.dto";
import { ProductDetailsDto } from "./dtos/response/product-details.dto";

type ClinicUser = NonNullable<ClinicRequest["clinicUser"]>;

const CENTER_PROGRAM_INCLUDE = {
  program_category: true,
  program_version: {
    include: {
      program: { include: { program_category: true } },
    },
  },
  plans: {
    where: { status: Status.ACTIVE },
    include: {
      versions: {
        where: { status: ProgramVersionStatus.PUBLISHED },
        orderBy: { version_no: "desc" },
        take: 1,
      },
    },
  },
} satisfies Prisma.center_programInclude;

type ClinicProductRecord = Prisma.center_programGetPayload<{
  include: typeof CENTER_PROGRAM_INCLUDE;
}>;

type ProductStatus = "LIVE" | "INVITE_ONLY" | "DRAFT";

const STOREFRONT_STATUSES = [
  "Any",
  "LIVE",
  "HIDDEN",
  "PENDING_APPROVAL",
  "DRAFT",
] as const;
const READINESS_FILTERS = [
  "Ready",
  "States unavailable",
  "Margin < 10%",
  "Backordered",
  "Waiting on network",
  "No intake form",
];

function storefrontStatus(record: ClinicProductRecord): ProductStatus {
  if (
    record.program_version.program.status !== ProgramStatus.ACTIVE ||
    record.program_version.status !== ProgramVersionStatus.PUBLISHED
  ) {
    return "DRAFT";
  }
  return record.product_status;
}

function clinicCanView(record: ClinicProductRecord, user: ClinicUser): boolean {
  const program = record.program_version?.program;
  if (!program) return false;

  return (
    program.owner_type === ProgramOwnerType.PLATFORM ||
    (program.owner_type === ProgramOwnerType.ORGANIZATION &&
      program.central_account_uid === user.centralAccountUid &&
      program.organization_uid === user.organizationUid)
  );
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async categories() {
    return this.prisma.program_category.findMany({
      where: { status: Status.ACTIVE },
      orderBy: [{ name: "asc" }, { uid: "asc" }],
      select: { uid: true, name: true },
    });
  }

  async counts(user: ClinicUser) {
    const products = await this.list(
      {
        page: 1,
        limit: 100,
        tab: "products",
        search: "",
        category: "All",
        storefront: "Any",
        readiness: "Any",
      },
      user,
    );
    return {
      products: products.meta.total,
      // TODO: Return the clinic promo-code count when that model is implemented.
      promoCodes: 0,
    };
  }

  async list(query: ListProductsQueryDto, user: ClinicUser) {
    const [assignments, categories] = await Promise.all([
      this.prisma.center_program.findMany({
        where: { center_uid: user.centerUid, status: Status.ACTIVE },
        include: CENTER_PROGRAM_INCLUDE,
        orderBy: [{ created_at: "desc" }, { uid: "asc" }],
      }),
      this.prisma.program_category.findMany({
        where: { status: Status.ACTIVE },
        select: { name: true },
        orderBy: [{ name: "asc" }, { uid: "asc" }],
      }),
    ]);

    const products = assignments
      .filter((record) => clinicCanView(record, user))
      .map((record) => this.toRow(record));
    const search = query.search.trim().toLocaleLowerCase();
    const filtered = products.filter((product) => {
      if (query.tab !== "products") return false;
      if (
        query.category !== "All" &&
        product.categoryLabel !== query.category
      ) {
        return false;
      }
      if (search) {
        const searchable = [product.name, product.categoryLabel, product.sku]
          .join(" ")
          .toLocaleLowerCase();
        if (!searchable.includes(search)) return false;
      }
      if (
        query.storefront !== "Any" &&
        query.storefront !== product.storefront
      ) {
        return false;
      }
      return query.readiness === "Any" || query.readiness === "No intake form";
    });
    const total = filtered.length;
    const offset = (query.page - 1) * query.limit;

    return {
      data: filtered.slice(offset, offset + query.limit),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
      summary: {
        liveOnStorefront: products.filter(
          (product) => product.storefront === "LIVE",
        ).length,
        notLive: products.filter((product) => product.storefront !== "LIVE")
          .length,
      },
      facets: {
        categories: categories.map((category) => category.name),
        storefronts: STOREFRONT_STATUSES,
        readiness: READINESS_FILTERS,
      },
    };
  }

  async create(dto: CreateProductDto, user: ClinicUser) {
    const name = dto.name.trim();
    const categoryUid = dto.categoryUid.trim();
    const plans = dto.plans ?? [];
    if (!name || !categoryUid) {
      throw new BadRequestException("Product name and category are required.");
    }
    if (
      plans.length > 20 ||
      plans.some(
        (plan) =>
          !plan.courseLabel.trim() ||
          !Number.isInteger(plan.durationMonths) ||
          plan.durationMonths < 1 ||
          plan.durationMonths > 120 ||
          plan.durationMonths > 120 ||
          !Number.isInteger(plan.patientPriceCents) ||
          plan.patientPriceCents < 1 ||
          plan.patientPriceCents > 999_999_999_999,
      )
    ) {
      throw new BadRequestException(
        "Each plan needs a course label, duration, and patient price.",
      );
    }

    return withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const category = await transaction.program_category.findFirst({
          where: { uid: categoryUid, status: Status.ACTIVE },
          select: { uid: true, name: true },
        });
        if (!category) {
          throw new NotFoundException("Active program category not found.");
        }

        const sku = dto.sku?.trim() || null;
        if (
          sku &&
          (await transaction.center_program.findFirst({
            where: { center_uid: user.centerUid, internal_sku: sku },
            select: { id: true },
          }))
        ) {
          throw new BadRequestException(
            "Internal SKU is already in use at this clinic.",
          );
        }

        const actor = {
          created_by: user.uid,
          created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        };
        const program = await transaction.program.create({
          data: {
            uid: createUid(),
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            owner_type: ProgramOwnerType.ORGANIZATION,
            program_category_uid: category.uid,
            name,
            status: ProgramStatus.ACTIVE,
            ...actor,
          },
          select: { uid: true },
        });

        const tags = [
          ...new Set((dto.tags ?? []).map((tag) => tag.trim()).filter(Boolean)),
        ];
        const version = await transaction.program_version.create({
          data: {
            uid: createUid(),
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            program_uid: program.uid,
            version_no: 1,
            status: ProgramVersionStatus.PUBLISHED,
            published_at: new Date(),
            ...actor,
          },
          select: { uid: true },
        });

        const assignment = await transaction.center_program.create({
          data: {
            uid: createUid(),
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            center_uid: user.centerUid,
            program_version_uid: version.uid,
            name,
            program_category_uid: category.uid,
            internal_sku: sku,
            short_description: dto.shortDescription?.trim() || null,
            tags,
            product_status:
              dto.status === "LIVE"
                ? CenterProgramProductStatus.LIVE
                : dto.status === "INVITE_ONLY"
                  ? CenterProgramProductStatus.INVITE_ONLY
                  : CenterProgramProductStatus.DRAFT,
            status: Status.ACTIVE,
            ...actor,
          },
          select: { uid: true },
        });

        const effectiveFrom = new Date();
        for (const plan of plans) {
          const createdPlan = await transaction.center_program_plan.create({
            data: {
              uid: createUid(),
              central_account_uid: user.centralAccountUid,
              organization_uid: user.organizationUid,
              center_uid: user.centerUid,
              center_program_uid: assignment.uid,
              name: plan.courseLabel.trim(),
              status: Status.ACTIVE,
              ...actor,
            },
            select: { uid: true },
          });
          const chargeInterval =
            plan.billing === "UPFRONT_3_MONTHS"
              ? 3
              : plan.billing === "UPFRONT_6_MONTHS"
                ? 6
                : 1;
          await transaction.center_program_plan_version.create({
            data: {
              uid: createUid(),
              central_account_uid: user.centralAccountUid,
              organization_uid: user.organizationUid,
              center_uid: user.centerUid,
              center_program_plan_uid: createdPlan.uid,
              version_no: 1,
              course_duration_value: plan.durationMonths,
              course_duration_unit: DurationUnit.MONTH,
              amount_per_charge: (plan.patientPriceCents / 100).toFixed(2),
              currency: "USD",
              billing_type: ProgramPlanBillingType.RECURRING,
              charge_interval_value: chargeInterval,
              charge_interval_unit: DurationUnit.MONTH,
              visible_on_storefront: plan.visibleOnStorefront,
              status: ProgramVersionStatus.PUBLISHED,
              effective_from: effectiveFrom,
              ...actor,
            },
          });
        }

        return {
          id: assignment.uid,
          name,
          categoryLabel: category.name,
          categoryUid: category.uid,
          sku: sku ?? "",
          shortDescription: dto.shortDescription?.trim() ?? "",
          tags,
          status: dto.status ?? "DRAFT",
        } satisfies ProductDetailsDto;
      }),
    );
  }

  private toRow(record: ClinicProductRecord) {
    const status = storefrontStatus(record);
    const publishedPlans = record.plans.filter((plan) => plan.versions.length);
    const leastExpensive = publishedPlans
      .flatMap((plan) => plan.versions)
      .sort(
        (left, right) =>
          Number(left.amount_per_charge) - Number(right.amount_per_charge),
      )[0];

    // TODO: Populate medication/dosing, forms/consents, storefront listing,
    // availability, and activity from their designed models.
    return {
      id: record.uid,
      name: record.name,
      categoryLabel:
        record.program_category?.name ??
        record.program_version.program.program_category?.name ??
        "Uncategorized",
      medicationsSummary: "Not configured",
      plansSummary:
        publishedPlans.length > 0
          ? publishedPlans.map((plan) => plan.name).join(", ")
          : "Not configured",
      fromPriceLabel: leastExpensive
        ? `${leastExpensive.currency} ${leastExpensive.amount_per_charge.toFixed(2)}`
        : "—",
      storefront:
        status === "INVITE_ONLY"
          ? "HIDDEN"
          : status === "LIVE"
            ? "LIVE"
            : "DRAFT",
      activePatients: null,
      readinessLabel: "No intake form",
      readinessTone: "warning",
      sku: record.internal_sku ?? "",
    } as const;
  }
}
