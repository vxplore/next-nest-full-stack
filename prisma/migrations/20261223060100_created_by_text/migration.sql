-- Standardize created_by columns to TEXT across models so UIDs and string actors are supported consistently.
ALTER TABLE "platform_admin_login_attempt" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "onboarding_application" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "onboarding_event" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "onboarding_provisioning_attempt" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "central_account" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "organization" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "center" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "organization_user" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "organization_user_access" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "organization_user_organization_access" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "organization_user_invitation" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "patient" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
ALTER TABLE "patient_address" ALTER COLUMN "created_by" TYPE TEXT USING "created_by"::TEXT;
