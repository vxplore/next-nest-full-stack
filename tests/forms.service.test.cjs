/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test loads ts-node. */
require("reflect-metadata");
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  FormsService,
} = require("../server/modules/clinic/forms/forms.service");

test("FormsService.builder repairs a stale conditional reference when its answer has one earlier source", async () => {
  const questions = [
    {
      uid: "sex_question",
      type: "SINGLE_CHOICE",
      sort_order: 0,
      required: true,
      settings: null,
      translations: [
        { locale: "en", label: "Sex", help_text: null },
        { locale: "es", label: "Sexo", help_text: null },
      ],
      options: [
        {
          value: "male",
          translations: [
            { locale: "en", label: "Male" },
            { locale: "es", label: "Masculino" },
          ],
        },
        {
          value: "female",
          translations: [
            { locale: "en", label: "Female" },
            { locale: "es", label: "Femenino" },
          ],
        },
      ],
      screening_rules: [],
    },
    {
      uid: "pregnancy_question",
      type: "YES_NO",
      sort_order: 1,
      required: true,
      settings: null,
      translations: [
        { locale: "en", label: "Are you pregnant?", help_text: null },
        { locale: "es", label: "¿Está embarazada?", help_text: null },
      ],
      options: [],
      screening_rules: [],
    },
    {
      uid: "gestational_age_question",
      type: "NUMBER_WITH_UNIT",
      sort_order: 2,
      required: true,
      settings: {
        displayCondition: {
          questionId: "old-editor-question-id",
          operator: "equals",
          value: "Yes",
        },
      },
      translations: [
        { locale: "en", label: "Gestational age", help_text: null },
        { locale: "es", label: "Edad gestacional", help_text: null },
      ],
      options: [],
      screening_rules: [],
    },
  ];
  const prisma = {
    form: {
      async findFirst() {
        return {
          uid: "form_001",
          owner_type: "ORGANIZATION",
          translations: [{ locale: "en", title: "Intake" }],
          versions: [
            {
              uid: "version_001",
              version_no: 1,
              status: "DRAFT",
              estimated_minutes: 4,
              questions,
            },
          ],
        };
      },
    },
  };

  const document = await new FormsService(prisma).builder("form_001", {
    uid: "user_001",
    centralAccountUid: "account_001",
    organizationUid: "organization_001",
  });

  assert.equal(
    document.items[2].displayCondition.questionId,
    "pregnancy_question",
  );
  assert.deepEqual(document.items[2].settings, {});
});

test("FormsService.saveDraft persists conditional references using saved question IDs", async () => {
  const savedQuestions = [];
  const form = {
    uid: "form_001",
    owner_type: "ORGANIZATION",
    translations: [{ locale: "en", title: "Intake" }],
    versions: [
      {
        uid: "version_001",
        version_no: 1,
        status: "DRAFT",
        estimated_minutes: 4,
        questions: savedQuestions,
      },
    ],
  };
  const prisma = {
    form: {
      async findFirst() {
        return form;
      },
      async update() {},
    },
    form_question: {},
    form_version: {},
    async $transaction(callback) {
      return callback({
        form_question: {
          async findMany() {
            return [];
          },
          async create({ data }) {
            const question = {
              uid: data.uid,
              type: data.type,
              sort_order: data.sort_order,
              required: data.required,
              settings: data.settings,
              translations: data.translations.create,
              options: [],
              screening_rules: [],
            };
            savedQuestions.push(question);
            return question;
          },
        },
        form_question_option: {
          async create() {},
        },
        form_version: {
          async update() {},
        },
        form: {
          async update() {},
        },
      });
    },
  };
  const document = {
    title: "Intake",
    estimatedMinutes: 4,
    items: [
      {
        id: "editor-source-id",
        type: "single_choice",
        label: { en: "Sex", es: "" },
        options: [{ en: "Female", es: "Femenino" }],
      },
      {
        id: "editor-dependent-id",
        type: "number_with_unit",
        label: { en: "Are you pregnant?", es: "" },
        settings: {
          unit: "week(s)",
          displayCondition: "[object Object]",
        },
        displayCondition: {
          questionId: "editor-source-id",
          operator: "equals",
          value: "Female",
        },
      },
    ],
  };

  const service = new FormsService(prisma);
  const saved = await service.saveDraft("form_001", document, {
    uid: "user_001",
    centralAccountUid: "account_001",
    organizationUid: "organization_001",
  });

  assert.equal(
    savedQuestions[1].settings.displayCondition.questionId,
    savedQuestions[0].uid,
  );
  assert.equal(savedQuestions[1].settings.displayCondition.value, "Female");
  assert.equal(savedQuestions[1].settings.unit, "week(s)");
  assert.equal(saved.items[1].displayCondition.questionId, saved.items[0].id);
  assert.equal(saved.items[1].displayCondition.value, "Female");
  assert.deepEqual(saved.items[1].settings, { unit: "week(s)" });

  savedQuestions.length = 0;
  const cleared = await service.saveDraft(
    "form_001",
    {
      ...document,
      items: [
        document.items[0],
        {
          ...document.items[1],
          displayCondition: undefined,
        },
      ],
    },
    {
      uid: "user_001",
      centralAccountUid: "account_001",
      organizationUid: "organization_001",
    },
  );

  assert.deepEqual(savedQuestions[1].settings, { unit: "week(s)" });
  assert.equal(cleared.items[1].displayCondition, undefined);
});
