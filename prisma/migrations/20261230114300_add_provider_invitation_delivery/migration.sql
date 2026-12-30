BEGIN;

CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'SMS', 'WHATSAPP');
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'QUEUED', 'SUBMITTED', 'DELIVERED', 'FAILED', 'CANCELLED', 'UNKNOWN');
CREATE TYPE "NotificationJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');
CREATE TYPE "NotificationDeliveryAttemptStatus" AS ENUM ('QUEUED', 'SUBMITTED', 'DELIVERED', 'FAILED', 'UNKNOWN');
CREATE TYPE "NotificationSourceType" AS ENUM ('PROVIDER_INVITATION', 'INTAKE_INVITATION', 'ORGANIZATION_USER_INVITATION', 'ONBOARDING_APPLICATION', 'OTHER');
CREATE TYPE "ProviderStatus" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'INACTIVE', 'SUSPENDED');
CREATE TYPE "ProviderEngagementSource" AS ENUM ('CLINIC', 'NETWORK');
CREATE TYPE "ProviderEngagementStatus" AS ENUM ('PENDING', 'ACTIVE', 'INACTIVE', 'SUSPENDED', 'TERMINATED');

CREATE TABLE "notification" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "source_type" "NotificationSourceType",
    "source_uid" TEXT,
    "source_version" INTEGER,
    "type" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "destination_snapshot" TEXT NOT NULL,
    "message_content" JSONB NOT NULL,
    "template_version" INTEGER NOT NULL DEFAULT 1,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notification_jobs" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "notification_uid" TEXT NOT NULL,
    "status" "NotificationJobStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 5,
    "last_error" TEXT,
    "locked_at" TIMESTAMP(3),
    "locked_by" TEXT,
    "available_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_jobs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notification_delivery_attempt" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "notification_uid" TEXT NOT NULL,
    "attempt_no" INTEGER NOT NULL,
    "provider" TEXT NOT NULL,
    "external_id" TEXT,
    "provider_response" JSONB,
    "status" "NotificationDeliveryAttemptStatus" NOT NULL DEFAULT 'QUEUED',
    "attempted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "notification_delivery_attempt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "provider" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "npi" TEXT,
    "status" "ProviderStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "provider_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "provider_engagement" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "provider_uid" TEXT NOT NULL,
    "source" "ProviderEngagementSource" NOT NULL DEFAULT 'CLINIC',
    "status" "ProviderEngagementStatus" NOT NULL DEFAULT 'PENDING',
    "active_from" TIMESTAMP(3),
    "active_to" TIMESTAMP(3),
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "provider_engagement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "provider_invitation" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "provider_uid" TEXT,
    "engagement_uid" TEXT,
    "intended_npi" TEXT,
    "data" JSONB NOT NULL,
    "token_hash" TEXT NOT NULL,
    "token_generation" INTEGER NOT NULL DEFAULT 1,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "provider_invitation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "notification_uid_key" ON "notification"("uid");
CREATE INDEX "notification_central_account_uid_idx" ON "notification"("central_account_uid");
CREATE INDEX "notification_organization_uid_central_account_uid_idx" ON "notification"("organization_uid", "central_account_uid");
CREATE INDEX "notification_center_uid_organization_uid_central_account_ui_idx" ON "notification"("center_uid", "organization_uid", "central_account_uid");
CREATE INDEX "notification_source_type_source_uid_idx" ON "notification"("source_type", "source_uid");
CREATE INDEX "notification_status_idx" ON "notification"("status");
CREATE INDEX "notification_channel_idx" ON "notification"("channel");

CREATE UNIQUE INDEX "notification_jobs_uid_key" ON "notification_jobs"("uid");
CREATE INDEX "notification_jobs_status_available_at_idx" ON "notification_jobs"("status", "available_at");
CREATE INDEX "notification_jobs_notification_uid_idx" ON "notification_jobs"("notification_uid");
CREATE INDEX "notification_jobs_central_account_uid_idx" ON "notification_jobs"("central_account_uid");
CREATE INDEX "notification_jobs_organization_uid_central_account_uid_idx" ON "notification_jobs"("organization_uid", "central_account_uid");
CREATE INDEX "notification_jobs_center_uid_organization_uid_central_accou_idx" ON "notification_jobs"("center_uid", "organization_uid", "central_account_uid");

