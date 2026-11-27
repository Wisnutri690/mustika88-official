-- AlterTable: menambahkan tracking status baca notifikasi lead untuk Admin Notification Log
ALTER TABLE "LeadNotification"
ADD COLUMN "isRead" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "readAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "LeadNotification_isRead_idx" ON "LeadNotification"("isRead");
