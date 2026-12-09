-- AlterTable
ALTER TABLE "StudioComment" ADD COLUMN     "parentId" TEXT;

-- CreateIndex
CREATE INDEX "StudioComment_parentId_idx" ON "StudioComment"("parentId");

-- AddForeignKey
ALTER TABLE "StudioComment" ADD CONSTRAINT "StudioComment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "StudioComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

