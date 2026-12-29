import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "../../../../prisma/generated/prisma/client";
import {
  CreatedByUserType,
  ProgramOwnerType,
  ProgramStatus,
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

type ProductSettings = {
  sku: string;
  shortDescription: string;
  tags: string[];
  status?: ProductStatus;
};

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

function isJsonObject(value: unknown): value is Prisma.JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function productSettings(value: Prisma.JsonValue | null): ProductSettings {
  if (!isJsonObject(value) || !isJsonObject(value.clientProduct)) {
    return { sku: "", shortDescription: "", tags: [] };
  }

  const settings = value.clientProduct;
  const tags = settings.tags;
  const status = settings.status;
  return {
    sku: typeof settings.sku === "string" ? settings.sku : "",
    shortDescription:
      typeof settings.shortDescription === "string"
        ? settings.shortDescription
        : "",
    tags:
      Array.isArray(tags) && tags.every((tag) => typeof tag === "string")
        ? tags
        : [],
    status:
      status === "LIVE" || status === "INVITE_ONLY" || status === "DRAFT"
        ? status
        : undefined,
  };
}

function storefrontStatus(record: ClinicProductRecord): ProductStatus {
  const configuredStatus = productSettings(
    record.program_version.settings_snapshot,
  ).status;
  if (
    record.program_version.program.status !== ProgramStatus.ACTIVE ||
    record.program_version.status !== ProgramVersionStatus.PUBLISHED
  ) {
    return "DRAFT";
  }
  return configuredStatus === "INVITE_ONLY" ? "INVITE_ONLY" : "LIVE";
}

function clinicCanView(record: ClinicProductRecord, user: ClinicUser): boolean {
  return (
    record.program_version.program.owner_type === ProgramOwnerType.PLATFORM ||
    (record.program_version.program.owner_type ===
      ProgramOwnerType.ORGANIZATION &&
      record.program_version.program.central_account_uid ===
        user.centralAccountUid &&
      record.program_version.program.organization_uid === user.organizationUid)
  );
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async categories() {
    const categories = await this.prisma.program_category.findMany({
      where: { status: Status.ACTIVE },
      orderBy: [{ name: "asc" }, { uid: "asc" }],
      select: { name: true },
    });
    return categories.map((category) => category.name);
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
    const categoryName = dto.categoryLabel.trim();
    if (!name || !categoryName) {
      throw new BadRequestException("Product name and category are required.");
    }
    if (dto.status && dto.status !== "DRAFT") {
      throw new BadRequestException(
        "Products must be created as drafts until clinical content, plans, and storefront readiness are configured.",
      );
    }

    return withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const category = await transaction.program_category.findFirst({
          where: { name: categoryName, status: Status.ACTIVE },
          select: { uid: true, name: true },
        });
        if (!category) {
          throw new NotFoundException("Active program category not found.");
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
            status: ProgramStatus.DRAFT,
            ...actor,
          },
          select: { uid: true },
        });

        const tags = [
          ...new Set((dto.tags ?? []).map((tag) => tag.trim()).filter(Boolean)),
        ];
        // Keep portal-only basics versioned until dedicated models are designed.
        const settingsSnapshot: Prisma.InputJsonObject = {
          clientProduct: {
            sku: dto.sku?.trim() ?? "",
            shortDescription: dto.shortDescription?.trim() ?? "",
            tags,
            status: "DRAFT",
          },
        };
        const version = await transaction.program_version.create({
          data: {
            uid: createUid(),
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            program_uid: program.uid,
            version_no: 1,
            settings_snapshot: settingsSnapshot,
            status: ProgramVersionStatus.DRAFT,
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
            status: Status.ACTIVE,
            ...actor,
          },
          select: { uid: true },
        });

        return {
          id: assignment.uid,
          name,
          categoryLabel: category.name,
          sku: dto.sku?.trim() ?? "",
          shortDescription: dto.shortDescription?.trim() ?? "",
          tags,
          status: "DRAFT",
        } satisfies ProductDetailsDto;
      }),
    );
  }

  private toRow(record: ClinicProductRecord) {
    const settings = productSettings(record.program_version.settings_snapshot);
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
      name: record.program_version.program.name,
      categoryLabel: record.program_version.program.program_category.name,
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
      sku: settings.sku,
    } as const;
  }
}
