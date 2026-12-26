BEGIN;

ALTER TABLE "form"
    ADD COLUMN "center_uid" TEXT;

ALTER TABLE "form_submission"
    ADD COLUMN "answers" JSONB NOT NULL DEFAULT '{}'::jsonb;

UPDATE "form_submission" AS submission
SET "answers" = COALESCE(
    (
        SELECT jsonb_object_agg(answer."question_uid", answer."value_json")
        FROM "form_answer" AS answer
        WHERE answer."submission_uid" = submission."uid"
    ),
    '{}'::jsonb
);

DROP TABLE "form_answer";

CREATE INDEX "form_center_uid_idx" ON "form"("center_uid");

ALTER TABLE "form"
    ADD CONSTRAINT "form_center_uid_organization_uid_central_account_uid_fkey"
    FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid")
    REFERENCES "center"("uid", "organization_uid", "central_account_uid")
    ON DELETE RESTRICT
    ON UPDATE CASCADE;

COMMIT;
