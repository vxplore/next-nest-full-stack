-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "PlatformAdminType" AS ENUM ('ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "CreatedByUserType" AS ENUM ('SYSTEM', 'PLATFORM_ADMIN', 'SUPER_ADMIN', 'ORGANIZATION_USER');

-- CreateEnum
CREATE TYPE "LoginAttemptStatus" AS ENUM ('SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "OnboardingInitiatedByType" AS ENUM ('PLATFORM_ADMIN', 'CUSTOMER', 'SYSTEM');

-- CreateEnum
CREATE TYPE "OnboardingApplicationStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'INVITED', 'PROVISIONING', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OnboardingActorType" AS ENUM ('PLATFORM_ADMIN', 'ORGANIZATION_USER', 'CUSTOMER', 'SYSTEM');

-- CreateEnum
CREATE TYPE "ProvisioningAttemptStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "OrganizationUserType" AS ENUM ('OWNER', 'ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "OrganizationAccessRole" AS ENUM ('ORG_ADMIN', 'CENTER_MANAGER', 'PATHOLOGIST', 'LAB_TECHNICIAN', 'RECEPTIONIST', 'ACCOUNTANT', 'STAFF', 'VIEWER');

-- CreateEnum
CREATE TYPE "InvitationRolePurpose" AS ENUM ('INITIAL_OWNER', 'OWNER', 'ADMIN', 'STAFF');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REVOKED', 'EXPIRED');

-- CreateTable
CREATE TABLE "admin" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "type" "PlatformAdminType" NOT NULL DEFAULT 'ADMIN',
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_session" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "platform_admin_uid" TEXT NOT NULL,
    "refresh_token_hash" TEXT NOT NULL,
    "family_uid" TEXT NOT NULL,
    "replaced_by_session_uid" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by_uid" TEXT,
    "created_by_admin_type" "PlatformAdminType",

    CONSTRAINT "admin_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_admin_login_attempt" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "platform_admin_uid" TEXT,
    "email" TEXT NOT NULL,
    "identifier_hash" TEXT NOT NULL,
    "status" "LoginAttemptStatus" NOT NULL,
    "failure_reason" TEXT,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "attempted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "session_uid" TEXT,
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_admin_login_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_application" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "initiated_by_type" "OnboardingInitiatedByType" NOT NULL,
    "initiated_by_platform_admin_uid" TEXT,
    "initiated_by_customer_contact" TEXT NOT NULL,
    "existing_central_account_uid" TEXT,
    "central_account_name" TEXT,
    "organization_name" TEXT,
    "initial_center_name" TEXT,
    "owner_name" TEXT,
    "owner_email" TEXT NOT NULL,
    "owner_phone" TEXT,
    "status" "OnboardingApplicationStatus" NOT NULL DEFAULT 'DRAFT',
    "reviewed_by_id" INTEGER,
    "reviewed_at" TIMESTAMP(3),
    "rejection_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",

    CONSTRAINT "onboarding_application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_event" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "onboarding_application_uid" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "description" TEXT,
    "actor_type" "OnboardingActorType" NOT NULL,
    "actor_id" INTEGER,
    "metadata" JSONB,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onboarding_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_provisioning_attempt" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "onboarding_application_uid" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "center_uid" TEXT,
    "owner_user_uid" TEXT,
    "status" "ProvisioningAttemptStatus" NOT NULL DEFAULT 'PENDING',
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onboarding_provisioning_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "central_account" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "owner_user_uid" TEXT,
    "name" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "central_account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "address" TEXT,
    "phone" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_user" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "OrganizationUserType" NOT NULL DEFAULT 'STAFF',
    "email" TEXT NOT NULL,
    "password_hash" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "deleted_at" TIMESTAMP(3),
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",

    CONSTRAINT "organization_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_user_access" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "user_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "role" "OrganizationAccessRole" NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "valid_from" TIMESTAMP(3),
    "valid_to" TIMESTAMP(3),
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_user_access_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_user_organization_access" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "user_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "role" "OrganizationAccessRole" NOT NULL DEFAULT 'ORG_ADMIN',
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "valid_from" TIMESTAMP(3),
    "valid_to" TIMESTAMP(3),
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_user_organization_access_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_user_session" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "organization_user_uid" TEXT NOT NULL,
    "refresh_token_hash" TEXT NOT NULL,
    "family_uid" TEXT NOT NULL,
    "replaced_by_session_uid" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_address" TEXT,
    "user_agent" TEXT,

    CONSTRAINT "organization_user_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_user_invitation" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "onboarding_application_uid" TEXT,
    "central_account_uid" TEXT,
    "intended_email" TEXT NOT NULL,
    "role_purpose" "InvitationRolePurpose" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "accepted_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "accepted_user_uid" TEXT,
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_user_invitation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_uid_key" ON "admin"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "admin_email_key" ON "admin"("email");

-- CreateIndex
CREATE INDEX "admin_status_idx" ON "admin"("status");

-- CreateIndex
CREATE INDEX "admin_type_status_idx" ON "admin"("type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "admin_session_uid_key" ON "admin_session"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "admin_session_replaced_by_session_uid_key" ON "admin_session"("replaced_by_session_uid");

-- CreateIndex
CREATE INDEX "admin_session_platform_admin_uid_idx" ON "admin_session"("platform_admin_uid");

-- CreateIndex
CREATE INDEX "admin_session_family_uid_idx" ON "admin_session"("family_uid");

-- CreateIndex
CREATE INDEX "admin_session_expires_at_idx" ON "admin_session"("expires_at");

-- CreateIndex
CREATE INDEX "admin_session_revoked_at_idx" ON "admin_session"("revoked_at");

-- CreateIndex
CREATE UNIQUE INDEX "platform_admin_login_attempt_uid_key" ON "platform_admin_login_attempt"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "platform_admin_login_attempt_session_uid_key" ON "platform_admin_login_attempt"("session_uid");

-- CreateIndex
CREATE INDEX "platform_admin_login_attempt_platform_admin_uid_idx" ON "platform_admin_login_attempt"("platform_admin_uid");

-- CreateIndex
CREATE INDEX "platform_admin_login_attempt_identifier_hash_attempted_at_idx" ON "platform_admin_login_attempt"("identifier_hash", "attempted_at");

-- CreateIndex
CREATE INDEX "platform_admin_login_attempt_ip_address_attempted_at_idx" ON "platform_admin_login_attempt"("ip_address", "attempted_at");

-- CreateIndex
CREATE INDEX "platform_admin_login_attempt_attempted_at_idx" ON "platform_admin_login_attempt"("attempted_at");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_application_uid_key" ON "onboarding_application"("uid");

-- CreateIndex
CREATE INDEX "onboarding_application_initiated_by_platform_admin_uid_idx" ON "onboarding_application"("initiated_by_platform_admin_uid");

-- CreateIndex
CREATE INDEX "onboarding_application_existing_central_account_uid_idx" ON "onboarding_application"("existing_central_account_uid");

-- CreateIndex
CREATE INDEX "onboarding_application_owner_email_idx" ON "onboarding_application"("owner_email");

-- CreateIndex
CREATE INDEX "onboarding_application_status_idx" ON "onboarding_application"("status");

-- CreateIndex
CREATE INDEX "onboarding_application_created_at_idx" ON "onboarding_application"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_event_uid_key" ON "onboarding_event"("uid");

-- CreateIndex
CREATE INDEX "onboarding_event_onboarding_application_uid_occurred_at_idx" ON "onboarding_event"("onboarding_application_uid", "occurred_at");

-- CreateIndex
CREATE INDEX "onboarding_event_event_type_idx" ON "onboarding_event"("event_type");

-- CreateIndex
CREATE INDEX "onboarding_event_actor_type_actor_id_idx" ON "onboarding_event"("actor_type", "actor_id");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_provisioning_attempt_uid_key" ON "onboarding_provisioning_attempt"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_provisioning_attempt_idempotency_key_key" ON "onboarding_provisioning_attempt"("idempotency_key");

-- CreateIndex
CREATE INDEX "onboarding_provisioning_attempt_onboarding_application_uid_idx" ON "onboarding_provisioning_attempt"("onboarding_application_uid");

-- CreateIndex
CREATE INDEX "onboarding_provisioning_attempt_central_account_uid_idx" ON "onboarding_provisioning_attempt"("central_account_uid");

-- CreateIndex
CREATE INDEX "onboarding_provisioning_attempt_organization_uid_idx" ON "onboarding_provisioning_attempt"("organization_uid");

-- CreateIndex
CREATE INDEX "onboarding_provisioning_attempt_center_uid_idx" ON "onboarding_provisioning_attempt"("center_uid");

-- CreateIndex
CREATE INDEX "onboarding_provisioning_attempt_owner_user_uid_idx" ON "onboarding_provisioning_attempt"("owner_user_uid");

-- CreateIndex
CREATE INDEX "onboarding_provisioning_attempt_status_idx" ON "onboarding_provisioning_attempt"("status");

-- CreateIndex
CREATE UNIQUE INDEX "central_account_uid_key" ON "central_account"("uid");

-- CreateIndex
CREATE INDEX "central_account_owner_user_uid_idx" ON "central_account"("owner_user_uid");

-- CreateIndex
CREATE INDEX "central_account_status_idx" ON "central_account"("status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_uid_key" ON "organization"("uid");

-- CreateIndex
CREATE INDEX "organization_central_account_uid_idx" ON "organization"("central_account_uid");

-- CreateIndex
CREATE INDEX "organization_status_idx" ON "organization"("status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_uid_central_account_uid_key" ON "organization"("uid", "central_account_uid");

-- CreateIndex
CREATE UNIQUE INDEX "center_uid_key" ON "center"("uid");

-- CreateIndex
CREATE INDEX "center_central_account_uid_idx" ON "center"("central_account_uid");

-- CreateIndex
CREATE INDEX "center_organization_uid_idx" ON "center"("organization_uid");

-- CreateIndex
CREATE INDEX "center_status_idx" ON "center"("status");

-- CreateIndex
CREATE UNIQUE INDEX "center_uid_organization_uid_central_account_uid_key" ON "center"("uid", "organization_uid", "central_account_uid");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_uid_key" ON "organization_user"("uid");

-- CreateIndex
CREATE INDEX "organization_user_central_account_uid_idx" ON "organization_user"("central_account_uid");

-- CreateIndex
CREATE INDEX "organization_user_status_idx" ON "organization_user"("status");

-- CreateIndex
CREATE INDEX "organization_user_email_idx" ON "organization_user"("email");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_uid_central_account_uid_key" ON "organization_user"("uid", "central_account_uid");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_central_account_uid_email_key" ON "organization_user"("central_account_uid", "email");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_access_uid_key" ON "organization_user_access"("uid");

-- CreateIndex
CREATE INDEX "organization_user_access_user_uid_idx" ON "organization_user_access"("user_uid");

-- CreateIndex
CREATE INDEX "organization_user_access_center_uid_idx" ON "organization_user_access"("center_uid");

-- CreateIndex
CREATE INDEX "organization_user_access_organization_uid_idx" ON "organization_user_access"("organization_uid");

-- CreateIndex
CREATE INDEX "organization_user_access_central_account_uid_idx" ON "organization_user_access"("central_account_uid");

-- CreateIndex
CREATE INDEX "organization_user_access_role_status_idx" ON "organization_user_access"("role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_access_user_uid_center_uid_key" ON "organization_user_access"("user_uid", "center_uid");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_organization_access_uid_key" ON "organization_user_organization_access"("uid");

-- CreateIndex
CREATE INDEX "organization_user_organization_access_user_uid_idx" ON "organization_user_organization_access"("user_uid");

-- CreateIndex
CREATE INDEX "organization_user_organization_access_organization_uid_idx" ON "organization_user_organization_access"("organization_uid");

-- CreateIndex
CREATE INDEX "organization_user_organization_access_central_account_uid_idx" ON "organization_user_organization_access"("central_account_uid");

-- CreateIndex
CREATE INDEX "organization_user_organization_access_role_status_idx" ON "organization_user_organization_access"("role", "status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_organization_access_user_uid_organization_key" ON "organization_user_organization_access"("user_uid", "organization_uid");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_session_uid_key" ON "organization_user_session"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_session_replaced_by_session_uid_key" ON "organization_user_session"("replaced_by_session_uid");

-- CreateIndex
CREATE INDEX "organization_user_session_organization_user_uid_idx" ON "organization_user_session"("organization_user_uid");

-- CreateIndex
CREATE INDEX "organization_user_session_family_uid_idx" ON "organization_user_session"("family_uid");

-- CreateIndex
CREATE INDEX "organization_user_session_expires_at_idx" ON "organization_user_session"("expires_at");

-- CreateIndex
CREATE INDEX "organization_user_session_revoked_at_idx" ON "organization_user_session"("revoked_at");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_invitation_uid_key" ON "organization_user_invitation"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "organization_user_invitation_token_hash_key" ON "organization_user_invitation"("token_hash");

-- CreateIndex
CREATE INDEX "organization_user_invitation_onboarding_application_uid_idx" ON "organization_user_invitation"("onboarding_application_uid");

-- CreateIndex
CREATE INDEX "organization_user_invitation_central_account_uid_idx" ON "organization_user_invitation"("central_account_uid");

-- CreateIndex
CREATE INDEX "organization_user_invitation_intended_email_idx" ON "organization_user_invitation"("intended_email");

-- CreateIndex
CREATE INDEX "organization_user_invitation_status_idx" ON "organization_user_invitation"("status");

-- CreateIndex
CREATE INDEX "organization_user_invitation_expires_at_idx" ON "organization_user_invitation"("expires_at");

-- CreateIndex
CREATE INDEX "organization_user_invitation_accepted_user_uid_idx" ON "organization_user_invitation"("accepted_user_uid");

-- AddForeignKey
ALTER TABLE "admin_session" ADD CONSTRAINT "admin_session_platform_admin_uid_fkey" FOREIGN KEY ("platform_admin_uid") REFERENCES "admin"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_session" ADD CONSTRAINT "admin_session_replaced_by_session_uid_fkey" FOREIGN KEY ("replaced_by_session_uid") REFERENCES "admin_session"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_session" ADD CONSTRAINT "admin_session_created_by_uid_fkey" FOREIGN KEY ("created_by_uid") REFERENCES "admin"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_admin_login_attempt" ADD CONSTRAINT "platform_admin_login_attempt_platform_admin_uid_fkey" FOREIGN KEY ("platform_admin_uid") REFERENCES "admin"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_admin_login_attempt" ADD CONSTRAINT "platform_admin_login_attempt_session_uid_fkey" FOREIGN KEY ("session_uid") REFERENCES "admin_session"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_application" ADD CONSTRAINT "onboarding_application_initiated_by_platform_admin_uid_fkey" FOREIGN KEY ("initiated_by_platform_admin_uid") REFERENCES "admin"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_application" ADD CONSTRAINT "onboarding_application_existing_central_account_uid_fkey" FOREIGN KEY ("existing_central_account_uid") REFERENCES "central_account"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_event" ADD CONSTRAINT "onboarding_event_onboarding_application_uid_fkey" FOREIGN KEY ("onboarding_application_uid") REFERENCES "onboarding_application"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_provisioning_attempt" ADD CONSTRAINT "onboarding_provisioning_attempt_onboarding_application_uid_fkey" FOREIGN KEY ("onboarding_application_uid") REFERENCES "onboarding_application"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_provisioning_attempt" ADD CONSTRAINT "onboarding_provisioning_attempt_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_provisioning_attempt" ADD CONSTRAINT "onboarding_provisioning_attempt_organization_uid_fkey" FOREIGN KEY ("organization_uid") REFERENCES "organization"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_provisioning_attempt" ADD CONSTRAINT "onboarding_provisioning_attempt_center_uid_fkey" FOREIGN KEY ("center_uid") REFERENCES "center"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_provisioning_attempt" ADD CONSTRAINT "onboarding_provisioning_attempt_owner_user_uid_fkey" FOREIGN KEY ("owner_user_uid") REFERENCES "organization_user"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "central_account" ADD CONSTRAINT "central_account_owner_user_uid_fkey" FOREIGN KEY ("owner_user_uid") REFERENCES "organization_user"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization" ADD CONSTRAINT "organization_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center" ADD CONSTRAINT "center_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center" ADD CONSTRAINT "center_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user" ADD CONSTRAINT "organization_user_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_access" ADD CONSTRAINT "organization_user_access_user_uid_central_account_uid_fkey" FOREIGN KEY ("user_uid", "central_account_uid") REFERENCES "organization_user"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_access" ADD CONSTRAINT "organization_user_access_center_uid_organization_uid_centr_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_access" ADD CONSTRAINT "organization_user_access_organization_uid_central_account__fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_access" ADD CONSTRAINT "organization_user_access_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_organization_access" ADD CONSTRAINT "organization_user_organization_access_user_uid_central_acc_fkey" FOREIGN KEY ("user_uid", "central_account_uid") REFERENCES "organization_user"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_organization_access" ADD CONSTRAINT "organization_user_organization_access_organization_uid_cen_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_organization_access" ADD CONSTRAINT "organization_user_organization_access_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_session" ADD CONSTRAINT "organization_user_session_organization_user_uid_fkey" FOREIGN KEY ("organization_user_uid") REFERENCES "organization_user"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_session" ADD CONSTRAINT "organization_user_session_replaced_by_session_uid_fkey" FOREIGN KEY ("replaced_by_session_uid") REFERENCES "organization_user_session"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_invitation" ADD CONSTRAINT "organization_user_invitation_onboarding_application_uid_fkey" FOREIGN KEY ("onboarding_application_uid") REFERENCES "onboarding_application"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_invitation" ADD CONSTRAINT "organization_user_invitation_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_user_invitation" ADD CONSTRAINT "organization_user_invitation_accepted_user_uid_fkey" FOREIGN KEY ("accepted_user_uid") REFERENCES "organization_user"("uid") ON DELETE SET NULL ON UPDATE CASCADE;

