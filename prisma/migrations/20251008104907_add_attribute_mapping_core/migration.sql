-- CreateTable
CREATE TABLE "public"."ChannelCategoryAttribute" (
    "id" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "channelCategoryId" TEXT NOT NULL,
    "channelAttrId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT false,
    "type" TEXT,
    "valuesJson" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ChannelCategoryAttribute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AttributeMap" (
    "id" TEXT NOT NULL,
    "internalCategoryId" TEXT NOT NULL,
    "normalizedAttr" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "channelAttrId" TEXT NOT NULL,
    "valueMap" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttributeMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AttributeAlias" (
    "id" TEXT NOT NULL,
    "normalizedAttr" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 10,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AttributeAlias_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ChannelCategoryAttribute_channel_channelCategoryId_idx" ON "public"."ChannelCategoryAttribute"("channel", "channelCategoryId");

-- CreateIndex
CREATE UNIQUE INDEX "ChannelCategoryAttribute_channel_channelCategoryId_channelA_key" ON "public"."ChannelCategoryAttribute"("channel", "channelCategoryId", "channelAttrId");

-- CreateIndex
CREATE UNIQUE INDEX "AttributeMap_internalCategoryId_channel_normalizedAttr_key" ON "public"."AttributeMap"("internalCategoryId", "channel", "normalizedAttr");

-- CreateIndex
CREATE INDEX "AttributeAlias_term_idx" ON "public"."AttributeAlias"("term");

-- AddForeignKey
ALTER TABLE "public"."AttributeMap" ADD CONSTRAINT "AttributeMap_internalCategoryId_fkey" FOREIGN KEY ("internalCategoryId") REFERENCES "public"."InternalCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
