-- Add missing created_by and updated_by columns to admin to match schema.prisma.
ALTER TABLE "admin"
  ADD COLUMN IF NOT EXISTS "created_by" TEXT,
  ADD COLUMN IF NOT EXISTS "updated_by" TEXT;