CREATE UNIQUE INDEX "notification_delivery_attempt_uid_key" ON "notification_delivery_attempt"("uid");
CREATE INDEX "notification_delivery_attempt_notification_uid_idx" ON "notification_delivery_attempt"("notification_uid");
CREATE INDEX "notification_delivery_attempt_external_id_idx" ON "notification_delivery_attempt"("external_id");
CREATE INDEX "notification_delivery_attempt_status_idx" ON "notification_delivery_attempt"("status");
CREATE INDEX "notification_delivery_attempt_central_account_uid_idx" ON "notification_delivery_attempt"("central_account_uid");
CREATE INDEX "notification_delivery_attempt_organization_uid_central_acco_idx" ON "notification_delivery_attempt"("organization_uid", "central_account_uid");
CREATE INDEX "notification_delivery_attempt_center_uid_organization_uid_c_idx" ON "notification_delivery_attempt"("center_uid", "organization_uid", "central_account_uid");
CREATE UNIQUE INDEX "notification_delivery_attempt_notification_uid_attempt_no_key" ON "notification_delivery_attempt"("notification_uid", "attempt_no");

CREATE UNIQUE INDEX "provider_uid_key" ON "provider"("uid");
CREATE UNIQUE INDEX "provider_npi_key" ON "provider"("npi");
CREATE INDEX "provider_status_idx" ON "provider"("status");

CREATE UNIQUE INDEX "provider_engagement_uid_key" ON "provider_engagement"("uid");
CREATE INDEX "provider_engagement_central_account_uid_idx" ON "provider_engagement"("central_account_uid");
CREATE INDEX "provider_engagement_organization_uid_central_account_uid_idx" ON "provider_engagement"("organization_uid", "central_account_uid");
CREATE INDEX "provider_engagement_center_uid_organization_uid_central_acc_idx" ON "provider_engagement"("center_uid", "organization_uid", "central_account_uid");
CREATE INDEX "provider_engagement_provider_uid_idx" ON "provider_engagement"("provider_uid");
CREATE INDEX "provider_engagement_status_idx" ON "provider_engagement"("status");
CREATE UNIQUE INDEX "provider_engagement_uid_center_uid_provider_uid_key" ON "provider_engagement"("uid", "center_uid", "provider_uid");

CREATE UNIQUE INDEX "provider_invitation_uid_key" ON "provider_invitation"("uid");
CREATE UNIQUE INDEX "provider_invitation_token_hash_key" ON "provider_invitation"("token_hash");
CREATE INDEX "provider_invitation_central_account_uid_idx" ON "provider_invitation"("central_account_uid");
CREATE INDEX "provider_invitation_organization_uid_central_account_uid_idx" ON "provider_invitation"("organization_uid", "central_account_uid");
CREATE INDEX "provider_invitation_center_uid_organization_uid_central_acc_idx" ON "provider_invitation"("center_uid", "organization_uid", "central_account_uid");
CREATE INDEX "provider_invitation_provider_uid_idx" ON "provider_invitation"("provider_uid");
CREATE INDEX "provider_invitation_engagement_uid_idx" ON "provider_invitation"("engagement_uid");
CREATE INDEX "provider_invitation_intended_npi_idx" ON "provider_invitation"("intended_npi");
CREATE INDEX "provider_invitation_status_expires_at_idx" ON "provider_invitation"("status", "expires_at");

ALTER TABLE "notification" ADD CONSTRAINT "notification_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification" ADD CONSTRAINT "notification_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification" ADD CONSTRAINT "notification_center_scope_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "notification_jobs" ADD CONSTRAINT "notification_jobs_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification_jobs" ADD CONSTRAINT "notification_jobs_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification_jobs" ADD CONSTRAINT "notification_jobs_center_scope_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification_jobs" ADD CONSTRAINT "notification_jobs_notification_uid_fkey" FOREIGN KEY ("notification_uid") REFERENCES "notification"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "notification_delivery_attempt" ADD CONSTRAINT "notification_delivery_attempt_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification_delivery_attempt" ADD CONSTRAINT "notification_delivery_attempt_organization_uid_central_acc_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification_delivery_attempt" ADD CONSTRAINT "notification_delivery_attempt_center_scope_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "notification_delivery_attempt" ADD CONSTRAINT "notification_delivery_attempt_notification_uid_fkey" FOREIGN KEY ("notification_uid") REFERENCES "notification"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "provider_engagement" ADD CONSTRAINT "provider_engagement_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "provider_engagement" ADD CONSTRAINT "provider_engagement_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "provider_engagement" ADD CONSTRAINT "provider_engagement_center_scope_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "provider_engagement" ADD CONSTRAINT "provider_engagement_provider_uid_fkey" FOREIGN KEY ("provider_uid") REFERENCES "provider"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "provider_invitation" ADD CONSTRAINT "provider_invitation_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "provider_invitation" ADD CONSTRAINT "provider_invitation_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "provider_invitation" ADD CONSTRAINT "provider_invitation_center_scope_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "provider_invitation" ADD CONSTRAINT "provider_invitation_provider_uid_fkey" FOREIGN KEY ("provider_uid") REFERENCES "provider"("uid") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "provider_invitation" ADD CONSTRAINT "provider_invitation_engagement_uid_fkey" FOREIGN KEY ("engagement_uid") REFERENCES "provider_engagement"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
