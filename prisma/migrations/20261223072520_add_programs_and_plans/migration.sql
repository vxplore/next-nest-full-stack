-- CreateEnum
CREATE TYPE "ProgramOwnerType" AS ENUM ('PLATFORM', 'ORGANIZATION');

-- CreateEnum
CREATE TYPE "ProgramStatus" AS ENUM ('DRAFT', 'ACTIVE', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ProgramVersionStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ProgramPlanBillingType" AS ENUM ('ONE_TIME', 'RECURRING');

-- CreateEnum
CREATE TYPE "DurationUnit" AS ENUM ('DAY', 'WEEK', 'MONTH', 'YEAR');

-- CreateTable
CREATE TABLE "program_category" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "owner_type" "ProgramOwnerType" NOT NULL,
    "program_category_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "ProgramStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "program_version" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT,
    "organization_uid" TEXT,
    "program_uid" TEXT NOT NULL,
    "version_no" INTEGER NOT NULL,
    "settings_snapshot" JSONB,
    "status" "ProgramVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "published_at" TIMESTAMP(3),
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "program_version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_program" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "program_version_uid" TEXT NOT NULL,
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_program_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_program_plan" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "center_program_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_program_plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "center_program_plan_version" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "center_program_plan_uid" TEXT NOT NULL,
    "version_no" INTEGER NOT NULL,
    "course_duration_value" INTEGER NOT NULL,
    "course_duration_unit" "DurationUnit" NOT NULL,
    "amount_per_charge" DECIMAL(12,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'USD',
    "billing_type" "ProgramPlanBillingType" NOT NULL,
    "charge_interval_value" INTEGER,
    "charge_interval_unit" "DurationUnit",
    "visible_on_storefront" BOOLEAN NOT NULL DEFAULT true,
    "status" "ProgramVersionStatus" NOT NULL DEFAULT 'DRAFT',
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "created_by" TEXT,
    "created_by_user_type" "CreatedByUserType",
    "updated_by" TEXT,
    "updated_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_program_plan_version_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "program_category_uid_key" ON "program_category"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "program_category_code_key" ON "program_category"("code");

-- CreateIndex
CREATE INDEX "program_category_status_idx" ON "program_category"("status");

-- CreateIndex
CREATE UNIQUE INDEX "program_uid_key" ON "program"("uid");

-- CreateIndex
CREATE INDEX "program_central_account_uid_idx" ON "program"("central_account_uid");

-- CreateIndex
CREATE INDEX "program_organization_uid_idx" ON "program"("organization_uid");

-- CreateIndex
CREATE INDEX "program_program_category_uid_idx" ON "program"("program_category_uid");

-- CreateIndex
CREATE INDEX "program_owner_type_status_idx" ON "program"("owner_type", "status");

-- CreateIndex
CREATE UNIQUE INDEX "program_uid_central_account_uid_organization_uid_key" ON "program"("uid", "central_account_uid", "organization_uid");

-- CreateIndex
CREATE UNIQUE INDEX "program_version_uid_key" ON "program_version"("uid");

-- CreateIndex
CREATE INDEX "program_version_central_account_uid_idx" ON "program_version"("central_account_uid");

-- CreateIndex
CREATE INDEX "program_version_organization_uid_idx" ON "program_version"("organization_uid");

-- CreateIndex
CREATE INDEX "program_version_program_uid_idx" ON "program_version"("program_uid");

-- CreateIndex
CREATE INDEX "program_version_status_idx" ON "program_version"("status");

-- CreateIndex
CREATE UNIQUE INDEX "program_version_program_uid_version_no_key" ON "program_version"("program_uid", "version_no");

-- CreateIndex
CREATE UNIQUE INDEX "center_program_uid_key" ON "center_program"("uid");

-- CreateIndex
CREATE INDEX "center_program_central_account_uid_idx" ON "center_program"("central_account_uid");

-- CreateIndex
CREATE INDEX "center_program_organization_uid_idx" ON "center_program"("organization_uid");

-- CreateIndex
CREATE INDEX "center_program_center_uid_idx" ON "center_program"("center_uid");

-- CreateIndex
CREATE INDEX "center_program_program_version_uid_idx" ON "center_program"("program_version_uid");

-- CreateIndex
CREATE INDEX "center_program_status_idx" ON "center_program"("status");

-- CreateIndex
CREATE UNIQUE INDEX "center_program_uid_center_uid_organization_uid_central_acco_key" ON "center_program"("uid", "center_uid", "organization_uid", "central_account_uid");

-- CreateIndex
CREATE UNIQUE INDEX "center_program_center_uid_program_version_uid_key" ON "center_program"("center_uid", "program_version_uid");

-- CreateIndex
CREATE UNIQUE INDEX "center_program_plan_uid_key" ON "center_program_plan"("uid");

-- CreateIndex
CREATE INDEX "center_program_plan_central_account_uid_idx" ON "center_program_plan"("central_account_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_organization_uid_idx" ON "center_program_plan"("organization_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_center_uid_idx" ON "center_program_plan"("center_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_center_program_uid_idx" ON "center_program_plan"("center_program_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_status_idx" ON "center_program_plan"("status");

-- CreateIndex
CREATE UNIQUE INDEX "center_program_plan_uid_center_program_uid_center_uid_organ_key" ON "center_program_plan"("uid", "center_program_uid", "center_uid", "organization_uid", "central_account_uid");

-- CreateIndex
CREATE UNIQUE INDEX "center_program_plan_version_uid_key" ON "center_program_plan_version"("uid");

-- CreateIndex
CREATE INDEX "center_program_plan_version_central_account_uid_idx" ON "center_program_plan_version"("central_account_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_version_organization_uid_idx" ON "center_program_plan_version"("organization_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_version_center_uid_idx" ON "center_program_plan_version"("center_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_version_center_program_plan_uid_idx" ON "center_program_plan_version"("center_program_plan_uid");

-- CreateIndex
CREATE INDEX "center_program_plan_version_status_visible_on_storefront_idx" ON "center_program_plan_version"("status", "visible_on_storefront");

-- CreateIndex
CREATE INDEX "center_program_plan_version_effective_from_effective_to_idx" ON "center_program_plan_version"("effective_from", "effective_to");

-- CreateIndex
CREATE UNIQUE INDEX "center_program_plan_version_center_program_plan_uid_version_key" ON "center_program_plan_version"("center_program_plan_uid", "version_no");

-- AddForeignKey
ALTER TABLE "program" ADD CONSTRAINT "program_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program" ADD CONSTRAINT "program_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program" ADD CONSTRAINT "program_program_category_uid_fkey" FOREIGN KEY ("program_category_uid") REFERENCES "program_category"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_version" ADD CONSTRAINT "program_version_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_version" ADD CONSTRAINT "program_version_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "program_version" ADD CONSTRAINT "program_version_program_uid_fkey" FOREIGN KEY ("program_uid") REFERENCES "program"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program" ADD CONSTRAINT "center_program_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program" ADD CONSTRAINT "center_program_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program" ADD CONSTRAINT "center_program_center_uid_organization_uid_central_account_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program" ADD CONSTRAINT "center_program_program_version_uid_fkey" FOREIGN KEY ("program_version_uid") REFERENCES "program_version"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan" ADD CONSTRAINT "center_program_plan_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan" ADD CONSTRAINT "center_program_plan_organization_uid_central_account_uid_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan" ADD CONSTRAINT "center_program_plan_center_uid_organization_uid_central_ac_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan" ADD CONSTRAINT "center_program_plan_center_program_uid_center_uid_organiza_fkey" FOREIGN KEY ("center_program_uid", "center_uid", "organization_uid", "central_account_uid") REFERENCES "center_program"("uid", "center_uid", "organization_uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan_version" ADD CONSTRAINT "center_program_plan_version_central_account_uid_fkey" FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan_version" ADD CONSTRAINT "center_program_plan_version_organization_uid_central_accou_fkey" FOREIGN KEY ("organization_uid", "central_account_uid") REFERENCES "organization"("uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan_version" ADD CONSTRAINT "center_program_plan_version_center_uid_organization_uid_ce_fkey" FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid") REFERENCES "center"("uid", "organization_uid", "central_account_uid") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "center_program_plan_version" ADD CONSTRAINT "center_program_plan_version_center_program_plan_uid_fkey" FOREIGN KEY ("center_program_plan_uid") REFERENCES "center_program_plan"("uid") ON DELETE CASCADE ON UPDATE CASCADE;
