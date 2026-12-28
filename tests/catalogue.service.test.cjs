/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  ProgramService,
} = require("../server/modules/admin/catalogue/program.service");

test("ProgramService creates categories with an eight-character UID", async () => {
  const createCalls = [];
  const service = new ProgramService({
    program_category: {
      async findFirst() {
        return null;
      },
      async create(args) {
        createCalls.push(args);
        if (createCalls.length === 1) {
          throw {
            code: "P2002",
            meta: { target: "program_category_uid_key" },
          };
        }
        return { ...args.data, created_at: new Date(), updated_at: new Date() };
      },
    },
  });

  const result = await service.createCategory(
    { code: "WEIGHT_LOSS", name: "Weight Loss", status: "ACTIVE" },
    { uid: "admin_01" },
  );

  assert.equal(createCalls.length, 2);
  assert.match(createCalls[1].data.uid, /^[A-Za-z0-9_-]{8}$/);
  assert.match(result.uid, /^[A-Za-z0-9_-]{8}$/);
});
