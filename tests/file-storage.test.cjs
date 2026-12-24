/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createHash } = require("node:crypto");

const {
  buildTempKey,
  buildOnboardingDocumentKey,
  buildOrganizationDocumentKey,
  buildOrganizationImageKey,
  normalizeStorageKey,
} = require("../server/modules/storage/storage-keys");
const {
  LocalStorageProvider,
} = require("../server/modules/storage/providers/local-storage.provider");
const {
  S3StorageProvider,
} = require("../server/modules/storage/providers/s3-storage.provider");
const {
  FileOutboxService,
} = require("../server/modules/file-upload/file-outbox.service");
const {
  FileUploadService,
} = require("../server/modules/file-upload/file-upload.service");

function makeStorageConfig(rootDir) {
  return {
    provider: "LOCAL",
    localStorageRoot: rootDir,
    signedUrlSecret: "test-signed-url-secret-32-chars-minimum",
    defaultSignedUrlTtlSeconds: 300,
    awsRegion: "",
    awsS3Bucket: "",
    s3MultipartThresholdBytes: 5 * 1024 * 1024,
  };
}

test("storage-keys builds consistent logical keys and rejects traversal", () => {
  assert.equal(
    buildTempKey("u123", "../evil/My License (1).pdf"),
    "temp/u123/My-License-1.pdf",
  );
  assert.equal(
    buildOnboardingDocumentKey("app1", "doc.pdf"),
    "onboarding/app1/documents/doc.pdf",
  );
  assert.equal(
    buildOrganizationDocumentKey("org1", "doc.pdf"),
    "organizations/org1/documents/doc.pdf",
  );
  assert.equal(
    buildOrganizationImageKey("org1", "logo.png"),
    "organizations/org1/images/logo.png",
  );
  assert.throws(() => normalizeStorageKey("../secret.txt"));
});

