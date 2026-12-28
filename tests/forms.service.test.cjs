/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  FormsService,
} = require("../server/modules/clinic/forms/forms.service");

const user = {
  uid: "user_001",
  centralAccountUid: "account_001",
  organizationUid: "organization_001",
  centerUid: "center_001",
};

function translation(uid, locale, label, helpText = null) {
  return { uid, locale, label, help_text: helpText };
}

function schemaQuestion({
  uid,
  type,
  label,
  required = true,
  settings = null,
  options = [],
  screeningRules = [],
}) {
  return {
    uid,
    type,
    sort_order: 0,
    required,
    settings,
    translations: [
      translation(`${uid}_en`, "en", label),
      translation(`${uid}_es`, "es", label),
    ],
    options,
    screening_rules: screeningRules,
  };
}

function formFixture(questions = [], status = "DRAFT") {
  const version = {
    uid: "version_001",
    version_no: 1,
    status,
    estimated_minutes: 4,
    created_at: new Date("2026-01-01T00:00:00.000Z"),
    updated_at: new Date("2026-01-01T00:00:00.000Z"),
    published_at:
      status === "PUBLISHED" ? new Date("2026-01-02T00:00:00.000Z") : null,
    schema_snapshot: {
      schemaVersion: 1,
      uid: "version_001",
      version: 1,
      questions,
    },
  };
  return {
    uid: "form_001",
    owner_type: "ORGANIZATION",
    latest_published_version_uid: status === "PUBLISHED" ? "version_001" : null,
    translations: [{ locale: "en", title: "Intake" }],
    versions: [version],
  };
}

function prismaFixture(form) {
  const applyFormData = (data) => {
    const { translations, ...scalars } = data;
    Object.assign(form, scalars);
    if (translations?.updateMany) {
      for (const update of translations.updateMany) {
        const translation = form.translations.find(
          (item) => item.locale === update.where.locale,
        );
        if (translation) Object.assign(translation, update.data);
      }
    }
  };
  const prisma = {
    form: {
      async findFirst() {
        return form;
      },
      async update({ data }) {
        applyFormData(data);
      },
    },
    form_version: {},
    organization_user: {
      async findMany({ where }) {
        return where.uid.in.map((uid) => ({
          uid,
          name: "Clinic editor",
          email: "editor@example.test",
        }));
      },
    },
    form_submission: {
      async count() {
        return prisma.submissionCount ?? 0;
      },
    },
    submissionCount: 0,
    async $transaction(callback) {
      return callback({
        form_version: {
          async update({ data }) {
            Object.assign(form.versions[0], data);
          },
          async create({ data }) {
            form.versions.push(data);
            return data;
          },
          async updateMany({ where, data }) {
            for (const version of form.versions) {
              if (
                version.form_uid === where.form_uid &&
                version.status === where.status
              ) {
                Object.assign(version, data);
              }
            }
          },
          async delete({ where }) {
            const index = form.versions.findIndex(
              (version) => version.uid === where.uid,
            );
            if (index >= 0) form.versions.splice(index, 1);
          },
        },
        form: {
          async update({ data }) {
            applyFormData(data);
          },
        },
      });
    },
  };
  return prisma;
}

test("FormsService.builder repairs a stale conditional reference using its unique earlier answer source", async () => {
  const form = formFixture([
    schemaQuestion({
      uid: "sex_question",
      type: "SINGLE_CHOICE",
      label: "Sex",
      options: [
        {
          uid: "female_option",
          value: "option_1",
          sort_order: 0,
          translations: [
            { uid: "female_en", locale: "en", label: "Female" },
            { uid: "female_es", locale: "es", label: "Femenino" },
          ],
        },
      ],
    }),
    schemaQuestion({
      uid: "pregnancy_question",
      type: "YES_NO",
      label: "Are you pregnant?",
    }),
    schemaQuestion({
      uid: "gestational_age_question",
      type: "NUMBER_WITH_UNIT",
      label: "Gestational age",
      settings: {
        unit: "week(s)",
        displayCondition: {
          questionId: "old-editor-question-id",
          operator: "equals",
          value: "Yes",
        },
      },
    }),
  ]);

  const document = await new FormsService(prismaFixture(form)).builder(
    "form_001",
    user,
  );

  assert.equal(
    document.items[2].displayCondition.questionId,
    "pregnancy_question",
  );
  assert.equal(document.items[2].displayCondition.value, "Yes");
  assert.deepEqual(document.items[2].settings, { unit: "week(s)" });
});

