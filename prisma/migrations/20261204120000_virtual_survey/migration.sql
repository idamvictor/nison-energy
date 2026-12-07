-- Virtual home survey (/virtual-survey): answers + private photos.
CREATE TYPE "SurveyStatus" AS ENUM ('Draft', 'Submitted', 'NeedsPhotos', 'Approved');

CREATE TABLE "Survey" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "tokenExpires" TIMESTAMP(3) NOT NULL,
    "status" "SurveyStatus" NOT NULL DEFAULT 'Draft',
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "orderRef" TEXT,
    "orderId" TEXT,
    "charger" TEXT,
    "chargerProductId" TEXT,
    "parking" TEXT,
    "cableRun" TEXT,
    "noGas" BOOLEAN NOT NULL DEFAULT false,
    "mpan" TEXT,
    "postcode" TEXT,
    "address" TEXT,
    "addressLine2" TEXT,
    "city" TEXT,
    "notes" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "submittedAt" TIMESTAMP(3),
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Survey_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SurveyPhoto" (
    "id" TEXT NOT NULL,
    "surveyId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "flagged" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SurveyPhoto_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Survey_tokenHash_key" ON "Survey"("tokenHash");
CREATE INDEX "Survey_status_idx" ON "Survey"("status");
CREATE INDEX "Survey_email_idx" ON "Survey"("email");
CREATE INDEX "Survey_submittedAt_idx" ON "Survey"("submittedAt");
CREATE INDEX "SurveyPhoto_surveyId_idx" ON "SurveyPhoto"("surveyId");

ALTER TABLE "SurveyPhoto" ADD CONSTRAINT "SurveyPhoto_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "Survey"("id") ON DELETE CASCADE ON UPDATE CASCADE;
