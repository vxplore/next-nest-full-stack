BEGIN;

ALTER TABLE "program"
    ADD COLUMN "center_uid" TEXT;

ALTER TABLE "program_version"
    ADD COLUMN "center_uid" TEXT;

CREATE INDEX "program_center_uid_idx" ON "program"("center_uid");
CREATE INDEX "program_version_center_uid_idx" ON "program_version"("center_uid");

ALTER TABLE "program"
    ADD CONSTRAINT "program_center_scope_fkey"
    FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid")
    REFERENCES "center"("uid", "organization_uid", "central_account_uid")
    ON DELETE RESTRICT
    ON UPDATE CASCADE;

ALTER TABLE "program_version"
    ADD CONSTRAINT "program_version_center_scope_fkey"
    FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid")
    REFERENCES "center"("uid", "organization_uid", "central_account_uid")
    ON DELETE RESTRICT
    ON UPDATE CASCADE;

COMMIT;