test("FormsService.builder scopes organization-owned forms to the active center and legacy centerless forms", async () => {
  const form = formFixture();
  const prisma = prismaFixture(form);
  let where;
  prisma.form.findFirst = async (args) => {
    where = args.where;
    return form;
  };

  await new FormsService(prisma).builder(form.uid, user);

  assert.deepEqual(where.OR[1], {
    owner_type: "ORGANIZATION",
    central_account_uid: user.centralAccountUid,
    organization_uid: user.organizationUid,
    OR: [{ center_uid: user.centerUid }, { center_uid: null }],
  });
});

test("FormsService.create assigns new forms to the active center", async () => {
  const form = formFixture();
  const prisma = prismaFixture(form);
  let createData;
  prisma.$transaction = async (callback) =>
    callback({
      form: {
        async create({ data }) {
          createData = data;
          return form;
        },
      },
    });

  await new FormsService(prisma).create({ title: "Center intake" }, user);

  assert.equal(createData.center_uid, user.centerUid);
});

test("FormsService.saveDraft persists the full editor schema and conditional answer values as version JSON", async () => {
  const form = formFixture();
  const prisma = prismaFixture(form);
  const service = new FormsService(prisma);
  const document = {
    title: "Intake",
    estimatedMinutes: 4,
    items: [
      {
        id: "editor-sex-id",
        type: "single_choice",
        label: { en: "Sex", es: "Sexo" },
        helpText: { en: "Choose one", es: "Elige uno" },
        required: true,
        options: [{ en: "Female", es: "Femenino" }],
        screeningAction: "none",
      },
      {
        id: "editor-pregnancy-id",
        type: "yes_no",
        label: { en: "Are you pregnant?", es: "¿Está embarazada?" },
        helpText: { en: "", es: "" },
        required: true,
        screeningCondition: "Yes",
        screeningAction: "auto_decline",
        displayCondition: {
          questionId: "editor-sex-id",
          operator: "equals",
          value: "Female",
        },
      },
    ],
  };

  const saved = await service.saveDraft("form_001", document, user);
  const schema = form.versions[0].schema_snapshot;

  assert.equal(schema.schemaVersion, 1);
  assert.equal(schema.questions.length, 2);
  assert.equal(
    schema.questions[1].settings.displayCondition.questionId,
    schema.questions[0].uid,
  );
  assert.equal(schema.questions[1].settings.displayCondition.value, "Female");
  assert.equal(
    schema.questions[0].options[0].translations[1].label,
    "Femenino",
  );
  assert.equal(schema.questions[1].screening_rules[0].condition_expr, "Yes");
  assert.equal(schema.questions[1].screening_rules[0].action, "AUTO_DECLINE");
  assert.equal(saved.items[1].displayCondition.questionId, saved.items[0].id);
  assert.equal(saved.items[1].displayCondition.value, "Female");
  assert.equal(saved.items[1].screeningAction, "auto_decline");
});

test("FormsService.saveDraft removes a cleared condition instead of restoring its stale settings copy", async () => {
  const form = formFixture();
  const service = new FormsService(prismaFixture(form));
  const document = {
    title: "Intake",
    items: [
      {
        id: "source",
        type: "yes_no",
        label: { en: "Are you pregnant?", es: "" },
      },
      {
        id: "dependent",
        type: "number_with_unit",
        label: { en: "Gestational age", es: "" },
        settings: {
          unit: "week(s)",
          displayCondition: "[object Object]",
        },
      },
    ],
  };

  const saved = await service.saveDraft("form_001", document, user);

  assert.deepEqual(form.versions[0].schema_snapshot.questions[1].settings, {
    unit: "week(s)",
  });
  assert.equal(saved.items[1].displayCondition, undefined);
});

test("FormsService.saveDraft round-trips note blocks and personalized field settings in the JSON schema", async () => {
  const form = formFixture();
  const service = new FormsService(prismaFixture(form));
  const document = {
    title: "Intake",
    items: [
      {
        id: "section",
        type: "section",
        label: { en: "Health history", es: "" },
        settings: { subformName_en: "Medical history" },
      },
      {
        id: "note",
        type: "note",
        label: { en: "Before you begin", es: "" },
        settings: {
          content: "Please answer honestly.",
          presentation: "info",
          width: "full",
        },
      },
      {
        id: "weight",
        type: "number_with_unit",
        label: { en: "Goal weight", es: "" },
        settings: {
          presentation: "slider",
          width: "half",
          min: "100",
          max: "300",
          step: "1",
          unit: "lb",
          placeholder: "Enter goal weight",
        },
      },
    ],
  };

  const saved = await service.saveDraft("form_001", document, user);
  const schema = form.versions[0].schema_snapshot;

  assert.equal(schema.questions[1].type, "NOTE");
  assert.equal(schema.questions[1].settings.content, "Please answer honestly.");
  assert.equal(schema.questions[1].settings.presentation, "info");
  assert.equal(schema.questions[2].settings.presentation, "slider");
  assert.equal(schema.questions[2].settings.width, "half");
  assert.equal(schema.questions[2].settings.step, "1");
  assert.equal(saved.items[0].settings.subformName_en, "Medical history");
  assert.equal(saved.items[1].type, "note");
  assert.equal(saved.items[2].settings.placeholder, "Enter goal weight");
});

