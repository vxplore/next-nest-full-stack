DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'patient'
      AND column_name = 'first_name'
  ) THEN
    ALTER TABLE "patient"
      RENAME COLUMN "first_name" TO "name";

    UPDATE "patient"
    SET "name" = btrim(
      concat_ws(
        ' ',
        NULLIF(btrim("name"), ''),
        NULLIF(btrim("last_name"), '')
      )
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'patient'
      AND column_name = 'last_name'
  ) THEN
    ALTER TABLE "patient"
      DROP COLUMN "last_name";
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'patient'
      AND column_name = 'sex'
  ) THEN
    ALTER TABLE "patient"
      RENAME COLUMN "sex" TO "gender";
  END IF;
END
$$;

ALTER TABLE "patient"
  ADD COLUMN IF NOT EXISTS "language" TEXT,
  ADD COLUMN IF NOT EXISTS "updated_by" TEXT,
  ADD COLUMN IF NOT EXISTS "updated_by_user_type" "CreatedByUserType",
  ALTER COLUMN "dob" TYPE DATE USING "dob"::DATE;
