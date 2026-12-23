/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const { NotFoundException } = require("@nestjs/common");
const {
  CenterService,
} = require("../server/modules/admin/center/center.service");

const dto = {
  centralAccountUid: "account_001",
  organizationUid: "organization_001",
  clinicName: "Coastal Renew MedSpa",
  identifier: "CRM-0059",
  timezone: "America/New_York",
  address: "4410 W Kennedy Blvd, Tampa, FL 33609",
  email: "clinic@example.com",
  phone: "+1 555 381 2204",
};

test("CenterService.create creates a pending center under its existing tenant", async () => {
  let createArgs;
  const prisma = {
    central_account: {
      async findUnique() {
        return { uid: dto.centralAccountUid };
      },
    },
    organization: {
      async findFirst(args) {
        assert.deepEqual(args.where, {
          uid: dto.organizationUid,
          central_account_uid: dto.centralAccountUid,
        });
        return { uid: dto.organizationUid };
      },
    },
    center: {
      async create(args) {
        createArgs = args;
        return { uid: args.data.uid };
      },
    },
  };

  const result = await new CenterService(prisma).create(dto, "admin_001");

  assert.match(createArgs.data.uid, /^[A-Za-z0-9_-]{8}$/);
  assert.equal(createArgs.data.central_account_uid, dto.centralAccountUid);
  assert.equal(createArgs.data.organization_uid, dto.organizationUid);
  assert.equal(createArgs.data.name, dto.clinicName);
  assert.equal(createArgs.data.code, dto.identifier);
  assert.equal(createArgs.data.email, dto.email);
  assert.equal(createArgs.data.status, "PENDING");
  assert.equal(createArgs.data.created_by, "admin_001");
  assert.equal(createArgs.data.created_by_user_type, "SUPER_ADMIN");
  assert.deepEqual(result, { uid: createArgs.data.uid });
});

test("CenterService.create rejects an organization outside the selected account", async () => {
  let centerCreateCalled = false;
  const prisma = {
    central_account: {
      async findUnique() {
        return { uid: dto.centralAccountUid };
      },
    },
    organization: {
      async findFirst() {
        return null;
      },
    },
    center: {
      async create() {
        centerCreateCalled = true;
      },
    },
  };

  await assert.rejects(
    new CenterService(prisma).create(dto, "admin_001"),
    NotFoundException,
  );
  assert.equal(centerCreateCalled, false);
});
