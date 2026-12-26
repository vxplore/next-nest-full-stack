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
    translations: [{ locale: "en", title: "Intake" }],
    versions: [version],
  };
}

function prismaFixture(form) {
  return {
    form: {
      async findFirst() {
        return form;
      },
      async update() {},
    },
    form_version: {},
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
        },
        form: {
          async update({ data }) {
            if (data.latest_published_version_uid) {
              form.latest_published_version_uid =
                data.latest_published_version_uid;
            }
          },
        },
      });
    },
  };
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
