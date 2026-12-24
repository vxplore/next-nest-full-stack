-- AlterTable
ALTER TABLE "country" ADD COLUMN     "capital" TEXT,
ADD COLUMN     "currency_code" TEXT,
ADD COLUMN     "iso2_code" TEXT,
ADD COLUMN     "iso3_code" TEXT,
ADD COLUMN     "phone_code" TEXT;

-- CreateTable
CREATE TABLE "country_timezone" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "country_id" INTEGER NOT NULL,
    "timezone" VARCHAR(100) NOT NULL,
    "timezone_label" VARCHAR(150),
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "status" "Status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "country_timezone_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "country_timezone_uid_key" ON "country_timezone"("uid");

-- CreateIndex
CREATE INDEX "country_timezone_country_id_idx" ON "country_timezone"("country_id");

-- CreateIndex
CREATE INDEX "country_timezone_status_idx" ON "country_timezone"("status");

-- CreateIndex
CREATE UNIQUE INDEX "country_timezone_country_id_timezone_key" ON "country_timezone"("country_id", "timezone");

-- CreateIndex
CREATE INDEX "country_status_idx" ON "country"("status");

-- AddForeignKey
ALTER TABLE "country_timezone" ADD CONSTRAINT "country_timezone_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "country"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
