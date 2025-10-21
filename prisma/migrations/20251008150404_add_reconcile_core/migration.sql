-- AlterTable
ALTER TABLE "public"."ProductChannelLink" ADD COLUMN     "lastPrice" DOUBLE PRECISION,
ADD COLUMN     "lastRemoteStatus" TEXT,
ADD COLUMN     "lastStock" INTEGER;

-- CreateTable
CREATE TABLE "public"."ChannelStatusLog" (
    "id" TEXT NOT NULL,
    "productId" TEXT,
    "channel" TEXT NOT NULL,
    "remoteProductId" TEXT,
    "remoteOfferId" TEXT,
    "status" TEXT,
    "price" DOUBLE PRECISION,
    "stock" INTEGER,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawJson" JSONB,

    CONSTRAINT "ChannelStatusLog_pkey" PRIMARY KEY ("id")
);
