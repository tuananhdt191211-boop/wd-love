-- AlterTable
ALTER TABLE "StudioAlbum" ADD COLUMN     "pickLimit" INTEGER;

-- AlterTable
ALTER TABLE "StudioPick" ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "StudioPickSubmit" (
    "id" TEXT NOT NULL,
    "albumId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "guestName" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioPickSubmit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StudioPickSubmit_albumId_visitorId_key" ON "StudioPickSubmit"("albumId", "visitorId");

-- AddForeignKey
ALTER TABLE "StudioPickSubmit" ADD CONSTRAINT "StudioPickSubmit_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "StudioAlbum"("id") ON DELETE CASCADE ON UPDATE CASCADE;
