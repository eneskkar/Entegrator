-- CreateTable
CREATE TABLE "public"."InternalCategory" (
    "id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentPath" TEXT,
    "leaf" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "deprecatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InternalCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Synonym" (
    "id" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 30,
    "internalCategoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Synonym_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."BannedTerm" (
    "id" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "internalCategoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BannedTerm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HintAttribute" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 3,
    "internalCategoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HintAttribute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."CategoryMap" (
    "id" TEXT NOT NULL,
    "internalCategoryId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "channelCategoryId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CategoryMap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AutoMappingLog" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "xmlCategory" TEXT NOT NULL,
    "normalized" TEXT NOT NULL,
    "decidedPath" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "confidence" TEXT NOT NULL,
    "channel" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AutoMappingLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InternalCategory_path_key" ON "public"."InternalCategory"("path");

-- CreateIndex
CREATE INDEX "Synonym_term_idx" ON "public"."Synonym"("term");

-- CreateIndex
CREATE INDEX "BannedTerm_term_idx" ON "public"."BannedTerm"("term");

-- CreateIndex
CREATE UNIQUE INDEX "CategoryMap_internalCategoryId_channel_key" ON "public"."CategoryMap"("internalCategoryId", "channel");

-- AddForeignKey
ALTER TABLE "public"."Synonym" ADD CONSTRAINT "Synonym_internalCategoryId_fkey" FOREIGN KEY ("internalCategoryId") REFERENCES "public"."InternalCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."BannedTerm" ADD CONSTRAINT "BannedTerm_internalCategoryId_fkey" FOREIGN KEY ("internalCategoryId") REFERENCES "public"."InternalCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."HintAttribute" ADD CONSTRAINT "HintAttribute_internalCategoryId_fkey" FOREIGN KEY ("internalCategoryId") REFERENCES "public"."InternalCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."CategoryMap" ADD CONSTRAINT "CategoryMap_internalCategoryId_fkey" FOREIGN KEY ("internalCategoryId") REFERENCES "public"."InternalCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
