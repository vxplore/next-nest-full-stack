/* eslint-disable @typescript-eslint/no-require-imports */

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  ProgramOwnerType,
  ProgramStatus,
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
    program_version: {
      status: ProgramVersionStatus.DRAFT,
      settings_snapshot: {
        clientProduct: {
          sku: "WS-TIRZ",
          shortDescription: "Care plan",
          tags: ["GLP-1"],
          status: "DRAFT",
        },
      },
      program: {
        owner_type: ProgramOwnerType.ORGANIZATION,
        central_account_uid: clinicUser.centralAccountUid,
        organization_uid: clinicUser.organizationUid,
        status: ProgramStatus.DRAFT,
        name: "Metabolic Care",
        program_category: { name: "GLP-1 weight loss" },
      },
    },
    plans: [],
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
  const prisma = {
    center_program: {
      async findMany(args) {
        listArgs = args;
        return [record, otherOrganization];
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
  assert.equal(result.meta.total, 1);
  assert.deepEqual(result.summary, { liveOnStorefront: 0, notLive: 1 });
});

test("ProductsService.create creates a draft organization program and center assignment", async () => {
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
      async create(args) {
        calls.assignment = args.data;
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
      categoryLabel: " GLP-1 weight loss ",
      sku: " WS-TIRZ ",
      shortDescription: " Care plan ",
      tags: ["GLP-1", " GLP-1 ", "Injection"],
      status: "DRAFT",
    },
    clinicUser,
  );

  assert.equal(calls.categoryQuery.where.status, Status.ACTIVE);
  assert.equal(calls.program.owner_type, ProgramOwnerType.ORGANIZATION);
  assert.equal(calls.program.status, ProgramStatus.DRAFT);
  assert.equal(calls.program.central_account_uid, clinicUser.centralAccountUid);
  assert.equal(calls.program.organization_uid, clinicUser.organizationUid);
  assert.equal(calls.version.status, ProgramVersionStatus.DRAFT);
  assert.equal(calls.version.program_uid, calls.program.uid);
  assert.deepEqual(calls.version.settings_snapshot, {
    clientProduct: {
      sku: "WS-TIRZ",
      shortDescription: "Care plan",
      tags: ["GLP-1", "Injection"],
      status: "DRAFT",
    },
  });
  assert.equal(calls.assignment.program_version_uid, calls.version.uid);
  assert.equal(calls.assignment.center_uid, clinicUser.centerUid);
  assert.equal(calls.assignment.status, Status.ACTIVE);
  assert.equal(result.id, calls.assignment.uid);
});
