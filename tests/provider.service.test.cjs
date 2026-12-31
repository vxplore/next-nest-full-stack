/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  BadRequestException,
  ConflictException,
  NotFoundException,
} = require("@nestjs/common");
const {
  ProviderService,
} = require("../server/modules/admin/provider/provider.service");

const actor = { uid: "admn0001", type: "SUPER_ADMIN" };

function createMockEmailService(onInvitationEmail = () => {}) {
  return {
    async sendWelcomeEmail() {},
    async sendProviderInvitationEmail(params) {
      onInvitationEmail(params);
    },
  };
}

function createMockPrisma(
  groups = [{ uid: "pgrp0001", name: "Primary Group", status: "ACTIVE" }],
) {
  const providers = [];
  const authIdentities = [];
  const groupMemberships = [];
  const invitations = [];
  const notifications = [];
  const jobs = [];
  const attempts = [];

  const tx = {
    provider: {
      async create(args) {
        const record = {
          id: providers.length + 1,
          ...args.data,
          created_at: new Date(),
          updated_at: new Date(),
        };
        providers.push(record);
        return { ...record };
      },
    },
    provider_auth_identity: {
      async findUnique(args) {
        const key = args.where.channel_normalized_identifier;
        const found = authIdentities.find(
          (item) =>
            item.channel === key.channel &&
            item.normalized_identifier === key.normalized_identifier,
        );
        return found ? { ...found } : null;
      },
      async create(args) {
        const record = {
          id: authIdentities.length + 1,
          ...args.data,
          verified_at: null,
          password_hash: null,
          created_at: new Date(),
          updated_at: new Date(),
        };
        authIdentities.push(record);
        return { ...record };
      },
    },
    provider_group_membership: {
      async findFirst(args) {
        const found = groupMemberships.find(
          (item) =>
            item.provider_group_uid === args.where.provider_group_uid &&
            item.provider_uid === args.where.provider_uid &&
            item.status === args.where.status,
        );
        return found ? { uid: found.uid } : null;
      },
      async create(args) {
        const record = {
          id: groupMemberships.length + 1,
          ...args.data,
          effective_to: null,
          created_at: new Date(),
          updated_at: new Date(),
        };
        groupMemberships.push(record);
        return { ...record };
      },
    },
    provider_group: {
      async findUnique(args) {
        return groups.find((g) => g.uid === args.where.uid) ?? null;
      },
    },
    provider_invitation: {
      async findFirst(args) {
        const existing = invitations.find(
          (invitation) =>
            invitation.status === args.where.status &&
            invitation.data?.[args.where.data.path[0]] ===
              args.where.data.equals,
        );
        return existing ? { uid: existing.uid } : null;
      },
      async create(args) {
        const record = {
          id: invitations.length + 1,
          central_account_uid: null,
          organization_uid: null,
          center_uid: null,
          provider_uid: null,
          engagement_uid: null,
          consumed_at: null,
          revoked_at: null,
          updated_by: null,
          updated_by_user_type: null,
          ...args.data,
          created_at: new Date(),
          updated_at: new Date(),
        };
        invitations.push(record);
        const result = { ...record };
        if (args.select && !args.select.token_hash) {
          delete result.token_hash;
        }
        return result;
      },
      async update(args) {
        const existing = invitations.find((i) => i.uid === args.where.uid);
        if (!existing) throw new Error("Not found");
        if (args.data.token_hash) existing.token_hash = args.data.token_hash;
        if (args.data.token_generation?.increment) {
          existing.token_generation += args.data.token_generation.increment;
        }
        if (args.data.expires_at) existing.expires_at = args.data.expires_at;
        if (args.data.status) existing.status = args.data.status;
        if ("consumed_at" in args.data) {
          existing.consumed_at = args.data.consumed_at;
        }
        if ("revoked_at" in args.data) {
          existing.revoked_at = args.data.revoked_at;
        }
        existing.updated_by = args.data.updated_by ?? existing.updated_by;
        existing.updated_by_user_type =
          args.data.updated_by_user_type ?? existing.updated_by_user_type;
        existing.updated_at = new Date();
        const result = { ...existing };
        if (args.select && !args.select.token_hash) {
          delete result.token_hash;
        }
        return result;
      },
    },
    notification: {
      async create(args) {
        const record = {
          id: notifications.length + 1,
          ...args.data,
          created_at: new Date(),
          updated_at: new Date(),
        };
        notifications.push(record);
        return { ...record };
      },
      async findMany(args) {
        return notifications
          .filter(
            (n) =>
              n.source_type === args.where.source_type &&
              n.source_uid === args.where.source_uid,
          )
          .map((n) => ({
            ...n,
            jobs: jobs.filter((j) => j.notification_uid === n.uid),
            delivery_attempts: attempts.filter(
              (a) => a.notification_uid === n.uid,
            ),
          }));
      },
      async updateMany(args) {
        let count = 0;
        for (const n of notifications) {
          if (
            args.where.uid.in.includes(n.uid) &&
            args.where.status.in.includes(n.status)
          ) {
            n.status = args.data.status;
            count++;
          }
        }
        return { count };
      },
    },
    notification_jobs: {
      async create(args) {
        const record = {
          id: jobs.length + 1,
          ...args.data,
          last_error: null,
          completed_at: null,
          created_at: new Date(),
          updated_at: new Date(),
        };
        jobs.push(record);
        return { ...record };
      },
      async updateMany(args) {
        let count = 0;
        for (const j of jobs) {
          if (
            args.where.notification_uid.in.includes(j.notification_uid) &&
            j.status === args.where.status
          ) {
            j.status = args.data.status;
            count++;
          }
        }
        return { count };
      },
    },
    notification_delivery_attempt: {
      async create(args) {
        const record = {
          id: attempts.length + 1,
          ...args.data,
          external_id: null,
          attempted_at: new Date(),
          created_at: new Date(),
          updated_at: new Date(),
        };
        attempts.push(record);
        return { ...record };
      },
    },
  };

  const prisma = {
    $transaction: async (fn) => fn(tx),
    provider_invitation: {
      async findUnique(args) {
        const found = invitations.find((i) =>
          args.where.uid
            ? i.uid === args.where.uid
            : i.token_hash === args.where.token_hash,
        );
        if (!found) return null;
        const result = { ...found };
        if (args.select && !args.select.token_hash) {
          delete result.token_hash;
        }
        return result;
      },
      async update(args) {
        return tx.provider_invitation.update(args);
      },
    },
    _store: {
      providers,
      authIdentities,
      groupMemberships,
      invitations,
      notifications,
      jobs,
      attempts,
    },
  };

  return prisma;
}

