/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  OrganizationController,
} = require("../server/modules/admin/organization/organization.controller");
const {
  OrganizationService,
} = require("../server/modules/admin/organization/organization.service");

test("OrganizationService.listOptions selects only uid and name without summary queries", async () => {
  const calls = {
    findManyArgs: null,
    countArgs: null,
    groupByCalled: false,
    countCalls: 0,
  };

  const prisma = {
    organization: {
      async findMany(args) {
        calls.findManyArgs = args;
        return [
          { uid: "org_001", name: "Alpha Health" },
          { uid: "org_002", name: "Beta Clinic" },
        ];
      },
      async count(args) {
        calls.countCalls += 1;
        calls.countArgs = args;
        return 42;
      },
      async groupBy() {
        calls.groupByCalled = true;
        return [];
      },
    },
  };

  const service = new OrganizationService(prisma);
  const result = await service.listOptions({
    page: 2,
    limit: 20,
    search: "  Alpha ",
  });

  assert.equal(calls.groupByCalled, false);
  assert.equal(calls.countCalls, 1);
  assert.deepEqual(calls.findManyArgs, {
    where: {
      OR: [
        { name: { contains: "Alpha", mode: "insensitive" } },
        { uid: { contains: "Alpha", mode: "insensitive" } },
      ],
    },
    select: { uid: true, name: true },
    orderBy: [{ name: "asc" }, { uid: "asc" }],
    skip: 20,
    take: 20,
  });
  assert.deepEqual(calls.countArgs, {
    where: {
      OR: [
        { name: { contains: "Alpha", mode: "insensitive" } },
        { uid: { contains: "Alpha", mode: "insensitive" } },
      ],
    },
  });
  assert.deepEqual(result, {
    items: [
      { uid: "org_001", name: "Alpha Health" },
      { uid: "org_002", name: "Beta Clinic" },
    ],
    meta: {
      page: 2,
      limit: 20,
      total: 42,
      totalPages: 3,
    },
  });
});

test("OrganizationController.listOptions returns apiSuccess payload", async () => {
  const expected = {
    items: [{ uid: "org_001", name: "Alpha Health" }],
    meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
  };
  let receivedQuery = null;

  const controller = new OrganizationController({
    async listOptions(query) {
      receivedQuery = query;
      return expected;
    },
  });

  const query = { page: 1, limit: 20, search: "Alpha" };
  const response = await controller.listOptions(query);

  assert.deepEqual(receivedQuery, query);
  assert.deepEqual(response, {
    success: true,
    data: expected,
  });
});
