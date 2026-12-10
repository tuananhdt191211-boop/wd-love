-- CreateTable
CREATE TABLE "StudioAlbumVideo" (
    "id" TEXT NOT NULL,
    "albumId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "startSec" INTEGER NOT NULL DEFAULT 0,
    "title" TEXT,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioAlbumVideo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudioAlbumVideo_albumId_sortOrder_idx" ON "StudioAlbumVideo"("albumId", "sortOrder");

-- AddForeignKey
ALTER TABLE "StudioAlbumVideo" ADD CONSTRAINT "StudioAlbumVideo_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "StudioAlbum"("id") ON DELETE CASCADE ON UPDATE CASCADE;