test("FormsService.publish publishes the version JSON schema without changing its questions", async () => {
  const question = schemaQuestion({
    uid: "question_001",
    type: "SHORT_TEXT",
    label: "Patient name",
  });
  const form = formFixture([question]);
  const prisma = prismaFixture(form);
  prisma.form.update = async ({ data }) => {
    form.latest_published_version_uid = data.latest_published_version_uid;
  };

  const published = await new FormsService(prisma).publish("form_001", user);

  assert.equal(form.versions[0].status, "PUBLISHED");
  assert.equal(form.latest_published_version_uid, "version_001");
  assert.deepEqual(form.versions[0].schema_snapshot.questions, [question]);
  assert.equal(published.items[0].label.en, "Patient name");
});

test("FormsService.versionHistory returns version metadata and excludes sections and notes from question counts", async () => {
  const form = formFixture([
    schemaQuestion({
      uid: "section_001",
      type: "SECTION",
      label: "About you",
      required: false,
    }),
    schemaQuestion({
      uid: "note_001",
      type: "NOTE",
      label: "Please read this",
      required: false,
    }),
    schemaQuestion({
      uid: "question_001",
      type: "SHORT_TEXT",
      label: "Patient name",
    }),
  ]);
  form.versions[0].updated_by = user.uid;

  const [version] = await new FormsService(prismaFixture(form)).versionHistory(
    form.uid,
    user,
  );

  assert.equal(version.versionNumber, 1);
  assert.equal(version.editedBy, "Clinic editor");
  assert.equal(version.questionCount, 1);
  assert.equal(version.canDelete, false);
});

test("FormsService.restoreVersion archives the current draft and copies the selected snapshot into a new draft", async () => {
  const form = formFixture([
    schemaQuestion({
      uid: "historical_question",
      type: "SHORT_TEXT",
      label: "Historical question",
    }),
  ]);
  const existingDraft = form.versions[0];
  existingDraft.form_uid = form.uid;
  const published = {
    ...existingDraft,
    uid: "version_002",
    version_no: 2,
    status: "PUBLISHED",
    published_at: new Date("2026-02-01T00:00:00.000Z"),
    schema_snapshot: {
      ...existingDraft.schema_snapshot,
      uid: "version_002",
      version: 2,
    },
  };
  form.versions.push(published);
  form.latest_published_version_uid = published.uid;

  const restored = await new FormsService(prismaFixture(form)).restoreVersion(
    form.uid,
    published.uid,
    user,
  );

  assert.equal(existingDraft.status, "ARCHIVED");
  assert.equal(published.status, "PUBLISHED");
  assert.equal(form.versions.length, 3);
  assert.equal(restored.versionNumber, 3);
  assert.equal(restored.items[0].label.en, "Historical question");
  assert.notEqual(restored.id, published.uid);
  assert.equal(form.latest_published_version_uid, published.uid);
});

test("FormsService.deleteVersion updates the published pointer and refuses versions with submissions", async () => {
  const form = formFixture([], "PUBLISHED");
  const secondVersion = {
    ...form.versions[0],
    uid: "version_002",
    version_no: 2,
    status: "PUBLISHED",
  };
  form.versions.push(secondVersion);
  form.latest_published_version_uid = secondVersion.uid;
  const prisma = prismaFixture(form);
  const service = new FormsService(prisma);

  prisma.submissionCount = 1;
  await assert.rejects(
    service.deleteVersion(form.uid, secondVersion.uid, user),
    /patient submissions/,
  );
  assert.equal(form.versions.length, 2);

  prisma.submissionCount = 0;
  secondVersion.program_version_uid = "program_version_001";
  await assert.rejects(
    service.deleteVersion(form.uid, secondVersion.uid, user),
    /used by a program/,
  );
  assert.equal(form.versions.length, 2);

  secondVersion.program_version_uid = null;
  await service.deleteVersion(form.uid, secondVersion.uid, user);
  assert.equal(form.versions.length, 1);
  assert.equal(form.latest_published_version_uid, "version_001");
});