test("LocalStorageProvider supports upload, exists, copy, move, signedUrl, stream, and delete", async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "local-storage-"));
  try {
    const provider = new LocalStorageProvider(makeStorageConfig(tempRoot));
    const key = buildTempKey("up1", "license.pdf");
    const destKey = buildOnboardingDocumentKey("app1", "license.pdf");
    const copiedKey = buildOrganizationDocumentKey("org1", "license.pdf");

    const uploaded = await provider.upload({
      key,
      body: Buffer.from("hello-pdf-content"),
      mimeType: "application/pdf",
    });
    assert.equal(uploaded.provider, "LOCAL");
    assert.equal(uploaded.key, key);
    assert.equal(await provider.exists(key), true);

    await provider.move(key, destKey);
    assert.equal(await provider.exists(key), false);
    assert.equal(await provider.exists(destKey), true);

    await provider.copy(destKey, copiedKey);
    assert.equal(await provider.exists(copiedKey), true);

    const signedUrl = await provider.getSignedUrl(copiedKey, {
      downloadFilename: "license.pdf",
    });
    const token = decodeURIComponent(signedUrl.split("token=")[1]);
    const verified = provider.verifySignedToken(token);
    assert.equal(verified.key, copiedKey);
    assert.equal(verified.downloadFilename, "license.pdf");
    assert.equal(provider.verifySignedToken(token + "tamper"), null);

    const { stream } = await provider.getObjectStream(copiedKey);
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    assert.equal(Buffer.concat(chunks).toString("utf8"), "hello-pdf-content");

    await provider.delete(destKey);
    await provider.delete(copiedKey);
    assert.equal(await provider.exists(copiedKey), false);
    assert.throws(() => provider.resolveSafePath("../../etc/passwd"));
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test("S3StorageProvider is architecture-ready and requires configuration only when used", async () => {
  const s3 = new S3StorageProvider(makeStorageConfig(os.tmpdir()));
  assert.equal(s3.providerName, "S3");
  await assert.rejects(
    () =>
      s3.upload({
        key: "temp/1/a.pdf",
        body: Buffer.from("x"),
        mimeType: "application/pdf",
      }),
    /AWS_REGION and AWS_S3_BUCKET/,
  );
});

test("FileUploadService + FileOutboxService handle temp upload, idempotency, ownership, onboarding, and org transfer", async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "file-lifecycle-"));
  try {
    const localProvider = new LocalStorageProvider(makeStorageConfig(tempRoot));
    const s3Provider = new S3StorageProvider(makeStorageConfig(tempRoot));

    const fileUploads = new Map();
    const outboxJobs = [];
    let outboxAutoId = 1;

    const makeTx = () => ({
      file_upload: {
        async create({ data }) {
          const row = { id: fileUploads.size + 1, ...data };
          fileUploads.set(row.uid, row);
          return row;
        },
        async findUnique({ where }) {
          if (where.uid) return fileUploads.get(where.uid) ?? null;
          if (where.idempotency_key) {
            return (
              Array.from(fileUploads.values()).find(
                (r) => r.idempotency_key === where.idempotency_key,
              ) ?? null
            );
          }
          return null;
        },
        async findMany({ where }) {
          return Array.from(fileUploads.values()).filter((r) => {
            if (where.uid?.in && !where.uid.in.includes(r.uid)) return false;
            if (
              where.onboarding_application_uid &&
              r.onboarding_application_uid !== where.onboarding_application_uid
            ) {
              return false;
            }
            if (where.status?.in && !where.status.in.includes(r.status)) {
              return false;
            }
            if (
              where.expires_at?.lte &&
              (!r.expires_at || r.expires_at > where.expires_at.lte)
            ) {
              return false;
            }
            return true;
          });
        },
        async update({ where, data }) {
          const row = fileUploads.get(where.uid);
          if (!row) throw new Error(`Missing file_upload ${where.uid}`);
          Object.assign(row, data);
          return row;
        },
      },
      file_storage_outbox: {
        async upsert({ where, create }) {
          const existing = outboxJobs.find(
            (j) => j.idempotency_key === where.idempotency_key,
          );
          if (existing) return existing;
          const job = {
            id: outboxAutoId++,
            attempts: 0,
            max_attempts: 5,
            next_retry_at: new Date(0),
            last_error: null,
            processed_at: null,
            ...create,
          };
          outboxJobs.push(job);
          return job;
        },
        async findMany({ where }) {
          return outboxJobs
            .filter(
              (j) =>
                where.status.in.includes(j.status) &&
                j.next_retry_at <= where.next_retry_at.lte,
            )
            .map((j) => ({
              ...j,
              file_upload: fileUploads.get(j.file_upload_uid),
            }));
        },
        async updateMany({ where, data }) {
          let count = 0;
          for (const j of outboxJobs) {
            const matchId = where.id === undefined || j.id === where.id;
            const matchUid =
              where.file_upload_uid === undefined ||
              j.file_upload_uid === where.file_upload_uid;
            const matchOp =
              where.operation === undefined || j.operation === where.operation;
            const matchStatus = where.status.in.includes(j.status);
            const matchAttempts =
              where.attempts === undefined || j.attempts === where.attempts;
            if (
              matchId &&
              matchUid &&
              matchOp &&
              matchStatus &&
              matchAttempts
            ) {
              if (data.attempts?.increment) {
                j.attempts += data.attempts.increment;
              }
              if (data.status) j.status = data.status;
              if (data.processed_at) j.processed_at = data.processed_at;
              count += 1;
            }
          }
          return { count };
        },
        async update({ where, data }) {
          const job = outboxJobs.find((j) => j.id === where.id);
          Object.assign(job, data);
          return job;
        },
      },
    });

    const prisma = {
      ...makeTx(),
      async $transaction(fn) {
        return fn(makeTx());
      },
    };

    const configService = { get: () => undefined };
    const outboxService = new FileOutboxService(
      prisma,
      localProvider,
      localProvider,
      s3Provider,
    );
    const fileService = new FileUploadService(
      prisma,
      configService,
      localProvider,
      outboxService,
    );

    const temp = await fileService.uploadTemporary(
      {
        originalname: "clinic-license.pdf",
        mimetype: "application/pdf",
        size: 11,
        buffer: Buffer.from("pdf-payload"),
      },
      { actorType: "CUSTOMER" },
      "idem-1",
    );

    assert.equal(temp.status, "TEMPORARY");
    assert.ok(temp.ownershipToken);
    assert.equal(
      await localProvider.exists(`temp/${temp.uid}/${temp.storedFilename}`),
      true,
    );

    // Duplicate submission protection returns existing record
    const duplicate = await fileService.uploadTemporary(
      {
        originalname: "clinic-license.pdf",
        mimetype: "application/pdf",
        size: 11,
        buffer: Buffer.from("pdf-payload"),
      },
      { actorType: "CUSTOMER" },
      "idem-1",
    );
    assert.equal(duplicate.uid, temp.uid);

    // Ownership validation rejects wrong token
    await assert.rejects(
      () =>
        fileService.attachToOnboarding(prisma, {
          fileUploadUids: [temp.uid],
          applicationUid: "app_100",
          actor: { actorType: "CUSTOMER", ownershipToken: "wrong-token" },
        }),
      /Ownership validation failed/,
    );

    // Attach to onboarding and process outbox move
    await fileService.attachToOnboarding(prisma, {
      fileUploadUids: [temp.uid],
      applicationUid: "app_100",
      actor: { actorType: "CUSTOMER", ownershipToken: temp.ownershipToken },
    });
    await outboxService.processPendingJobs();

    const onboardingKey = `onboarding/app_100/documents/${temp.storedFilename}`;
    assert.equal(fileUploads.get(temp.uid).status, "ATTACHED");
    assert.equal(fileUploads.get(temp.uid).storage_key, onboardingKey);
    assert.equal(await localProvider.exists(onboardingKey), true);

    // Transfer to organization on provisioning/approval
    await fileService.transferOnboardingFilesToOrganization(prisma, {
      applicationUid: "app_100",
      organizationUid: "org_200",
    });
    await outboxService.processPendingJobs();

    const orgKey = `organizations/org_200/documents/${temp.storedFilename}`;
    assert.equal(fileUploads.get(temp.uid).status, "ACTIVE");
    assert.equal(fileUploads.get(temp.uid).storage_key, orgKey);
    assert.equal(await localProvider.exists(orgKey), true);
    assert.equal(await localProvider.exists(onboardingKey), false);

    // Check hash stored matches
    assert.equal(
      fileUploads.get(temp.uid).checksum,
      createHash("sha256").update("pdf-payload").digest("hex"),
    );
  } finally {
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});
