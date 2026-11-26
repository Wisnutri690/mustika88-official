-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN');

-- CreateEnum
CREATE TYPE "VehicleCategory" AS ENUM ('MOBIL_KELUARGA', 'SUV', 'MPV', 'PICKUP', 'NIAGA_RINGAN', 'TRUK', 'DUMP_TRUCK');

-- CreateEnum
CREATE TYPE "VehicleCondition" AS ENUM ('NEW', 'USED');

-- CreateEnum
CREATE TYPE "VehicleStatus" AS ENUM ('DRAFT', 'AVAILABLE', 'BOOKING', 'SOLD');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('IMAGE', 'VIDEO');

-- CreateEnum
CREATE TYPE "MarketingStatus" AS ENUM ('ACTIVE', 'OFFLINE', 'ON_LEAVE');

-- CreateEnum
CREATE TYPE "SaleStatus" AS ENUM ('COMPLETED');

-- CreateEnum
CREATE TYPE "AssignmentType" AS ENUM ('AUTO_ROUND_ROBIN', 'MANUAL_SELECTION');

-- CreateEnum
CREATE TYPE "LeadSource" AS ENUM ('WEBSITE_CATALOG', 'WEBSITE_DETAIL', 'FLOATING_WA', 'HERMES_INBOUND');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENT', 'DELIVERED', 'FAILED');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "CleanupReason" AS ENUM ('UPLOAD_ROLLBACK', 'MEDIA_DELETED', 'VEHICLE_DELETED', 'ORPHAN_RECONCILIATION');

-- CreateEnum
CREATE TYPE "CleanupStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "WebhookProcessingStatus" AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED');

-- CreateTable
CREATE TABLE "Admin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsiteSetting" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "companyName" TEXT NOT NULL,
    "companyDescription" TEXT NOT NULL,
    "companyLogoUrl" TEXT,
    "officialWhatsappNumber" TEXT NOT NULL,
    "showroomAddress" TEXT NOT NULL,
    "googleMapsUrl" TEXT,
    "googleMapsEmbedUrl" TEXT,
    "operatingHours" JSONB NOT NULL,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "websiteConfig" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsiteSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "category" "VehicleCategory" NOT NULL,
    "condition" "VehicleCondition" NOT NULL,
    "catalogPrice" DECIMAL(15,0) NOT NULL,
    "status" "VehicleStatus" NOT NULL DEFAULT 'DRAFT',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "transmission" TEXT,
    "fuelType" TEXT,
    "mileage" INTEGER,
    "color" TEXT,
    "engineCapacity" TEXT,
    "description" TEXT,
    "specifications" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleMedia" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "type" "MediaType" NOT NULL,
    "url" TEXT NOT NULL,
    "storagePath" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Marketing" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "photoUrl" TEXT,
    "bio" TEXT,
    "status" "MarketingStatus" NOT NULL DEFAULT 'ACTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Marketing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoundRobinState" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "lastMarketingId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoundRobinState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SalesRecord" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "marketingId" TEXT,
    "closedByAdminId" TEXT,
    "vehicleNameSnapshot" TEXT NOT NULL,
    "vehicleBrandSnapshot" TEXT NOT NULL,
    "vehicleModelSnapshot" TEXT NOT NULL,
    "vehicleYearSnapshot" INTEGER NOT NULL,
    "marketingNameSnapshot" TEXT NOT NULL,
    "catalogPriceSnapshot" DECIMAL(15,0) NOT NULL,
    "actualSellingPrice" DECIMAL(15,0) NOT NULL,
    "negotiationDiff" DECIMAL(15,0) NOT NULL,
    "status" "SaleStatus" NOT NULL DEFAULT 'COMPLETED',
    "buyerName" TEXT,
    "paymentMethod" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SalesRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailySequence" (
    "dateKey" TEXT NOT NULL,
    "lastSeq" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailySequence_pkey" PRIMARY KEY ("dateKey")
);

