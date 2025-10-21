-- AlterTable
ALTER TABLE "public"."Job" ADD COLUMN     "deadAt" TIMESTAMP(3),
ADD COLUMN     "deadReason" TEXT,
ADD COLUMN     "lastDurationMs" INTEGER,
ADD COLUMN     "nextRunAt" TIMESTAMP(3),
ADD COLUMN     "timeoutSec" INTEGER NOT NULL DEFAULT 30;
