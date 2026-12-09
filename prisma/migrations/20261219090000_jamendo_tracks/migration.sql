-- AlterTable
ALTER TABLE "Track" ADD COLUMN     "coverUrl" TEXT,
ADD COLUMN     "externalUrl" TEXT,
ADD COLUMN     "jamendoId" TEXT,
ADD COLUMN     "licenseUrl" TEXT,
ALTER COLUMN "storageKey" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Track_jamendoId_idx" ON "Track"("jamendoId");

