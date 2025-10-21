-- CreateTable
CREATE TABLE "public"."ChannelCategory" (
    "id" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "channelCategoryId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "path" TEXT,
    "leaf" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "syncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChannelCategory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChannelCategory_channel_parentId_idx" ON "public"."ChannelCategory"("channel", "parentId");

-- CreateIndex
CREATE UNIQUE INDEX "ChannelCategory_channel_channelCategoryId_key" ON "public"."ChannelCategory"("channel", "channelCategoryId");
