CREATE TABLE "master_qualification" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "name" TEXT NOT NULL,
    "abbreviation" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "master_qualification_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "master_qualification_scope_check" CHECK (
        ("organization_uid" IS NULL OR "central_account_uid" IS NOT NULL)
        AND (
            "center_uid" IS NULL
            OR ("organization_uid" IS NOT NULL AND "central_account_uid" IS NOT NULL)
        )
    )
);

CREATE UNIQUE INDEX "master_qualification_uid_key" ON "master_qualification"("uid");
CREATE INDEX "master_qualification_central_account_uid_idx" ON "master_qualification"("central_account_uid");
CREATE INDEX "master_qualification_organization_uid_central_account_uid_idx" ON "master_qualification"("organization_uid", "central_account_uid");
CREATE INDEX "master_qualification_center_uid_organization_uid_central_account_uid_idx" ON "master_qualification"("center_uid", "organization_uid", "central_account_uid");

ALTER TABLE "master_qualification"
    ADD CONSTRAINT "master_qualification_central_account_uid_fkey"
    FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "master_qualification"
    ADD CONSTRAINT "master_qualification_organization_uid_central_account_uid_fkey"
    FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "master_qualification"
    ADD CONSTRAINT "master_qualification_center_uid_organization_uid_central_account_uid_fkey"
    FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid")
    ON DELETE CASCADE ON UPDATE CASCADE;
