-- CreateTable
CREATE TABLE "country" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "state" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "country_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "state_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "legal_name" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_location" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "pharmacy_uid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address_line_1" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "country_uid" TEXT NOT NULL,
    "state_uid" TEXT NOT NULL,
    "postal_code" TEXT NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_service_area" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "pharmacy_location_uid" TEXT NOT NULL,
    "state_uid" TEXT NOT NULL,
    "effective_from" TIMESTAMP(3),
    "effective_to" TIMESTAMP(3),
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT NOT NULL,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pharmacy_service_area_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "country_uid_key" ON "country"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "country_code_key" ON "country"("code");

-- CreateIndex
CREATE UNIQUE INDEX "state_uid_key" ON "state"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "state_country_uid_code_key" ON "state"("country_uid", "code");

-- CreateIndex
CREATE UNIQUE INDEX "state_uid_country_uid_key" ON "state"("uid", "country_uid");

-- CreateIndex
CREATE UNIQUE INDEX "pharmacy_uid_key" ON "pharmacy"("uid");

-- CreateIndex
CREATE INDEX "pharmacy_status_idx" ON "pharmacy"("status");

-- CreateIndex
CREATE INDEX "pharmacy_created_by_idx" ON "pharmacy"("created_by");

-- CreateIndex
CREATE INDEX "pharmacy_updated_by_idx" ON "pharmacy"("updated_by");

-- CreateIndex
CREATE UNIQUE INDEX "pharmacy_location_uid_key" ON "pharmacy_location"("uid");

-- CreateIndex
CREATE INDEX "pharmacy_location_pharmacy_uid_idx" ON "pharmacy_location"("pharmacy_uid");

-- CreateIndex
CREATE INDEX "pharmacy_location_country_uid_idx" ON "pharmacy_location"("country_uid");

-- CreateIndex
CREATE INDEX "pharmacy_location_state_uid_country_uid_idx" ON "pharmacy_location"("state_uid", "country_uid");

-- CreateIndex
CREATE INDEX "pharmacy_location_created_by_idx" ON "pharmacy_location"("created_by");

-- CreateIndex
CREATE INDEX "pharmacy_location_updated_by_idx" ON "pharmacy_location"("updated_by");

-- CreateIndex
CREATE UNIQUE INDEX "pharmacy_service_area_uid_key" ON "pharmacy_service_area"("uid");

-- CreateIndex
CREATE INDEX "pharmacy_service_area_pharmacy_location_uid_state_uid_idx" ON "pharmacy_service_area"("pharmacy_location_uid", "state_uid");

-- CreateIndex
CREATE INDEX "pharmacy_service_area_state_uid_idx" ON "pharmacy_service_area"("state_uid");

-- CreateIndex
CREATE INDEX "pharmacy_service_area_created_by_idx" ON "pharmacy_service_area"("created_by");

-- CreateIndex
CREATE INDEX "pharmacy_service_area_updated_by_idx" ON "pharmacy_service_area"("updated_by");

-- AddForeignKey
ALTER TABLE "state" ADD CONSTRAINT "state_country_uid_fkey" FOREIGN KEY ("country_uid") REFERENCES "country"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy" ADD CONSTRAINT "pharmacy_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "admin"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy" ADD CONSTRAINT "pharmacy_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "admin"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_location" ADD CONSTRAINT "pharmacy_location_pharmacy_uid_fkey" FOREIGN KEY ("pharmacy_uid") REFERENCES "pharmacy"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_location" ADD CONSTRAINT "pharmacy_location_country_uid_fkey" FOREIGN KEY ("country_uid") REFERENCES "country"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_location" ADD CONSTRAINT "pharmacy_location_state_uid_country_uid_fkey" FOREIGN KEY ("state_uid", "country_uid") REFERENCES "state"("uid", "country_uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_location" ADD CONSTRAINT "pharmacy_location_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "admin"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_location" ADD CONSTRAINT "pharmacy_location_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "admin"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_service_area" ADD CONSTRAINT "pharmacy_service_area_pharmacy_location_uid_fkey" FOREIGN KEY ("pharmacy_location_uid") REFERENCES "pharmacy_location"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_service_area" ADD CONSTRAINT "pharmacy_service_area_state_uid_fkey" FOREIGN KEY ("state_uid") REFERENCES "state"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_service_area" ADD CONSTRAINT "pharmacy_service_area_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "admin"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_service_area" ADD CONSTRAINT "pharmacy_service_area_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "admin"("uid") ON DELETE RESTRICT ON UPDATE CASCADE;
