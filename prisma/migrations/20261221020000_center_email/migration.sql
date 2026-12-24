-- Adding a required email requires an empty center table. For an existing
-- database, populate real clinic emails as part of a staged migration first.
ALTER TABLE "center" ADD COLUMN "email" TEXT NOT NULL;
