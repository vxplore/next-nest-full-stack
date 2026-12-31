-- AlterTable
ALTER TABLE "provider_invitation" DROP COLUMN IF EXISTS "accepted_at",
ADD COLUMN IF NOT EXISTS "consumed_at" TIMESTAMP(3),
ALTER COLUMN "expires_at" DROP NOT NULL;