test("ProviderService.createInvitation stores JSON data, crypto token_hash, and creates notification, job, and delivery attempt for email and whatsapp", async () => {
  const prisma = createMockPrisma();
  const sentEmails = [];
  const service = new ProviderService(
    prisma,
    createMockEmailService((params) =>
      sentEmails.push({ to: params.to, name: params.name }),
    ),
  );

  const result = await service.createInvitation(
    {
      name: "Dr. Alicia Moreno",
      email: "Alicia.Moreno@Example.com ",
      whatsapp_number: "+1 (555) 123-4567",
      intended_npi: "1234567890",
    },
    actor,
  );

  assert.match(result.uid, /^[A-Za-z0-9_-]{8}$/);
  assert.equal("token_hash" in result, false);
  assert.deepEqual(result.data, {
    name: "Dr. Alicia Moreno",
    email: "alicia.moreno@example.com",
    whatsapp_number: "+15551234567",
  });
  assert.equal(result.notifications.length, 2);

  const storedInv = prisma._store.invitations[0];
  assert.match(storedInv.token_hash, /^[a-f0-9]{64}$/);
  assert.equal(storedInv.token_generation, 1);
  assert.equal(storedInv.status, "PENDING");

  assert.equal(prisma._store.notifications.length, 2);
  assert.equal(prisma._store.jobs.length, 2);
  assert.equal(prisma._store.attempts.length, 2);
  assert.deepEqual(sentEmails, [
    { to: "alicia.moreno@example.com", name: "Dr. Alicia Moreno" },
  ]);

  const channels = prisma._store.notifications.map((n) => n.channel).sort();
  assert.deepEqual(channels, ["EMAIL", "WHATSAPP"]);
  for (const notif of prisma._store.notifications) {
    assert.equal(notif.source_type, "PROVIDER_INVITATION");
    assert.equal(notif.source_uid, result.uid);
    assert.equal(notif.source_version, 1);
  }
});

test("ProviderService.createInvitation works with only name and whatsapp_number", async () => {
  const prisma = createMockPrisma();
  const sentEmails = [];
  const service = new ProviderService(
    prisma,
    createMockEmailService((params) =>
      sentEmails.push({ to: params.to, name: params.name }),
    ),
  );

  const result = await service.createInvitation(
    {
      name: "Dr. Sam Lee",
      whatsapp_number: "+15559876543",
    },
    actor,
  );

  assert.deepEqual(result.data, {
    name: "Dr. Sam Lee",
    whatsapp_number: "+15559876543",
  });
  assert.equal(result.notifications.length, 1);
  assert.equal(result.notifications[0].channel, "WHATSAPP");
  assert.equal(prisma._store.jobs.length, 1);
  assert.equal(prisma._store.attempts.length, 1);
  assert.deepEqual(sentEmails, []);
});

test("ProviderService.createInvitation rejects a duplicate pending email invitation", async () => {
  const prisma = createMockPrisma();
  const service = new ProviderService(prisma, createMockEmailService());

  await service.createInvitation(
    { name: "Dr. Alicia Moreno", email: "Alicia.Moreno@Example.com" },
    actor,
  );

  await assert.rejects(
    () =>
      service.createInvitation(
        { name: "Dr. Alicia Moreno", email: "alicia.moreno@example.com" },
        actor,
      ),
    (error) =>
      error instanceof ConflictException &&
      error.message === "This provider has already been invited.",
  );

  assert.equal(prisma._store.invitations.length, 1);
  assert.equal(prisma._store.notifications.length, 1);
  assert.equal(prisma._store.jobs.length, 1);
});

