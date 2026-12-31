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

test("PatientService health form draft save, restore, and submit flow", async () => {
  const submissionState = {
    id: 50,
    uid: "FS001",
    central_account_uid: "CA01",
    organization_uid: "ORG01",
    center_uid: "CTR01",
    patient_uid: "P1234567",
    form_uid: "FRM01",
    form_version_uid: "FRMV01",
    locale: "en",
    status: "DRAFT",
    completion_percent: 0,
    answers: {},
    submitted_at: null,
    form: {
      translations: [{ locale: "en", title: "GLP-1 Intake" }],
    },
    form_version: {
      estimated_minutes: 4,
      schema_snapshot: {
        items: [
          {
            id: "q1",
            type: "yes_no",
            label: { en: "Are you pregnant?", es: "" },
            helpText: { en: "", es: "" },
            required: true,
            screeningAction: "none",
          },
        ],
      },
    },
  };

  const mockPrisma = {
    patient: {
      findFirst: async () => ({ uid: "P1234567", language: "en" }),
    },
    form_submission: {
      findFirst: async () => submissionState,
      update: async ({ data }) => {
        Object.assign(submissionState, data);
        return submissionState;
      },
    },
  };

  const service = new PatientService(mockPrisma, {
    sendSmsOtpFake: async () => {},
    sendEmailOtpFake: async () => {},
  });

  // Save draft
  const draft = await service.saveHealthFormDraft("P1234567", "CTR01", {
    submissionUid: "FS001",
    answers: { q1: "No" },
    completionPercent: 100,
  });
  assert.equal(draft.status, "IN_PROGRESS");

  // Restore draft
  const restored = await service.getHealthForm("P1234567", "CTR01");
  assert.equal(restored.hasDraft, true);
  assert.deepEqual(restored.answers, { q1: "No" });
  assert.equal(restored.title, "GLP-1 Intake");

  // Submit final
  const submitted = await service.submitHealthForm("P1234567", "CTR01", {
    submissionUid: "FS001",
    answers: { q1: "No" },
    completionPercent: 100,
  });
  assert.equal(submitted.status, "SUBMITTED");
  assert.ok(submitted.submittedAt);
});

test("PatientService.getHealthForm normalizes schema_snapshot.questions into BuilderItem[]", async () => {
  const submissionState = {
    id: 99,
    uid: "FS_SNAP",
    central_account_uid: "CA01",
    organization_uid: "ORG01",
    center_uid: "PiTsg9G1",
    patient_uid: "RsAlAbak",
    form_uid: "av7NhmIW",
    form_version_uid: "Y_ayB3Md",
    locale: "en",
    status: "DRAFT",
    completion_percent: 0,
    answers: {},
    submitted_at: null,
    form: {
      translations: [{ locale: "en", title: "GLP-1 Safety Check" }],
    },
    form_version: {
      estimated_minutes: 4,
      schema_snapshot: {
        questions: [
          {
            uid: "7OpmEwDP",
            type: "SECTION",
            options: [],
            required: false,
            settings: { presentation: "heading" },
            sort_order: 0,
            translations: [
              { locale: "en", label: "Safety check", help_text: "Answer Yes or No." },
              { locale: "es", label: "Control", help_text: null },
            ],
            screening_rules: [],
          },
          {
            uid: "3POoYbaO",
            type: "YES_NO",
            options: [],
            required: true,
            settings: {},
            sort_order: 1,
            translations: [
              { locale: "en", label: "History of MEN2?", help_text: null },
            ],
            screening_rules: [
              { is_active: true, action: "VISIT_REQUIRED", condition_expr: "no" },
            ],
          },
        ],
      },
    },
  };

  const mockPrisma = {
    patient: { findFirst: async () => ({ uid: "RsAlAbak", language: "en" }) },
    form_submission: { findFirst: async () => submissionState },
  };

  const service = new PatientService(mockPrisma, {
    sendSmsOtpFake: async () => {},
    sendEmailOtpFake: async () => {},
  });

  const form = await service.getHealthForm("RsAlAbak", "PiTsg9G1");
  assert.equal(form.items.length, 2);
  assert.equal(form.items[0].id, "7OpmEwDP");
  assert.equal(form.items[0].type, "section");
  assert.equal(form.items[0].label.en, "Safety check");
  assert.equal(form.items[1].id, "3POoYbaO");
  assert.equal(form.items[1].type, "yes_no");
  assert.equal(form.items[1].required, true);
  assert.equal(form.items[1].screeningAction, "visit_required");
});
