ALTER TABLE "organization_user_session"
ADD COLUMN "central_account_uid" TEXT;

UPDATE "organization_user_session" AS session
SET "central_account_uid" = user_account."central_account_uid"
FROM "organization_user" AS user_account
WHERE session."organization_user_uid" = user_account."uid";

ALTER TABLE "organization_user_session"
ALTER COLUMN "central_account_uid" SET NOT NULL;

CREATE INDEX "organization_user_session_central_account_uid_idx"
ON "organization_user_session"("central_account_uid");

ALTER TABLE "organization_user_session"
ADD CONSTRAINT "organization_user_session_central_account_uid_fkey"
FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid")
ON DELETE CASCADE ON UPDATE CASCADE;