test("ProviderService.createInvitation rejects when neither email nor whatsapp_number is provided", async () => {
  const prisma = createMockPrisma();
  const service = new ProviderService(prisma, createMockEmailService());

  await assert.rejects(
    () => service.createInvitation({ name: "Dr. No Contact" }, actor),
    BadRequestException,
  );
});

test("ProviderService.resendInvitation rotates token_hash, increments token_generation, cancels old jobs, and enqueues new records", async () => {
  const prisma = createMockPrisma();
  const service = new ProviderService(prisma, createMockEmailService());

  const created = await service.createInvitation(
    { name: "Dr. Resend", email: "resend@example.com" },
    actor,
  );
  const firstHash = prisma._store.invitations[0].token_hash;

  const resent = await service.resendInvitation(created.uid, actor);
  const secondHash = prisma._store.invitations[0].token_hash;

  assert.notEqual(firstHash, secondHash);
  assert.equal(resent.token_generation, 2);
  assert.equal(prisma._store.jobs[0].status, "CANCELLED");
  assert.equal(prisma._store.jobs[1].status, "PENDING");
  assert.equal(prisma._store.notifications[1].source_version, 2);
});

test("ProviderService.revokeInvitation revokes invitation and cancels pending jobs and queued notifications", async () => {
  const prisma = createMockPrisma();
  const service = new ProviderService(prisma, createMockEmailService());

  const created = await service.createInvitation(
    { name: "Dr. Revoke", email: "revoke@example.com" },
    actor,
  );

  const revoked = await service.revokeInvitation(created.uid, actor);
  assert.equal(revoked.status, "REVOKED");
  assert.equal(prisma._store.jobs[0].status, "CANCELLED");
  assert.equal(prisma._store.notifications[0].status, "CANCELLED");
});

test("ProviderService.getInvitation throws NotFoundException for unknown UID", async () => {
  const prisma = createMockPrisma();
  const service = new ProviderService(prisma, createMockEmailService());

  await assert.rejects(
    () => service.getInvitation("missing1"),
    NotFoundException,
  );
});

test("ProviderService.createInvitation links valid active providerGroupUid and rejects unknown group", async () => {
  const prisma = createMockPrisma();
  const service = new ProviderService(prisma, createMockEmailService());

  const created = await service.createInvitation(
    {
      name: "Dr. Group",
      email: "group@example.com",
      providerGroupUid: "pgrp0001",
    },
    actor,
  );
  assert.equal(created.provider_group_uid, "pgrp0001");
  assert.ok(created.provider_uid);
  assert.equal(prisma._store.providers.length, 1);
  assert.equal(prisma._store.authIdentities.length, 1);
  assert.equal(prisma._store.groupMemberships.length, 1);
  assert.equal(
    prisma._store.groupMemberships[0].provider_group_uid,
    "pgrp0001",
  );
  assert.equal(
    prisma._store.groupMemberships[0].provider_uid,
    created.provider_uid,
  );

  await assert.rejects(
    () =>
      service.createInvitation(
        {
          name: "Dr. Missing Group",
          email: "missinggroup@example.com",
          providerGroupUid: "unknown1",
        },
        actor,
      ),
    NotFoundException,
  );
});

test("ProviderService.createInvitation sends email with accept/reject URLs and respondToInvitation updates status", async () => {
  const prisma = createMockPrisma();
  const sent = [];
  const service = new ProviderService(
    prisma,
    createMockEmailService((params) => sent.push(params)),
  );

  const createdAccept = await service.createInvitation(
    { name: "Dr. Accept", email: "accept@example.com" },
    actor,
  );
  assert.equal(createdAccept.consumed_at, null);
  assert.equal(sent.length, 1);

  const acceptUrl = new URL(sent[0].acceptUrl);
  const rejectUrl = new URL(sent[0].rejectUrl);
  assert.equal(acceptUrl.searchParams.get("accept"), "true");
  assert.equal(rejectUrl.searchParams.get("accept"), "false");

  const token = acceptUrl.searchParams.get("token");
  assert.ok(token);

  const accepted = await service.respondToInvitation(token, true);
  assert.equal(accepted.status, "ACCEPTED");
  assert.ok(accepted.consumed_at);

  await assert.rejects(
    () => service.respondToInvitation(token, false),
    BadRequestException,
  );

  // Also test reject flow on a fresh invitation
  const createdReject = await service.createInvitation(
    { name: "Dr. Reject", email: "reject@example.com" },
    actor,
  );
  assert.equal(createdReject.consumed_at, null);
  const rejectToken = new URL(sent[1].rejectUrl).searchParams.get("token");
  const rejected = await service.respondToInvitation(rejectToken, false);
  assert.equal(rejected.status, "REVOKED");
  assert.ok(rejected.consumed_at);
  assert.ok(rejected.revoked_at);

  await assert.rejects(
    () => service.respondToInvitation("invalid-token", true),
    NotFoundException,
  );
});
