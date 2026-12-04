-- Trạm phát nhạc: kho nhạc (Track), danh sách phát của thiệp (WeddingTrack), yêu cầu bài hát (SongRequest).
-- Nhạc nền cũ (Wedding.musicKey) được chuyển thành bài đầu tiên trong danh sách phát trước khi bỏ cột.

-- AlterTable
ALTER TABLE "Wedding" ADD COLUMN "songRequests" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "Track" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "artist" TEXT,
    "category" TEXT,
    "storageKey" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "weddingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Track_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeddingTrack" (
    "weddingId" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "WeddingTrack_pkey" PRIMARY KEY ("weddingId","trackId")
);

-- CreateTable
CREATE TABLE "SongRequest" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "song" TEXT NOT NULL,
    "message" TEXT,
    "played" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SongRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Track_storageKey_key" ON "Track"("storageKey");

-- CreateIndex
CREATE INDEX "Track_weddingId_idx" ON "Track"("weddingId");

-- CreateIndex
CREATE INDEX "WeddingTrack_trackId_idx" ON "WeddingTrack"("trackId");

-- CreateIndex
CREATE INDEX "SongRequest_weddingId_createdAt_idx" ON "SongRequest"("weddingId", "createdAt");

-- AddForeignKey
ALTER TABLE "Track" ADD CONSTRAINT "Track_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeddingTrack" ADD CONSTRAINT "WeddingTrack_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeddingTrack" ADD CONSTRAINT "WeddingTrack_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SongRequest" ADD CONSTRAINT "SongRequest_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Chuyển nhạc nền cũ thành nhạc riêng của thiệp + đưa vào danh sách phát (id dùng gen_random_uuid, chỉ cần duy nhất)
INSERT INTO "Track" ("id", "title", "storageKey", "sizeBytes", "weddingId")
SELECT gen_random_uuid()::text, 'Nhạc nền', "musicKey", 0, "id" FROM "Wedding" WHERE "musicKey" IS NOT NULL;

INSERT INTO "WeddingTrack" ("weddingId", "trackId", "sortOrder")
SELECT "weddingId", "id", 0 FROM "Track" WHERE "weddingId" IS NOT NULL;

-- AlterTable
ALTER TABLE "Wedding" DROP COLUMN "musicKey";
