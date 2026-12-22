-- Installation price by postcode: the local price + the covered postcode districts.
CREATE TABLE "InstallationPricing" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "localPrice" DECIMAL(10,2) NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstallationPricing_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InstallationArea" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "districts" TEXT[],
    "note" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstallationArea_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "InstallationArea_name_key" ON "InstallationArea"("name");
