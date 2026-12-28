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

ALTER TABLE "patient"
  DROP COLUMN "last_name",
  RENAME COLUMN "sex" TO "gender",
  ADD COLUMN "language" TEXT,
  ADD COLUMN "updated_by" TEXT,
  ADD COLUMN "updated_by_user_type" "CreatedByUserType",
  ALTER COLUMN "dob" TYPE DATE USING "dob"::DATE;
