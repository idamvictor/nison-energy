-- Admin "unseen" badges: when someone on the team first opened the record.
ALTER TABLE "Lead" ADD COLUMN "seenAt" TIMESTAMP(3);
ALTER TABLE "Order" ADD COLUMN "seenAt" TIMESTAMP(3);
ALTER TABLE "QuoteDocument" ADD COLUMN "seenAt" TIMESTAMP(3);
ALTER TABLE "Survey" ADD COLUMN "seenAt" TIMESTAMP(3);

CREATE INDEX "Lead_seenAt_idx" ON "Lead"("seenAt");
CREATE INDEX "Order_seenAt_idx" ON "Order"("seenAt");
CREATE INDEX "QuoteDocument_seenAt_idx" ON "QuoteDocument"("seenAt");
CREATE INDEX "Survey_seenAt_idx" ON "Survey"("seenAt");

-- Start sensibly: everything already here counts as seen, except records that
-- still need action (those stay "unseen" so they show in the sidebar).
UPDATE "Lead" SET "seenAt" = NOW() WHERE "status" <> 'New';
UPDATE "Order" SET "seenAt" = NOW() WHERE NOT ("status" = 'Pending' AND "paymentStatus" = 'Paid');
UPDATE "QuoteDocument" SET "seenAt" = NOW() WHERE "status" <> 'Pending';
UPDATE "Survey" SET "seenAt" = NOW() WHERE "status" <> 'Submitted';
