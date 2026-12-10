-- AlterTable
ALTER TABLE "StudioMedia" ADD COLUMN     "sourceId" TEXT;

-- CreateIndex
CREATE INDEX "StudioMedia_albumId_sourceId_idx" ON "StudioMedia"("albumId", "sourceId");
