/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} = require("@nestjs/common");
const { GUARDS_METADATA } = require("@nestjs/common/constants");
const {
  MasterDataController,
} = require("../server/modules/admin/master/master.controller");
const {
  MasterDataService,
} = require("../server/modules/admin/master/master.service");
const { AdminAuthGuard } = require("../server/modules/admin/auth/auth.guard");
const {
  SameOriginGuard,
} = require("../server/modules/admin/auth/same-origin.guard");
const {
  SuperAdminGuard,
} = require("../server/modules/admin/pharmacy/super-admin.guard");

function qualificationRecord(overrides = {}) {
  const timestamp = new Date("2026-12-28T00:00:00.000Z");
  return {
    id: 1,
    uid: "DEG01",
    central_account_uid: null,
    organization_uid: null,
    center_uid: null,
    name: "Doctor of Medicine",
    abbreviation: "MD",
    status: "ACTIVE",
    created_by: "admin_01",
    created_by_user_type: "SUPER_ADMIN",
    updated_by: null,
    updated_by_user_type: null,
    created_at: timestamp,
    updated_at: timestamp,
    ...overrides,
  };
}

test("MasterDataService lists searchable paginated qualifications", async () => {
  const record = qualificationRecord();
  const calls = {};
  const prisma = {
    master_qualification: {
      async findMany(args) {
        calls.findMany = args;
        return [record];
      },
      async count(args) {
        calls.count = args;
        return 21;
      },
    },
  };
  const service = new MasterDataService(prisma);

  const result = await service.listQualifications({
    page: 2,
    limit: 10,
    search: "MD",
    status: "ACTIVE",
  });

  assert.deepEqual(calls.findMany, {
    where: {
      status: "ACTIVE",
      OR: [
        { name: { contains: "MD", mode: "insensitive" } },
        { uid: { contains: "MD", mode: "insensitive" } },
        { abbreviation: { contains: "MD", mode: "insensitive" } },
      ],
    },
    orderBy: [{ name: "asc" }, { uid: "asc" }],
    skip: 10,
    take: 10,
  });
  assert.deepEqual(calls.count, { where: calls.findMany.where });
  assert.equal(result.items[0].abbreviation, "MD");
  assert.deepEqual(result.meta, {
    page: 2,
    limit: 10,
    total: 21,
    totalPages: 3,
  });
});

test("MasterDataService rejects an organization scope without its account", async () => {
  let createCalled = false;
  const service = new MasterDataService({
    master_qualification: {
      async create() {
        createCalled = true;
      },
    },
  });

  await assert.rejects(
    service.createQualification(
      {
        organizationUid: "org_01",
        name: "Doctor of Medicine",
        abbreviation: "MD",
      },
      { uid: "admin_01" },
    ),
    (error) =>
      error instanceof BadRequestException &&
      error.message.includes("requires a central account"),
  );
  assert.equal(createCalled, false);
});

test("MasterDataService delete deactivates the specialty and records the actor", async () => {
  const record = {
    ...qualificationRecord(),
    name: "Family Medicine",
  };
  const calls = {};
  const prisma = {
    master_specialty: {
      async findUnique(args) {
        calls.findUnique = args;
        return { uid: "SPEC01" };
      },
      async update(args) {
        calls.update = args;
        return record;
      },
    },
  };
  const service = new MasterDataService(prisma);

  await service.deleteSpecialty("SPEC01", { uid: "admin_02" });

  assert.deepEqual(calls.findUnique, {
    where: { uid: "SPEC01" },
    select: { uid: true },
  });
  assert.deepEqual(calls.update, {
    where: { uid: "SPEC01" },
    data: {
      status: "INACTIVE",
      updated_by: "admin_02",
      updated_by_user_type: "SUPER_ADMIN",
    },
  });
});

test("MasterDataController wraps list results in the API success response", async () => {
  let receivedQuery;
  const controller = new MasterDataController({
    async listSpecialties(query) {
      receivedQuery = query;
      return {
        items: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 1 },
      };
    },
  });
  const query = { page: 1, limit: 20 };

  const result = await controller.listSpecialties(query);

  assert.equal(receivedQuery, query);
  assert.deepEqual(result, {
    success: true,
    message: "Specialties retrieved successfully",
    data: { items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 1 } },
  });
});

test("MasterDataController requires authentication and rejects non-super-admins", () => {
  assert.deepEqual(Reflect.getMetadata(GUARDS_METADATA, MasterDataController), [
    SameOriginGuard,
    AdminAuthGuard,
    SuperAdminGuard,
  ]);

  const guard = new SuperAdminGuard();
  const makeContext = (type) => ({
    switchToHttp: () => ({
      getRequest: () => ({ admin: { type } }),
    }),
  });

  assert.throws(
    () => guard.canActivate(makeContext("ADMIN")),
    ForbiddenException,
  );
  assert.equal(guard.canActivate(makeContext("SUPER_ADMIN")), true);
});

test("MasterDataService prevents duplicate qualification names and abbreviations in the same scope", async () => {
  let createCalled = false;
  const service = new MasterDataService({
    master_qualification: {
      async findFirst() {
        return {
          uid: "DEG01",
          name: "Doctor of Medicine",
          abbreviation: "MD",
        };
      },
      async create() {
        createCalled = true;
      },
    },
  });

  await assert.rejects(
    service.createQualification(
      {
        name: "doctor of medicine",
        abbreviation: "DOM",
      },
      { uid: "admin_01" },
    ),
    (error) =>
      error instanceof ConflictException &&
      error.message.includes("name already exists"),
  );

  await assert.rejects(
    service.createQualification(
      {
        name: "Medical Doctor",
        abbreviation: "md",
      },
      { uid: "admin_01" },
    ),
    (error) =>
      error instanceof ConflictException &&
      error.message.includes("abbreviation already exists"),
  );
  assert.equal(createCalled, false);
});

test("MasterDataService prevents duplicate specialty names in the same scope on update", async () => {
  const calls = {};
  const service = new MasterDataService({
    master_specialty: {
      async findUnique() {
        return {
          uid: "SPEC01",
          central_account_uid: null,
          organization_uid: null,
          center_uid: null,
          name: "Cardiology",
        };
      },
      async findFirst(args) {
        calls.findFirst = args;
        return { uid: "SPEC02" };
      },
      async update() {
        calls.updateCalled = true;
      },
    },
  });

  await assert.rejects(
    service.updateSpecialty(
      "SPEC01",
      { name: "dermatology" },
      { uid: "admin_01" },
    ),
    (error) =>
      error instanceof ConflictException &&
      error.message.includes("specialty with this name already exists"),
  );

  assert.equal(calls.findFirst.where.uid.not, "SPEC01");
  assert.equal(calls.updateCalled, undefined);
});