-- CreateTable
CREATE TABLE "LeadNotification" (
    "id" TEXT NOT NULL,
    "leadCode" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "vehicleId" TEXT,
    "vehicleNameSnapshot" TEXT,
    "marketingId" TEXT,
    "marketingNameSnapshot" TEXT,
    "assignmentType" "AssignmentType" NOT NULL,
    "leadSource" "LeadSource" NOT NULL,
    "notificationStatus" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LeadNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HermesOutbox" (
    "id" TEXT NOT NULL,
    "leadNotificationId" TEXT NOT NULL,
    "leadCode" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 5,
    "nextRetryAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HermesOutbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StorageCleanupJob" (
    "id" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "reason" "CleanupReason" NOT NULL,
    "status" "CleanupStatus" NOT NULL DEFAULT 'PENDING',
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 5,
    "nextRetryAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorageCleanupJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebhookEventLog" (
    "id" TEXT NOT NULL,
    "externalEventId" TEXT,
    "eventType" TEXT NOT NULL,
    "metadataPayload" JSONB NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "processingStatus" "WebhookProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "lockedAt" TIMESTAMP(3),
    "claimToken" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "maxRetries" INTEGER NOT NULL DEFAULT 5,
    "nextRetryAt" TIMESTAMP(3),
    "lastError" TEXT,
    "leadNotificationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebhookEventLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorName" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "beforeData" JSONB,
    "afterData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Admin_email_key" ON "Admin"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Vehicle_slug_key" ON "Vehicle"("slug");

-- CreateIndex
CREATE INDEX "Vehicle_status_isArchived_idx" ON "Vehicle"("status", "isArchived");

-- CreateIndex
CREATE INDEX "Vehicle_category_idx" ON "Vehicle"("category");

-- CreateIndex
CREATE INDEX "Vehicle_condition_idx" ON "Vehicle"("condition");

-- CreateIndex
CREATE INDEX "Vehicle_isFeatured_idx" ON "Vehicle"("isFeatured");

-- CreateIndex
CREATE INDEX "Vehicle_createdAt_idx" ON "Vehicle"("createdAt");

-- CreateIndex
CREATE INDEX "VehicleMedia_vehicleId_sortOrder_idx" ON "VehicleMedia"("vehicleId", "sortOrder");

-- CreateIndex
CREATE INDEX "Marketing_status_isActive_sortOrder_idx" ON "Marketing"("status", "isActive", "sortOrder");

-- CreateIndex
CREATE INDEX "SalesRecord_vehicleId_idx" ON "SalesRecord"("vehicleId");

-- CreateIndex
CREATE INDEX "SalesRecord_marketingId_idx" ON "SalesRecord"("marketingId");

-- CreateIndex
CREATE INDEX "SalesRecord_createdAt_idx" ON "SalesRecord"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "LeadNotification_leadCode_key" ON "LeadNotification"("leadCode");

-- CreateIndex
CREATE UNIQUE INDEX "LeadNotification_idempotencyKey_key" ON "LeadNotification"("idempotencyKey");

-- CreateIndex
CREATE INDEX "LeadNotification_createdAt_idx" ON "LeadNotification"("createdAt");

-- CreateIndex
CREATE INDEX "LeadNotification_marketingId_idx" ON "LeadNotification"("marketingId");

-- CreateIndex
CREATE INDEX "LeadNotification_vehicleId_idx" ON "LeadNotification"("vehicleId");

-- CreateIndex
CREATE INDEX "LeadNotification_notificationStatus_idx" ON "LeadNotification"("notificationStatus");

-- CreateIndex
CREATE INDEX "HermesOutbox_status_nextRetryAt_idx" ON "HermesOutbox"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "HermesOutbox_status_lockedAt_idx" ON "HermesOutbox"("status", "lockedAt");

-- CreateIndex
CREATE INDEX "HermesOutbox_leadNotificationId_idx" ON "HermesOutbox"("leadNotificationId");

-- CreateIndex
CREATE INDEX "StorageCleanupJob_status_nextRetryAt_idx" ON "StorageCleanupJob"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "StorageCleanupJob_status_lockedAt_idx" ON "StorageCleanupJob"("status", "lockedAt");

-- CreateIndex
CREATE INDEX "StorageCleanupJob_storagePath_idx" ON "StorageCleanupJob"("storagePath");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookEventLog_externalEventId_key" ON "WebhookEventLog"("externalEventId");

-- CreateIndex
CREATE INDEX "WebhookEventLog_processingStatus_lockedAt_idx" ON "WebhookEventLog"("processingStatus", "lockedAt");

-- CreateIndex
CREATE INDEX "WebhookEventLog_processingStatus_nextRetryAt_idx" ON "WebhookEventLog"("processingStatus", "nextRetryAt");

-- CreateIndex
CREATE INDEX "WebhookEventLog_receivedAt_idx" ON "WebhookEventLog"("receivedAt");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- AddForeignKey
ALTER TABLE "VehicleMedia" ADD CONSTRAINT "VehicleMedia_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoundRobinState" ADD CONSTRAINT "RoundRobinState_lastMarketingId_fkey" FOREIGN KEY ("lastMarketingId") REFERENCES "Marketing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesRecord" ADD CONSTRAINT "SalesRecord_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesRecord" ADD CONSTRAINT "SalesRecord_marketingId_fkey" FOREIGN KEY ("marketingId") REFERENCES "Marketing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SalesRecord" ADD CONSTRAINT "SalesRecord_closedByAdminId_fkey" FOREIGN KEY ("closedByAdminId") REFERENCES "Admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadNotification" ADD CONSTRAINT "LeadNotification_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadNotification" ADD CONSTRAINT "LeadNotification_marketingId_fkey" FOREIGN KEY ("marketingId") REFERENCES "Marketing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HermesOutbox" ADD CONSTRAINT "HermesOutbox_leadNotificationId_fkey" FOREIGN KEY ("leadNotificationId") REFERENCES "LeadNotification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WebhookEventLog" ADD CONSTRAINT "WebhookEventLog_leadNotificationId_fkey" FOREIGN KEY ("leadNotificationId") REFERENCES "LeadNotification"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "Admin"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ==========================================
-- REQUIRED PARTIAL UNIQUE INDEXES (PRD 11.2)
-- ==========================================

-- Index 1: Primary Vehicle Image
CREATE UNIQUE INDEX "idx_unique_primary_image_per_vehicle"
ON "VehicleMedia" ("vehicleId")
WHERE "isPrimary" = true
AND "type" = 'IMAGE';

-- Index 2: Active Sale Per Vehicle
CREATE UNIQUE INDEX "idx_unique_active_sale_per_vehicle"
ON "SalesRecord" ("vehicleId")
WHERE "status" = 'COMPLETED';

-- Index 3: Active Storage Cleanup Per Path
CREATE UNIQUE INDEX "idx_unique_active_cleanup_per_path"
ON "StorageCleanupJob" ("storagePath")
WHERE
  "status" IN ('PENDING', 'PROCESSING')
  OR (
    "status" = 'FAILED'
    AND "retryCount" < "maxRetries"
  );
