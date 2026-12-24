-- Create form-specific enums (existing shared enums are untouched).

CREATE TYPE "FormCategory" AS ENUM ('PATIENT_INTAKE', 'CLINICAL_INTAKE', 'CONSENT');

CREATE TYPE "FormOwnerType" AS ENUM ('PLATFORM', 'ORGANIZATION');

CREATE TYPE "FormVersionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

CREATE TYPE "FormQuestionType" AS ENUM ('SECTION', 'SHORT_TEXT', 'NUMBER_WITH_UNIT', 'YES_NO', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'DATE', 'HEIGHT_WEIGHT', 'MEDICATION_LIST', 'FILE_UPLOAD', 'SIGNATURE');

CREATE TYPE "ScreeningAction" AS ENUM ('NONE', 'FLAG_FOR_PROVIDER', 'VISIT_REQUIRED', 'AUTO_DECLINE');

CREATE TYPE "FormSubmissionStatus" AS ENUM ('DRAFT', 'SENT', 'IN_PROGRESS', 'SUBMITTED', 'UNDER_REVIEW', 'EXPIRED');

-- Create form tables only.

CREATE TABLE "form" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "owner_type" "FormOwnerType" NOT NULL,
    "category" "FormCategory" NOT NULL DEFAULT 'PATIENT_INTAKE',
    "slug" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "latest_published_version_uid" TEXT,
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_translation" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "form_uid" TEXT NOT NULL,
    "locale" VARCHAR(8) NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_translation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_version" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "form_uid" TEXT NOT NULL,
    "program_version_uid" TEXT,
    "version_no" INTEGER NOT NULL,
    "status" "FormVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "estimated_minutes" INTEGER NOT NULL DEFAULT 4,
    "published_at" TIMESTAMP(3),
    "published_by" TEXT,
    "published_by_type" "CreatedByUserType",
    "schema_snapshot" JSONB,
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_version_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_question" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "form_version_uid" TEXT NOT NULL,
    "type" "FormQuestionType" NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "settings" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_question_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_question_translation" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "form_question_uid" TEXT NOT NULL,
    "locale" VARCHAR(8) NOT NULL,
    "label" TEXT NOT NULL,
    "help_text" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_question_translation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_question_option" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "form_question_uid" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL,

    CONSTRAINT "form_question_option_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_question_option_translation" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "option_uid" TEXT NOT NULL,
    "locale" VARCHAR(8) NOT NULL,
    "label" TEXT NOT NULL,

    CONSTRAINT "form_question_option_translation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_screening_rule" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "form_question_uid" TEXT NOT NULL,
    "condition_expr" TEXT NOT NULL,
    "action" "ScreeningAction" NOT NULL DEFAULT 'NONE',
    "priority" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "audit_note" TEXT,
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_screening_rule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_submission" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "patient_uid" TEXT NOT NULL,
    "form_uid" TEXT NOT NULL,
    "form_version_uid" TEXT NOT NULL,
    "assigned_provider_uid" TEXT,
    "locale" VARCHAR(8) NOT NULL DEFAULT 'en',
    "status" "FormSubmissionStatus" NOT NULL DEFAULT 'SENT',
    "completion_percent" INTEGER NOT NULL DEFAULT 0,
    "screening_outcome" "ScreeningAction" NOT NULL DEFAULT 'NONE',
    "screening_summary" JSONB,
    "sent_at" TIMESTAMP(3),
    "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submitted_at" TIMESTAMP(3),
    "reviewed_at" TIMESTAMP(3),
    "expires_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_submission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "form_answer" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "submission_uid" TEXT NOT NULL,
    "question_uid" TEXT NOT NULL,
    "value_json" JSONB NOT NULL,
    "answered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "form_answer_pkey" PRIMARY KEY ("id")
);

-- Create indexes belonging only to form tables.

CREATE UNIQUE INDEX "form_uid_key" ON "form"("uid");

CREATE UNIQUE INDEX "form_latest_published_version_uid_key" ON "form"("latest_published_version_uid");

CREATE INDEX "form_central_account_uid_idx" ON "form"("central_account_uid");

CREATE INDEX "form_organization_uid_idx" ON "form"("organization_uid");

CREATE INDEX "form_owner_type_category_status_idx" ON "form"("owner_type", "category", "status");

CREATE UNIQUE INDEX "form_translation_uid_key" ON "form_translation"("uid");

CREATE INDEX "form_translation_locale_idx" ON "form_translation"("locale");

CREATE UNIQUE INDEX "form_translation_form_uid_locale_key" ON "form_translation"("form_uid", "locale");

CREATE UNIQUE INDEX "form_version_uid_key" ON "form_version"("uid");

CREATE INDEX "form_version_central_account_uid_idx" ON "form_version"("central_account_uid");

CREATE INDEX "form_version_organization_uid_idx" ON "form_version"("organization_uid");

CREATE INDEX "form_version_form_uid_status_idx" ON "form_version"("form_uid", "status");

CREATE INDEX "form_version_program_version_uid_idx" ON "form_version"("program_version_uid");

CREATE UNIQUE INDEX "form_version_form_uid_version_no_key" ON "form_version"("form_uid", "version_no");

CREATE UNIQUE INDEX "form_question_uid_key" ON "form_question"("uid");

