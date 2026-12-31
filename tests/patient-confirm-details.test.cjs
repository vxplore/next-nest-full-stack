const test = require("node:test");
const assert = require("node:assert/strict");
const {
  PatientService,
} = require("../server/modules/patient/patient.service.ts");
const {
  PatientAuthGuard,
  PATIENT_COOKIE_NAME,
} = require("../server/modules/patient/guards/patient-auth.guard.ts");

function createMockPrisma() {
  const sampleCenter = {
    uid: "CTR01",
    name: "Hurst Clinic",
    address: "123 Main St, Hurst, TX",
    phone: "+91 9662371363",
  };
  const samplePatient = {
    id: 1,
    uid: "P1234567",
    central_account_uid: "CA01",
    organization_uid: "ORG01",
    center_uid: "CTR01",
    name: "Maria Lopez",
    email: "maria.lopez@example.com",
    phone: "(555) 318-4427",
    dob: new Date("1986-03-09T00:00:00.000Z"),
    gender: "Female",
    status: "ACTIVE",
    center: sampleCenter,
    addresses: [
      {
        id: 10,
        address_line_1: "812 Pipeline Rd, Apt 4",
        city: "Hurst",
        state: "TX",
        postal_code: "76053",
        country_code: "US",
        is_default: true,
        status: "ACTIVE",
      },
    ],
  };

  return {
    center: {
      findUnique: async ({ where }) =>
        where.uid === "CTR01" ? sampleCenter : null,
    },
    patient: {
      findFirst: async () => samplePatient,
      findMany: async () => [samplePatient],
      update: async () => samplePatient,
    },
    patient_address: {
      update: async () => samplePatient.addresses[0],
    },
  };
}

test("PatientService.getContext returns center info and patient first name", async () => {
  const service = new PatientService(createMockPrisma(), {
    sendSmsOtpFake: async () => {},
    sendEmailOtpFake: async () => {},
  });

  const ctx = await service.getContext("CTR01", "P1234567");
  assert.equal(ctx.clinicName, "Hurst Clinic");
  assert.equal(ctx.clinicSubtitle, "123 Main St, Hurst, TX");
  assert.equal(ctx.clinicPhone, "+91 9662371363");
  assert.equal(ctx.patientFirstName, "Maria");
});

test("PatientService.sendOtp generates random 5-digit OTP and sends via OtpDeliveryService", async () => {
  const sent = [];
  const otpDelivery = {
    sendSmsOtpFake: async (phone, otp) =>
      sent.push({ channel: "sms", phone, otp }),
    sendEmailOtpFake: async (email, otp) =>
      sent.push({ channel: "email", email, otp }),
  };

  const service = new PatientService(createMockPrisma(), otpDelivery);
  const res = await service.sendOtp({ identifier: "(555) 318-4427" });

  assert.equal(res.channel, "sms");
  assert.equal(res.maskedDestination, "(555) ***-4427");
  assert.equal(sent.length, 1);
  assert.match(sent[0].otp, /^\d{5}$/);
});

test("PatientService.verifyOtp rejects wrong OTP and accepts the delivered OTP", async () => {
  let deliveredOtp = "";
  const otpDelivery = {
    sendSmsOtpFake: async (_phone, otp) => {
      deliveredOtp = otp;
    },
    sendEmailOtpFake: async (_email, otp) => {
      deliveredOtp = otp;
    },
  };
  const service = new PatientService(createMockPrisma(), otpDelivery);

  await service.sendOtp({ identifier: "(555) 318-4427" });

  const wrongOtp = deliveredOtp === "00000" ? "11111" : "00000";
  await assert.rejects(
    () => service.verifyOtp({ identifier: "(555) 318-4427", otp: wrongOtp }),
    /Invalid or expired verification code/,
  );

  const result = await service.verifyOtp({
    identifier: "(555) 318-4427",
    otp: deliveredOtp,
  });

  assert.ok(result.token);
  assert.equal(result.patient.uid, "P1234567");
  assert.equal(result.patient.legalName, "Maria Lopez");
  assert.equal(result.patient.clinicName, "Hurst Clinic");
});

test("PatientAuthGuard rejects missing cookie and accepts valid patient JWT", async () => {
  let deliveredOtp = "";
  const otpDelivery = {
    sendSmsOtpFake: async (_phone, otp) => {
      deliveredOtp = otp;
    },
    sendEmailOtpFake: async (_email, otp) => {
      deliveredOtp = otp;
    },
  };
  const service = new PatientService(createMockPrisma(), otpDelivery);
  await service.sendOtp({ identifier: "(555) 318-4427" });
  const { token } = await service.verifyOtp({
    identifier: "(555) 318-4427",
    otp: deliveredOtp,
  });

  const guard = new PatientAuthGuard();

  const missingCtx = {
    switchToHttp: () => ({
      getRequest: () => ({ cookies: {}, headers: {} }),
    }),
  };
  assert.throws(() => guard.canActivate(missingCtx), /authentication required/i);

  const req = { cookies: { [PATIENT_COOKIE_NAME]: token }, headers: {} };
  const validCtx = {
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  };
  assert.equal(guard.canActivate(validCtx), true);
  assert.equal(req.patient.patientUid, "P1234567");
});
