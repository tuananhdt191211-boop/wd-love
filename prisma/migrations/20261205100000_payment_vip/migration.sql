-- AlterEnum
ALTER TYPE "Plan" ADD VALUE 'VIP';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "bankRef" TEXT,
ADD COLUMN     "paidAmount" INTEGER,
ADD COLUMN     "plan" "Plan" NOT NULL DEFAULT 'PREMIUM';

-- CreateIndex
CREATE UNIQUE INDEX "Order_bankRef_key" ON "Order"("bankRef");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");
