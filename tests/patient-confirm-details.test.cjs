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
    center: {
      uid: "CTR01",
      name: "Wellness Spot",
      address: "Weight Loss Clinic · Hurst, TX",
      phone: "(555) 640-2210",
    },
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

test("PatientService.sendOtp sends SMS OTP via OtpDeliveryService", async () => {
  const sent = [];
  const otpDelivery = {
    sendSmsOtpFake: async (phone, otp) => sent.push({ channel: "sms", phone, otp }),
    sendEmailOtpFake: async (email, otp) => sent.push({ channel: "email", email, otp }),
  };

  const service = new PatientService(createMockPrisma(), otpDelivery);
  const res = await service.sendOtp({ identifier: "(555) 318-4427" });

  assert.equal(res.channel, "sms");
  assert.equal(res.maskedDestination, "(555) ***-4427");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].otp, "24816");
});

test("PatientService.verifyOtp returns JWT token and patient details", async () => {
  const otpDelivery = {
    sendSmsOtpFake: async () => {},
    sendEmailOtpFake: async () => {},
  };
  const service = new PatientService(createMockPrisma(), otpDelivery);

  const result = await service.verifyOtp({
    identifier: "(555) 318-4427",
    otp: "24816",
  });

  assert.ok(result.token);
  assert.equal(result.patient.uid, "P1234567");
  assert.equal(result.patient.legalName, "Maria Lopez");
  assert.equal(result.patient.clinicName, "Wellness Spot");
});

test("PatientAuthGuard rejects missing cookie and accepts valid patient JWT", async () => {
  const otpDelivery = {
    sendSmsOtpFake: async () => {},
    sendEmailOtpFake: async () => {},
  };
  const service = new PatientService(createMockPrisma(), otpDelivery);
  const { token } = await service.verifyOtp({
    identifier: "(555) 318-4427",
    otp: "24816",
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
