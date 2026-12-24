CREATE TYPE "PatientAddressType" AS ENUM ('SHIPPING', 'BILLING', 'HOME', 'OTHER');

CREATE TABLE "patient" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "dob" TIMESTAMP(3),
    "sex" TEXT,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "patient_address" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "central_account_uid" TEXT NOT NULL,
    "organization_uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "patient_uid" TEXT NOT NULL,
    "address_type" "PatientAddressType" NOT NULL DEFAULT 'SHIPPING',
    "address_line_1" TEXT NOT NULL,
    "address_line_2" TEXT,
    "city" TEXT NOT NULL,
    "state" TEXT,
    "postal_code" TEXT,
    "country_code" TEXT NOT NULL DEFAULT 'US',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" INTEGER,
    "created_by_user_type" "CreatedByUserType",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patient_address_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "patient_uid_key" ON "patient"("uid");
CREATE INDEX "patient_central_account_uid_idx" ON "patient"("central_account_uid");
CREATE INDEX "patient_organization_uid_idx" ON "patient"("organization_uid");
CREATE INDEX "patient_center_uid_idx" ON "patient"("center_uid");
CREATE INDEX "patient_status_idx" ON "patient"("status");
CREATE INDEX "patient_email_idx" ON "patient"("email");
CREATE UNIQUE INDEX "patient_uid_center_uid_key" ON "patient"("uid", "center_uid");
CREATE UNIQUE INDEX "patient_uid_central_account_uid_organization_uid_center_uid_key"
    ON "patient"("uid", "central_account_uid", "organization_uid", "center_uid");

CREATE UNIQUE INDEX "patient_address_uid_key" ON "patient_address"("uid");
CREATE INDEX "patient_address_central_account_uid_idx" ON "patient_address"("central_account_uid");
CREATE INDEX "patient_address_organization_uid_idx" ON "patient_address"("organization_uid");
CREATE INDEX "patient_address_center_uid_idx" ON "patient_address"("center_uid");
CREATE INDEX "patient_address_patient_uid_idx" ON "patient_address"("patient_uid");
CREATE INDEX "patient_address_patient_uid_address_type_idx"
    ON "patient_address"("patient_uid", "address_type");
CREATE INDEX "patient_address_status_idx" ON "patient_address"("status");

ALTER TABLE "patient"
    ADD CONSTRAINT "patient_central_account_uid_fkey"
    FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "patient"
    ADD CONSTRAINT "patient_organization_uid_central_account_uid_fkey"
    FOREIGN KEY ("organization_uid", "central_account_uid")
    REFERENCES "organization"("uid", "central_account_uid")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "patient"
    ADD CONSTRAINT "patient_center_uid_organization_uid_central_account_uid_fkey"
    FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid")
    REFERENCES "center"("uid", "organization_uid", "central_account_uid")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "patient_address"
    ADD CONSTRAINT "patient_address_central_account_uid_fkey"
    FOREIGN KEY ("central_account_uid") REFERENCES "central_account"("uid")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "patient_address"
    ADD CONSTRAINT "patient_address_organization_uid_central_account_uid_fkey"
    FOREIGN KEY ("organization_uid", "central_account_uid")
    REFERENCES "organization"("uid", "central_account_uid")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "patient_address"
    ADD CONSTRAINT "patient_address_center_uid_organization_uid_central_accoun_fkey"
    FOREIGN KEY ("center_uid", "organization_uid", "central_account_uid")
    REFERENCES "center"("uid", "organization_uid", "central_account_uid")
    ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "patient_address"
    ADD CONSTRAINT "patient_address_patient_uid_center_uid_fkey"
    FOREIGN KEY ("patient_uid", "center_uid")
    REFERENCES "patient"("uid", "center_uid")
    ON DELETE CASCADE ON UPDATE CASCADE;
