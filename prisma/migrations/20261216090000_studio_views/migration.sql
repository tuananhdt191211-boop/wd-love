-- AlterTable
ALTER TABLE "StudioAlbum" ADD COLUMN     "viewCount" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "StudioMedia" ADD COLUMN     "viewCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "StudioView" (
    "id" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "albumId" TEXT NOT NULL,
    "mediaId" TEXT,
    "visitorId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioView_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudioView_createdAt_idx" ON "StudioView"("createdAt");

-- CreateIndex
CREATE INDEX "StudioView_albumId_createdAt_idx" ON "StudioView"("albumId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StudioView_target_visitorId_day_key" ON "StudioView"("target", "visitorId", "day");

-- AddForeignKey
ALTER TABLE "StudioView" ADD CONSTRAINT "StudioView_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "StudioAlbum"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioView" ADD CONSTRAINT "StudioView_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "StudioMedia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

