-- CreateTable
CREATE TABLE "public"."RepricingRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "internalCategoryId" TEXT,
    "marginPct" DOUBLE PRECISION NOT NULL DEFAULT 15,
    "roundStep" DOUBLE PRECISION NOT NULL DEFAULT 0.01,
    "minPrice" DOUBLE PRECISION,
    "maxPrice" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RepricingRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RepricingRule_tenantId_channel_internalCategoryId_idx" ON "public"."RepricingRule"("tenantId", "channel", "internalCategoryId");

-- AddForeignKey
ALTER TABLE "public"."RepricingRule" ADD CONSTRAINT "RepricingRule_internalCategoryId_fkey" FOREIGN KEY ("internalCategoryId") REFERENCES "public"."InternalCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
