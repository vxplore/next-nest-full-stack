ALTER TABLE "provider_invitation"
ADD COLUMN "provider_group_uid" TEXT;

CREATE INDEX "provider_invitation_provider_group_uid_idx"
ON "provider_invitation"("provider_group_uid");

ALTER TABLE "provider_invitation"
ADD CONSTRAINT "provider_invitation_provider_group_uid_fkey"
FOREIGN KEY ("provider_group_uid") REFERENCES "provider_group"("uid")
ON DELETE SET NULL ON UPDATE CASCADE;
