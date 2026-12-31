-- AlterTable
ALTER TABLE "center" ADD COLUMN IF NOT EXISTS "country_uid" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "center_country_uid_idx" ON "center"("country_uid");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'center_country_uid_fkey'
  ) THEN
    ALTER TABLE "center"
      ADD CONSTRAINT "center_country_uid_fkey"
      FOREIGN KEY ("country_uid") REFERENCES "country"("uid")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
