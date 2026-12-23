-- Align patient and address actor audit columns with String UID conventions.
ALTER TABLE "patient"
  ALTER COLUMN "created_by" TYPE TEXT
  USING "created_by"::TEXT;

ALTER TABLE "patient_address"
  ALTER COLUMN "created_by" TYPE TEXT
  USING "created_by"::TEXT;

ALTER TABLE "patient_address"
  ADD COLUMN IF NOT EXISTS "created_by" TEXT,
  ADD COLUMN IF NOT EXISTS "created_by_user_type" "CreatedByUserType";

-- todo: Map pre-migration numeric actor IDs to real organization/admin UIDs
-- where the original actor can be determined from audit history.
