ALTER TABLE "center" ADD COLUMN "code" TEXT;

CREATE UNIQUE INDEX "center_code_key" ON "center"("code");

CREATE TABLE "center_branding" (
    "id" SERIAL NOT NULL,
    "uid" TEXT NOT NULL,
    "center_uid" TEXT NOT NULL,
    "logo_path" TEXT,
    "icon_path" TEXT,
    "website_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "center_branding_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "center_branding_uid_key" ON "center_branding"("uid");
CREATE UNIQUE INDEX "center_branding_center_uid_key" ON "center_branding"("center_uid");

ALTER TABLE "center_branding" ADD CONSTRAINT "center_branding_center_uid_fkey"
    FOREIGN KEY ("center_uid") REFERENCES "center"("uid") ON DELETE CASCADE ON UPDATE CASCADE;
