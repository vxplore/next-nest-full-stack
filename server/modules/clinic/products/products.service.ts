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
  ProgramFormPurpose,
  ProgramFormTrigger,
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
  CreateProductPlanDto,
  CreateProductDto,
  ListProductsQueryDto,
  UpdateProductDto,
} from "./dtos/request/create-product.dto";
import {
  ProductDetailsDto,
  ProductEditorDetailsDto,
} from "./dtos/response/product-details.dto";

type ClinicUser = NonNullable<ClinicRequest["clinicUser"]>;

const PURPOSE_FROM_LABEL: Record<string, ProgramFormPurpose> = {
  Intake: ProgramFormPurpose.INTAKE,
  "Refill check-in": ProgramFormPurpose.REFILL_CHECK_IN,
  Consent: ProgramFormPurpose.CONSENT,
  Lab: ProgramFormPurpose.LAB,
};

const PURPOSE_TO_LABEL: Record<ProgramFormPurpose, string> = {
  [ProgramFormPurpose.INTAKE]: "Intake",
  [ProgramFormPurpose.REFILL_CHECK_IN]: "Refill check-in",
  [ProgramFormPurpose.CONSENT]: "Consent",
  [ProgramFormPurpose.LAB]: "Lab",
};

const TRIGGER_FROM_LABEL: Record<string, ProgramFormTrigger> = {
  "First visit": ProgramFormTrigger.FIRST_VISIT,
  "Before each refill": ProgramFormTrigger.BEFORE_EACH_REFILL,
  "Every 12 months": ProgramFormTrigger.EVERY_12_MONTHS,
  "If none in last 12 months": ProgramFormTrigger.IF_NONE_IN_LAST_12_MONTHS,
  "Enrollment": ProgramFormTrigger.ENROLLMENT,
};

