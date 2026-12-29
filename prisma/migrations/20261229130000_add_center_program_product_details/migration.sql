CREATE TYPE "CenterProgramProductStatus" AS ENUM ('DRAFT', 'INVITE_ONLY', 'LIVE');

ALTER TABLE "center_program"
ADD COLUMN "name" TEXT,
ADD COLUMN "program_category_uid" TEXT,
ADD COLUMN "internal_sku" TEXT,
ADD COLUMN "short_description" VARCHAR(140),
ADD COLUMN "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "product_status" "CenterProgramProductStatus" NOT NULL DEFAULT 'DRAFT';

UPDATE "center_program" AS cp
SET
    "name" = COALESCE(p."name", 'Untitled product'),
    "internal_sku" = NULLIF(pv."settings_snapshot"->'clientProduct'->>'sku', ''),
    "short_description" = NULLIF(pv."settings_snapshot"->'clientProduct'->>'shortDescription', ''),
    "tags" = CASE
        WHEN jsonb_typeof(pv."settings_snapshot"->'clientProduct'->'tags') = 'array'
            THEN ARRAY(
                SELECT jsonb_array_elements_text(pv."settings_snapshot"->'clientProduct'->'tags')
            )
        ELSE ARRAY[]::TEXT[]
    END,
    "product_status" = CASE
        WHEN pv."settings_snapshot"->'clientProduct'->>'status' IN ('LIVE', 'INVITE_ONLY')
            THEN (pv."settings_snapshot"->'clientProduct'->>'status')::"CenterProgramProductStatus"
        ELSE 'DRAFT'::"CenterProgramProductStatus"
    END
FROM "program_version" AS pv
LEFT JOIN "program" AS p ON p."uid" = pv."program_uid"
WHERE cp."program_version_uid" = pv."uid";

UPDATE "center_program"
SET "name" = 'Untitled product'
WHERE "name" IS NULL;

WITH duplicate_skus AS (
    SELECT
        "id",
        ROW_NUMBER() OVER (
            PARTITION BY "center_uid", "internal_sku"
            ORDER BY "id"
        ) AS row_number
    FROM "center_program"
    WHERE "internal_sku" IS NOT NULL
)
UPDATE "center_program" AS cp
SET "internal_sku" = NULL
FROM duplicate_skus
WHERE cp."id" = duplicate_skus."id"
  AND duplicate_skus.row_number > 1;

ALTER TABLE "center_program"
ALTER COLUMN "name" SET NOT NULL;

ALTER TABLE "center_program"
ADD CONSTRAINT "center_program_program_category_uid_fkey"
FOREIGN KEY ("program_category_uid") REFERENCES "program_category"("uid")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "center_program_center_uid_internal_sku_key"
ON "center_program"("center_uid", "internal_sku");

CREATE INDEX "center_program_program_category_uid_idx"
ON "center_program"("program_category_uid");
