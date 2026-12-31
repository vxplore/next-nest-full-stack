const test = require("node:test");
const assert = require("node:assert/strict");
const {
  ClinicPatientService,
} = require("../server/modules/clinic/patient/patient.service.ts");

test("ClinicPatientService.sendMagicLink creates notification, job, delivery attempt, and logs link", async () => {
  const created = {
    notification: null,
    job: null,
    attempt: null,
  };
  const logged = [];

  const mockPrisma = {
    patient: {
      findFirst: async () => ({
        uid: "P1234567",
        name: "Annaya Roy",
        phone: "+91 9639632587",
        email: "annayaroy@email.com",
      }),
    },
    $transaction: async (fn) => {
      const tx = {
        notification: {
          create: async ({ data }) => {
            created.notification = { uid: "NTF12345", ...data };
            return created.notification;
          },
        },
        notification_jobs: {
          create: async ({ data }) => {
            created.job = data;
            return data;
          },
        },
        notification_delivery_attempt: {
          create: async ({ data }) => {
            created.attempt = data;
            return data;
          },
        },
      };
      return fn(tx);
    },
  };

  const mockOtpDelivery = {
    sendInvitationLinkFake: async (channel, destination, link) => {
      logged.push({ channel, destination, link });
    },
  };

  const service = new ClinicPatientService(mockPrisma, mockOtpDelivery);
  const clinicUser = {
    uid: "USR01",
    centralAccountUid: "CA01",
    organizationUid: "ORG01",
    centerUid: "CTR01",
    role: "ORG_ADMIN",
  };

  const result = await service.sendMagicLink(
    {
      patientId: "P1234567",
      channel: "sms",
      destination: "intake_forms",
      expiresIn: "24h",
    },
    clinicUser,
  );

  assert.equal(result.id, "NTF12345");
  assert.equal(result.sentTo, "+91 9639632587");
  assert.ok(result.link.includes("centerUid=CTR01"));
  assert.ok(result.link.includes("patientUid=P1234567"));

  assert.equal(created.notification.source_type, "INTAKE_INVITATION");
  assert.equal(created.notification.source_uid, "P1234567");
  assert.equal(created.notification.channel, "SMS");
  assert.equal(created.notification.status, "DELIVERED");

  assert.equal(created.job.notification_uid, "NTF12345");
  assert.equal(created.job.status, "COMPLETED");
  assert.equal(created.job.attempts, 1);

  assert.equal(created.attempt.notification_uid, "NTF12345");
  assert.equal(created.attempt.attempt_no, 1);
  assert.equal(created.attempt.provider, "FAKE_CONSOLE");
  assert.equal(created.attempt.status, "DELIVERED");

  assert.equal(logged.length, 1);
  assert.equal(logged[0].channel, "sms");
  assert.equal(logged[0].destination, "+91 9639632587");
});