CREATE INDEX "form_question_form_version_uid_sort_order_idx" ON "form_question"("form_version_uid", "sort_order");

CREATE INDEX "form_question_type_idx" ON "form_question"("type");

CREATE UNIQUE INDEX "form_question_translation_uid_key" ON "form_question_translation"("uid");

CREATE INDEX "form_question_translation_locale_idx" ON "form_question_translation"("locale");

CREATE UNIQUE INDEX "form_question_translation_form_question_uid_locale_key" ON "form_question_translation"("form_question_uid", "locale");

CREATE UNIQUE INDEX "form_question_option_uid_key" ON "form_question_option"("uid");

CREATE INDEX "form_question_option_form_question_uid_sort_order_idx" ON "form_question_option"("form_question_uid", "sort_order");

CREATE UNIQUE INDEX "form_question_option_translation_uid_key" ON "form_question_option_translation"("uid");

CREATE UNIQUE INDEX "form_question_option_translation_option_uid_locale_key" ON "form_question_option_translation"("option_uid", "locale");

CREATE UNIQUE INDEX "form_screening_rule_uid_key" ON "form_screening_rule"("uid");

CREATE INDEX "form_screening_rule_form_question_uid_priority_idx" ON "form_screening_rule"("form_question_uid", "priority");

CREATE INDEX "form_screening_rule_action_is_active_idx" ON "form_screening_rule"("action", "is_active");

CREATE UNIQUE INDEX "form_submission_uid_key" ON "form_submission"("uid");

CREATE INDEX "form_submission_central_account_uid_idx" ON "form_submission"("central_account_uid");

CREATE INDEX "form_submission_organization_uid_idx" ON "form_submission"("organization_uid");

CREATE INDEX "form_submission_center_uid_idx" ON "form_submission"("center_uid");

CREATE INDEX "form_submission_patient_uid_idx" ON "form_submission"("patient_uid");

CREATE INDEX "form_submission_form_uid_idx" ON "form_submission"("form_uid");

CREATE INDEX "form_submission_form_version_uid_idx" ON "form_submission"("form_version_uid");

CREATE INDEX "form_submission_assigned_provider_uid_idx" ON "form_submission"("assigned_provider_uid");

CREATE INDEX "form_submission_status_last_activity_at_idx" ON "form_submission"("status", "last_activity_at");

CREATE UNIQUE INDEX "form_answer_uid_key" ON "form_answer"("uid");

CREATE INDEX "form_answer_question_uid_idx" ON "form_answer"("question_uid");

CREATE UNIQUE INDEX "form_answer_submission_uid_question_uid_key" ON "form_answer"("submission_uid", "question_uid");

-- Add foreign keys for form tables only.

ALTER TABLE "form" ADD CONSTRAINT "form_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "form" ADD CONSTRAINT "form_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "form_translation" ADD CONSTRAINT "form_translation_form_uid_fkey" FOREIGN KEY ("form_uid") REFERENCES "form"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_version" ADD CONSTRAINT "form_version_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "form_version" ADD CONSTRAINT "form_version_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "form_version" ADD CONSTRAINT "form_version_form_uid_fkey" FOREIGN KEY ("form_uid") REFERENCES "form"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_version" ADD CONSTRAINT "form_version_program_version_uid_fkey" FOREIGN KEY ("program_version_uid") REFERENCES "program_version"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "form_question" ADD CONSTRAINT "form_question_form_version_uid_fkey" FOREIGN KEY ("form_version_uid") REFERENCES "form_version"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_question_translation" ADD CONSTRAINT "form_question_translation_form_question_uid_fkey" FOREIGN KEY ("form_question_uid") REFERENCES "form_question"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_question_option" ADD CONSTRAINT "form_question_option_form_question_uid_fkey" FOREIGN KEY ("form_question_uid") REFERENCES "form_question"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_question_option_translation" ADD CONSTRAINT "form_question_option_translation_option_uid_fkey" FOREIGN KEY ("option_uid") REFERENCES "form_question_option"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_screening_rule" ADD CONSTRAINT "form_screening_rule_form_question_uid_fkey" FOREIGN KEY ("form_question_uid") REFERENCES "form_question"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_submission" ADD CONSTRAINT "form_submission_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_submission" ADD CONSTRAINT "form_submission_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_submission" ADD CONSTRAINT "form_submission_center_uid_organization_uid_central_accoun_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_submission" ADD CONSTRAINT "form_submission_patient_uid_center_uid_fkey" FOREIGN KEY ("patient_uid", "center_uid") REFERENCES "patient"("uid", "center_uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_submission" ADD CONSTRAINT "form_submission_form_uid_fkey" FOREIGN KEY ("form_uid") REFERENCES "form"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "form_submission" ADD CONSTRAINT "form_submission_form_version_uid_fkey" FOREIGN KEY ("form_version_uid") REFERENCES "form_version"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "form_submission" ADD CONSTRAINT "form_submission_assigned_provider_uid_fkey" FOREIGN KEY ("assigned_provider_uid") REFERENCES "organization_user"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "form_answer" ADD CONSTRAINT "form_answer_submission_uid_fkey" FOREIGN KEY ("submission_uid") REFERENCES "form_submission"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "form_answer" ADD CONSTRAINT "form_answer_question_uid_fkey" FOREIGN KEY ("question_uid") REFERENCES "form_question"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
