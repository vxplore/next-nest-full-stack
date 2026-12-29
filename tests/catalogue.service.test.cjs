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

test("ProgramService creates programs and versions with eight-character UIDs", async () => {
  const createCalls = [];
  const service = new ProgramService({
    program_category: {
      async findFirst() {
        return { uid: "category1" };
      },
    },
    async $transaction(callback) {
      const transaction = {
        program: {
          async create(args) {
            createCalls.push(args);
            if (createCalls.length === 1) {
              throw {
                code: "P2002",
                meta: { target: "program_uid_key" },
              };
            }
            return {
              uid: args.data.uid,
              name: args.data.name,
              status: args.data.status,
              program_category: { uid: "category1", name: "Weight Loss" },
              versions: [
                {
                  uid: args.data.versions.create.uid,
                  version_no: 1,
                  status: args.data.versions.create.status,
                },
              ],
            };
          },
        },
      };
      return callback(transaction);
    },
  });

  const result = await service.createProgram(
    {
      name: "GLP-1 Weight Loss",
      programCategoryUid: "category1",
      status: "ACTIVE",
    },
    { uid: "admin_01" },
  );

  assert.equal(createCalls.length, 2);
  assert.match(createCalls[1].data.uid, /^[A-Za-z0-9_-]{8}$/);
  assert.match(createCalls[1].data.versions.create.uid, /^[A-Za-z0-9_-]{8}$/);
  assert.match(result.uid, /^[A-Za-z0-9_-]{8}$/);
  assert.match(result.version.uid, /^[A-Za-z0-9_-]{8}$/);
});
