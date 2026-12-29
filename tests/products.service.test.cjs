/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  ProgramOwnerType,
  ProgramStatus,
  ProgramPlanBillingType,
  CenterProgramProductStatus,
  ProgramVersionStatus,
  Status,
} = require("../prisma/generated/prisma/enums");
const {
  ProductsService,
} = require("../server/modules/clinic/products/products.service");

const clinicUser = {
  uid: "user_1234",
  centralAccountUid: "account_1",
  organizationUid: "organization_1",
  centerUid: "center_1",
  role: "OWNER",
};

function assignment(overrides = {}) {
  return {
    uid: "center_program_1",
    name: "Metabolic Care",
    internal_sku: "WS-TIRZ",
    product_status: CenterProgramProductStatus.DRAFT,
    program_category: null,
    program_version: {
      status: ProgramVersionStatus.PUBLISHED,
      settings_snapshot: null,
      program: {
        owner_type: ProgramOwnerType.ORGANIZATION,
        central_account_uid: clinicUser.centralAccountUid,
        organization_uid: clinicUser.organizationUid,
        status: ProgramStatus.ACTIVE,
        name: "Metabolic Care",
        program_category: { name: "GLP-1 weight loss" },
      },
    },
    plans: [
      {
        name: "1 month",
        versions: [
          {
            amount_per_charge: 399,
            currency: "USD",
          },
        ],
      },
    ],
    ...overrides,
  };
}

test("ProductsService.list scopes and filters clinic program assignments", async () => {
  let listArgs;
  const record = assignment();
  const otherOrganization = assignment({
    uid: "center_program_2",
    program_version: {
      ...record.program_version,
      program: {
        ...record.program_version.program,
        organization_uid: "other_organization",
      },
    },
  });
  const orphanedAssignment = assignment({
    uid: "center_program_orphan",
    program_version: null,
  });
  const prisma = {
    center_program: {
      async findMany(args) {
        listArgs = args;
        return [record, otherOrganization, orphanedAssignment];
      },
    },
    program_category: {
      async findMany() {
        return [{ name: "GLP-1 weight loss" }];
      },
    },
  };
  const service = new ProductsService(prisma);

  const result = await service.list(
    {
      page: 1,
      limit: 10,
      tab: "products",
      search: "tirz",
      category: "All",
      storefront: "Any",
      readiness: "Any",
    },
    clinicUser,
  );

  assert.deepEqual(listArgs.where, {
    center_uid: clinicUser.centerUid,
    status: Status.ACTIVE,
  });
  assert.equal(result.data[0].id, record.uid);
  assert.equal(result.data[0].name, "Metabolic Care");
  assert.equal(result.data[0].sku, "WS-TIRZ");
  assert.equal(result.data[0].plansSummary, "1 month");
  assert.equal(result.data[0].fromPriceLabel, "USD 399.00");
  assert.equal(result.meta.total, 1);
  assert.deepEqual(result.summary, { liveOnStorefront: 0, notLive: 1 });
});

test("ProductsService.create persists product details and plan terms", async () => {
  const calls = {};
  const transaction = {
    program_category: {
      async findFirst(args) {
        calls.categoryQuery = args;
        return { uid: "category_1", name: "GLP-1 weight loss" };
      },
    },
    program: {
      async create(args) {
        calls.program = args.data;
        return { uid: args.data.uid };
      },
    },
    program_version: {
      async create(args) {
        calls.version = args.data;
        return { uid: args.data.uid };
      },
    },
    center_program: {
      async findFirst() {
        return null;
      },
      async create(args) {
        calls.assignment = args.data;
        return { uid: args.data.uid };
      },
    },
    center_program_plan: {
      async create(args) {
        calls.plan = args.data;
        return { uid: "center_plan_1" };
      },
    },
    center_program_plan_version: {
      async create(args) {
        calls.planVersion = args.data;
        return { uid: args.data.uid };
      },
    },
  };
  const prisma = {
    async $transaction(callback) {
      return callback(transaction);
    },
  };
  const service = new ProductsService(prisma);

  const result = await service.create(
    {
      name: "  Metabolic Care ",
      categoryUid: "category_1",
      sku: " WS-TIRZ ",
      shortDescription: " Care plan ",
      tags: ["GLP-1", " GLP-1 ", "Injection"],
      status: "DRAFT",
      plans: [
        {
          courseLabel: "1 month",
          durationMonths: 1,
          patientPriceCents: 39900,
          billing: "MONTHLY_SUBSCRIPTION",
          visibleOnStorefront: true,
        },
      ],
    },
    clinicUser,
  );

  assert.deepEqual(calls.categoryQuery.where, {
    uid: "category_1",
    status: Status.ACTIVE,
  });
  assert.equal(calls.program.owner_type, ProgramOwnerType.ORGANIZATION);
  assert.equal(calls.program.status, ProgramStatus.ACTIVE);
  assert.equal(calls.program.central_account_uid, clinicUser.centralAccountUid);
  assert.equal(calls.program.organization_uid, clinicUser.organizationUid);
  assert.equal(calls.version.status, ProgramVersionStatus.PUBLISHED);
  assert.equal(calls.version.program_uid, calls.program.uid);
  assert.equal(calls.assignment.program_version_uid, calls.version.uid);
  assert.equal(calls.assignment.name, "Metabolic Care");
  assert.equal(calls.assignment.program_category_uid, "category_1");
  assert.equal(calls.assignment.internal_sku, "WS-TIRZ");
  assert.equal(calls.assignment.short_description, "Care plan");
  assert.deepEqual(calls.assignment.tags, ["GLP-1", "Injection"]);
  assert.equal(calls.assignment.center_uid, clinicUser.centerUid);
  assert.equal(calls.assignment.status, Status.ACTIVE);
  assert.equal(calls.plan.center_program_uid, calls.assignment.uid);
  assert.equal(calls.plan.name, "1 month");
  assert.equal(calls.planVersion.center_program_plan_uid, "center_plan_1");
  assert.equal(calls.planVersion.course_duration_value, 1);
  assert.equal(calls.planVersion.amount_per_charge, "399.00");
  assert.equal(
    calls.planVersion.billing_type,
    ProgramPlanBillingType.RECURRING,
  );
  assert.equal(calls.planVersion.charge_interval_value, 1);
  assert.equal(calls.planVersion.visible_on_storefront, true);
  assert.equal(result.id, calls.assignment.uid);
});
