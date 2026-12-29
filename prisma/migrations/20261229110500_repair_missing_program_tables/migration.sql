CREATE TABLE IF NOT EXISTS "program" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "owner_type" "ProgramOwnerType" NOT NULL,
    "program_category_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "ProgramStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "program_version" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "program_uid" TEXT NOT NULL,
    "version_no" INTEGER NOT NULL,
    "settings_snapshot" JSONB,
    "status" "ProgramVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_version_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "program_uid_key" ON "program"("uid");
CREATE INDEX IF NOT EXISTS "program_central_account_uid_idx" ON "program"("central_account_uid");
CREATE INDEX IF NOT EXISTS "program_organization_uid_idx" ON "program"("organization_uid");
CREATE INDEX IF NOT EXISTS "program_center_uid_idx" ON "program"("center_uid");
CREATE INDEX IF NOT EXISTS "program_program_category_uid_idx" ON "program"("program_category_uid");
CREATE INDEX IF NOT EXISTS "program_owner_type_status_idx" ON "program"("owner_type", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "program_uid_central_account_uid_organization_uid_key" ON "program"("uid", "central_account_uid", "organization_uid");

CREATE UNIQUE INDEX IF NOT EXISTS "program_version_uid_key" ON "program_version"("uid");
CREATE INDEX IF NOT EXISTS "program_version_central_account_uid_idx" ON "program_version"("central_account_uid");
CREATE INDEX IF NOT EXISTS "program_version_organization_uid_idx" ON "program_version"("organization_uid");
CREATE INDEX IF NOT EXISTS "program_version_center_uid_idx" ON "program_version"("center_uid");
CREATE INDEX IF NOT EXISTS "program_version_program_uid_idx" ON "program_version"("program_uid");
CREATE INDEX IF NOT EXISTS "program_version_status_idx" ON "program_version"("status");
CREATE UNIQUE INDEX IF NOT EXISTS "program_version_program_uid_version_no_key" ON "program_version"("program_uid", "version_no");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_central_account_uid_fkey' AND conrelid = 'public.program'::regclass) THEN
        ALTER TABLE "program" ADD CONSTRAINT "program_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_organization_uid_central_account_uid_fkey' AND conrelid = 'public.program'::regclass) THEN
        ALTER TABLE "program" ADD CONSTRAINT "program_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_center_scope_fkey' AND conrelid = 'public.program'::regclass) THEN
        ALTER TABLE "program" ADD CONSTRAINT "program_center_scope_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_program_category_uid_fkey' AND conrelid = 'public.program'::regclass) THEN
        ALTER TABLE "program" ADD CONSTRAINT "program_program_category_uid_fkey" FOREIGN KEY ("program_category_uid") REFERENCES "program_category"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_version_central_account_uid_fkey' AND conrelid = 'public.program_version'::regclass) THEN
        ALTER TABLE "program_version" ADD CONSTRAINT "program_version_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_version_organization_uid_central_account_uid_fkey' AND conrelid = 'public.program_version'::regclass) THEN
        ALTER TABLE "program_version" ADD CONSTRAINT "program_version_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_version_center_scope_fkey' AND conrelid = 'public.program_version'::regclass) THEN
        ALTER TABLE "program_version" ADD CONSTRAINT "program_version_center_scope_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'program_version_program_uid_fkey' AND conrelid = 'public.program_version'::regclass) THEN
        ALTER TABLE "program_version" ADD CONSTRAINT "program_version_program_uid_fkey" FOREIGN KEY ("program_uid") REFERENCES "program"("uid") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'form_version_program_version_uid_fkey' AND conrelid = 'public.form_version'::regclass) THEN
        ALTER TABLE "form_version" ADD CONSTRAINT "form_version_program_version_uid_fkey" FOREIGN KEY ("program_version_uid") REFERENCES "program_version"("uid") ON DELETE SET NULL ON UPDATE CASCADE NOT VALID;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'center_program_program_version_uid_fkey' AND conrelid = 'public.center_program'::regclass) THEN
        ALTER TABLE "center_program" ADD CONSTRAINT "center_program_program_version_uid_fkey" FOREIGN KEY ("program_version_uid") REFERENCES "program_version"("uid") ON DELETE RESTRICT ON UPDATE CASCADE NOT VALID;
    END IF;
END $$;