const TRIGGER_TO_LABEL: Record<ProgramFormTrigger, string> = {
  [ProgramFormTrigger.ENROLLMENT]: "Enrollment",
  [ProgramFormTrigger.FIRST_VISIT]: "First visit",
  [ProgramFormTrigger.BEFORE_EACH_REFILL]: "Before each refill",
  [ProgramFormTrigger.EVERY_12_MONTHS]: "Every 12 months",
  [ProgramFormTrigger.IF_NONE_IN_LAST_12_MONTHS]: "If none in last 12 months",
};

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
  form_assignment_rules: {
    where: { status: Status.ACTIVE },
    orderBy: [{ sequence: "asc" }, { created_at: "asc" }],
    include: {
      form_version: {
        include: {
          form: {
            include: {
              translations: {
                orderBy: [{ locale: "asc" }],
                take: 1,
              },
            },
          },
        },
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

function billingCadence(
  intervalValue: number | null,
  intervalUnit: DurationUnit | null,
): CreateProductPlanDto["billing"] {
  if (intervalUnit === DurationUnit.MONTH && intervalValue === 3) {
    return "UPFRONT_3_MONTHS";
  }
  if (intervalUnit === DurationUnit.MONTH && intervalValue === 6) {
    return "UPFRONT_6_MONTHS";
  }
  return "MONTHLY_SUBSCRIPTION";
}

function billingLabel(billing: CreateProductPlanDto["billing"]): string {
  if (billing === "UPFRONT_3_MONTHS") return "Upfront, renews every 3 months";
  if (billing === "UPFRONT_6_MONTHS") return "Upfront, renews every 6 months";
  return "Monthly subscription";
}

function durationInMonths(value: number, unit: DurationUnit): number {
  if (unit === DurationUnit.YEAR) return value * 12;
  if (unit === DurationUnit.WEEK)
    return Math.max(1, Math.ceil((value * 7) / 30));
  if (unit === DurationUnit.DAY) return Math.max(1, Math.ceil(value / 30));
  return value;
}

function chargeIntervalFor(billing: CreateProductPlanDto["billing"]): number {
  if (billing === "UPFRONT_3_MONTHS") return 3;
  if (billing === "UPFRONT_6_MONTHS") return 6;
  return 1;
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async categories() {
    return this.prisma.program.findMany({
      where: { status: ProgramStatus.ACTIVE },
      orderBy: [{ name: "asc" }, { uid: "asc" }],
      select: { uid: true, name: true },
    });
  }

  async availableForms(user: ClinicUser) {
    const forms = await this.prisma.form.findMany({
      where: {
        status: Status.ACTIVE,
        OR: [
          { center_uid: user.centerUid },
          { organization_uid: user.organizationUid, center_uid: null },
          { central_account_uid: user.centralAccountUid, organization_uid: null },
          { owner_type: "PLATFORM" },
        ],
      },
      orderBy: [{ updated_at: "desc" }, { uid: "asc" }],
      include: {
        translations: {
          orderBy: [{ locale: "asc" }],
          take: 1,
        },
        versions: {
          orderBy: [{ version_no: "desc" }],
          take: 1,
        },
      },
    });

    return forms.map((form) => {
      const title =
        form.translations[0]?.title?.trim() || form.slug || form.uid;
      const latestVersion = form.versions[0];
      const versionLabel = latestVersion
        ? `v${latestVersion.version_no}`
        : "—";
      const status = latestVersion?.status === "PUBLISHED" ? "Published" : "Draft";
      return {
        uid: form.uid,
        name: title,
        category: form.category,
        versionLabel,
        status,
      };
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

  private hasInvalidPlans(plans: CreateProductPlanDto[]): boolean {
    return (
      plans.length > 20 ||
      plans.some(
        (plan) =>
          !plan.courseLabel.trim() ||
          !Number.isInteger(plan.durationMonths) ||
          plan.durationMonths < 1 ||
          plan.durationMonths > 120 ||
          !Number.isInteger(plan.patientPriceCents) ||
          plan.patientPriceCents < 1 ||
          plan.patientPriceCents > 999_999_999_999,
      )
    );
  }

  async get(id: string, user: ClinicUser) {
    const record = await this.prisma.center_program.findFirst({
      where: { uid: id, center_uid: user.centerUid, status: Status.ACTIVE },
      include: CENTER_PROGRAM_INCLUDE,
    });
    if (!record || !clinicCanView(record, user)) {
      throw new NotFoundException("Product not found.");
    }

    return this.toEditorDetails(record);
  }

  private async savePlans(
    transaction: Prisma.TransactionClient,
    record: ClinicProductRecord,
    plans: CreateProductPlanDto[],
    user: ClinicUser,
  ) {
    if (this.hasInvalidPlans(plans)) {
      throw new BadRequestException(
        "Each plan needs a course label, duration, and patient price.",
      );
    }

    const existingPlans = new Map(record.plans.map((plan) => [plan.uid, plan]));
    const seenIds = new Set<string>();
    const actor = {
      created_by: user.uid,
      created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
    };
    const effectiveFrom = new Date();

    for (const plan of plans) {
      if (plan.id && seenIds.has(plan.id)) {
        throw new BadRequestException("A plan was included more than once.");
      }
      if (plan.id) seenIds.add(plan.id);

      const existing = plan.id ? existingPlans.get(plan.id) : undefined;
      if (plan.id && !existing) {
        if (plan.id.startsWith("plan-")) {
          throw new BadRequestException(
            "New plans must not include an existing plan identifier.",
          );
        }
        throw new BadRequestException("Plan does not belong to this product.");
      }

      if (!existing) {
        const created = await transaction.center_program_plan.create({
          data: {
            uid: createUid(),
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            center_uid: user.centerUid,
            center_program_uid: record.uid,
            name: plan.courseLabel.trim(),
            status: Status.ACTIVE,
            ...actor,
          },
          select: { uid: true },
        });
        await this.createPlanVersion(
          transaction,
          created.uid,
          plan,
          user,
          1,
          effectiveFrom,
        );
        continue;
      }

      if (existing.name !== plan.courseLabel.trim()) {
        await transaction.center_program_plan.update({
          where: { uid: existing.uid },
          data: {
            name: plan.courseLabel.trim(),
            updated_by: user.uid,
            updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
          },
        });
      }

      const currentVersion = existing.versions[0];
      const chargeInterval = chargeIntervalFor(plan.billing);
      const termsChanged =
        !currentVersion ||
        currentVersion.course_duration_unit !== DurationUnit.MONTH ||
        currentVersion.course_duration_value !== plan.durationMonths ||
        Math.round(Number(currentVersion.amount_per_charge) * 100) !==
          plan.patientPriceCents ||
        currentVersion.billing_type !== ProgramPlanBillingType.RECURRING ||
        currentVersion.charge_interval_unit !== DurationUnit.MONTH ||
        currentVersion.charge_interval_value !== chargeInterval ||
        currentVersion.visible_on_storefront !== plan.visibleOnStorefront;
      if (!termsChanged) continue;

      const latestVersion =
        await transaction.center_program_plan_version.findFirst({
          where: { center_program_plan_uid: existing.uid },
          orderBy: { version_no: "desc" },
          select: { version_no: true },
        });
      const versionNo = (latestVersion?.version_no ?? 0) + 1;
      const nextEffectiveFrom = currentVersion
        ? new Date(
            Math.max(
              effectiveFrom.getTime(),
              currentVersion.effective_from.getTime() + 1,
            ),
          )
        : effectiveFrom;

      if (currentVersion && !currentVersion.effective_to) {
        await transaction.center_program_plan_version.update({
          where: { uid: currentVersion.uid },
          data: {
            effective_to: nextEffectiveFrom,
            updated_by: user.uid,
            updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
          },
        });
      }

      await this.createPlanVersion(
        transaction,
        existing.uid,
        plan,
        user,
        versionNo,
        nextEffectiveFrom,
      );
    }

    const removedPlanIds = [...existingPlans.keys()].filter(
      (planId) => !seenIds.has(planId),
    );
    if (removedPlanIds.length > 0) {
      await transaction.center_program_plan.updateMany({
        where: {
          uid: { in: removedPlanIds },
          center_program_uid: record.uid,
        },
        data: {
          status: Status.INACTIVE,
          updated_by: user.uid,
          updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        },
      });
    }
  }

  private async createPlanVersion(
    transaction: Prisma.TransactionClient,
    planUid: string,
    plan: CreateProductPlanDto,
    user: ClinicUser,
    versionNo: number,
    effectiveFrom: Date,
  ) {
    await transaction.center_program_plan_version.create({
      data: {
        uid: createUid(),
        central_account_uid: user.centralAccountUid,
        organization_uid: user.organizationUid,
        center_uid: user.centerUid,
        center_program_plan_uid: planUid,
        version_no: versionNo,
        course_duration_value: plan.durationMonths,
        course_duration_unit: DurationUnit.MONTH,
        amount_per_charge: (plan.patientPriceCents / 100).toFixed(2),
        currency: "USD",
        billing_type: ProgramPlanBillingType.RECURRING,
        charge_interval_value: chargeIntervalFor(plan.billing),
        charge_interval_unit: DurationUnit.MONTH,
        visible_on_storefront: plan.visibleOnStorefront,
        status: ProgramVersionStatus.PUBLISHED,
        effective_from: effectiveFrom,
        created_by: user.uid,
        created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
      },
    });
  }

  async update(id: string, dto: UpdateProductDto, user: ClinicUser) {
    if (dto.plans !== undefined && this.hasInvalidPlans(dto.plans)) {
      throw new BadRequestException(
        "Each plan needs a course label, duration, and patient price.",
      );
    }
    if (dto.name !== undefined && !dto.name.trim()) {
      throw new BadRequestException("Product name is required.");
    }
    if (dto.categoryUid !== undefined && !dto.categoryUid.trim()) {
      throw new BadRequestException("Product category is required.");
    }

    await withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const record = await transaction.center_program.findFirst({
          where: { uid: id, center_uid: user.centerUid, status: Status.ACTIVE },
          include: CENTER_PROGRAM_INCLUDE,
        });
        if (!record || !clinicCanView(record, user)) {
          throw new NotFoundException("Product not found.");
        }

        const data: Prisma.center_programUpdateInput = {
          updated_by: user.uid,
          updated_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        };
        if (dto.name !== undefined) data.name = dto.name.trim();
        if (dto.categoryUid !== undefined) {
          const program = await transaction.program.findFirst({
            where: { uid: dto.categoryUid.trim(), status: ProgramStatus.ACTIVE },
            select: { uid: true, program_category_uid: true },
          });
          if (!program) {
            throw new NotFoundException("Active program not found.");
          }
          data.program = { connect: { uid: program.uid } };
          data.program_category = program.program_category_uid
            ? { connect: { uid: program.program_category_uid } }
            : { disconnect: true };
        }
        if (dto.sku !== undefined) {
          const sku = dto.sku.trim() || null;
          if (
            sku &&
            (await transaction.center_program.findFirst({
              where: {
                center_uid: user.centerUid,
                internal_sku: sku,
                uid: { not: record.uid },
              },
              select: { id: true },
            }))
          ) {
            throw new BadRequestException(
              "Internal SKU is already in use at this clinic.",
            );
          }
          data.internal_sku = sku;
        }
        if (dto.shortDescription !== undefined) {
          data.short_description = dto.shortDescription.trim() || null;
        }
        if (dto.tags !== undefined) {
          data.tags = [
            ...new Set(dto.tags.map((tag) => tag.trim()).filter(Boolean)),
          ];
        }
        if (dto.status !== undefined) {
          data.product_status =
            dto.status === "LIVE"
              ? CenterProgramProductStatus.LIVE
              : dto.status === "INVITE_ONLY"
                ? CenterProgramProductStatus.INVITE_ONLY
                : CenterProgramProductStatus.DRAFT;
        }
        await transaction.center_program.update({
          where: { uid: record.uid },
          data,
        });

        if (dto.plans !== undefined) {
          await this.savePlans(transaction, record, dto.plans, user);
        }
        if (dto.forms !== undefined) {
          await this.syncFormBindings(transaction, record, dto.forms, user);
        }
      }),
    );

    return this.get(id, user);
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
    if (!name || !categoryUid) {
      throw new BadRequestException("Product name and category are required.");
    }
    const plans = dto.plans ?? [];
    if (this.hasInvalidPlans(plans)) {
      throw new BadRequestException(
        "Each plan needs a course label, duration, and patient price.",
      );
    }

    return withUidRetry(() =>
      this.prisma.$transaction(async (transaction) => {
        const program = await transaction.program.findFirst({
          where: { uid: categoryUid, status: ProgramStatus.ACTIVE },
          select: { uid: true, name: true, program_category_uid: true },
        });
        if (!program) {
          throw new NotFoundException("Active program not found.");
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

        const tags = [
          ...new Set((dto.tags ?? []).map((tag) => tag.trim()).filter(Boolean)),
        ];
        let version = await transaction.program_version.findFirst({
          where: {
            program_uid: program.uid,
            status: ProgramVersionStatus.PUBLISHED,
          },
          orderBy: [{ version_no: "desc" }, { created_at: "desc" }],
          select: { uid: true },
        });
        if (!version) {
          version = await transaction.program_version.create({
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
        }

        const assignment = await transaction.center_program.create({
          data: {
            uid: createUid(),
            central_account_uid: user.centralAccountUid,
            organization_uid: user.organizationUid,
            center_uid: user.centerUid,
            program_uid: program.uid,
            program_version_uid: version.uid,
            name,
            program_category_uid: program.program_category_uid,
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

        if (dto.forms?.length) {
          await this.syncFormBindings(
            transaction,
            {
              uid: assignment.uid,
              center_uid: user.centerUid,
              organization_uid: user.organizationUid,
              central_account_uid: user.centralAccountUid,
            },
            dto.forms,
            user,
          );
        }

        return {
          id: assignment.uid,
          name,
          categoryLabel: program.name,
          categoryUid: program.uid,
          sku: sku ?? "",
          shortDescription: dto.shortDescription?.trim() ?? "",
          tags,
          status: dto.status ?? "DRAFT",
        } satisfies ProductDetailsDto;
      }),
    );
  }

  private toEditorDetails(
    record: ClinicProductRecord,
  ): ProductEditorDetailsDto {
    const program = record.program_version.program;
    const plans = record.plans.flatMap((plan) => {
      const version = plan.versions[0];
      if (!version) return [];

      const billing = billingCadence(
        version.charge_interval_value,
        version.charge_interval_unit,
      );
      const durationMonths = durationInMonths(
        version.course_duration_value,
        version.course_duration_unit,
      );
      const patientPriceCents = Math.round(
        Number(version.amount_per_charge) * 100,
      );
      return [
        {
          id: plan.uid,
          courseLabel: plan.name,
          durationMonths,
          patientPriceCents,
          perMonthCents: Math.round(patientPriceCents / durationMonths),
          billing,
          billingLabel: billingLabel(billing),
          visibleOnStorefront: version.visible_on_storefront,
          estPharmacyCostCents: null,
          shippingCostCents: null,
          marginDollars: null,
          marginPercent: null,
          activePatients: null,
        },
      ];
    });

    return {
      id: record.uid,
      name: record.name,
      categoryUid: record.program_uid,
      categoryLabel: program.name,
      sku: record.internal_sku ?? "",
      shortDescription: record.short_description ?? "",
      tags: record.tags,
      status: storefrontStatus(record),
      updatedMeta: record.updated_at.toISOString(),
      plansPricing: { plans },
      formsConsents: {
        bindings: (record.form_assignment_rules ?? []).map((rule) => {
          const form = rule.form_version.form;
          const title =
            form.translations[0]?.title?.trim() || form.slug || form.uid;
          const versionLabel = `v${rule.form_version.version_no}`;
          return {
            id: rule.uid,
            formUid: form.uid,
            type: PURPOSE_TO_LABEL[rule.purpose] ?? rule.purpose,
            formName: title,
            versionLabel,
            when: TRIGGER_TO_LABEL[rule.trigger] ?? rule.trigger,
            status: rule.required
              ? "Required"
              : rule.form_version.status === "PUBLISHED"
                ? "Published"
                : "Draft",
          };
        }),
      },
    };
  }

  private async syncFormBindings(
    transaction: Prisma.TransactionClient,
    assignment: {
      uid: string;
      center_uid: string;
      organization_uid: string;
      central_account_uid: string;
    },
    forms: Array<{
      id?: string;
      formUid: string;
      type: string;
      when?: string;
      status?: string;
    }>,
    user: ClinicUser,
  ) {
    await transaction.program_form_assignment_rule.deleteMany({
      where: { center_program_uid: assignment.uid },
    });

    for (let index = 0; index < forms.length; index += 1) {
      const item = forms[index];
      const formVersion = await transaction.form_version.findFirst({
        where: { form_uid: item.formUid },
        orderBy: [{ status: "asc" }, { version_no: "desc" }],
        select: { uid: true },
      });
      if (!formVersion) continue;

      await transaction.program_form_assignment_rule.create({
        data: {
          uid: createUid(),
          central_account_uid: assignment.central_account_uid,
          organization_uid: assignment.organization_uid,
          center_uid: assignment.center_uid,
          center_program_uid: assignment.uid,
          form_version_uid: formVersion.uid,
          purpose:
            PURPOSE_FROM_LABEL[item.type.trim()] ?? ProgramFormPurpose.INTAKE,
          trigger: ProgramFormTrigger.ENROLLMENT,
          required: item.status?.trim() === "Required",
          sequence: index,
          status: Status.ACTIVE,
          created_by: user.uid,
          created_by_user_type: CreatedByUserType.ORGANIZATION_USER,
        },
      });
    }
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
