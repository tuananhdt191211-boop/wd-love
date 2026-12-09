-- AlterTable
ALTER TABLE "StudioAlbum" ADD COLUMN     "unlockPriceVnd" INTEGER;

-- AlterTable
ALTER TABLE "StudioMedia" ADD COLUMN     "fileName" TEXT;

-- CreateTable
CREATE TABLE "StudioPick" (
    "id" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "guestName" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioPick_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioComment" (
    "id" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "hiddenAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioSave" (
    "userId" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioSave_pkey" PRIMARY KEY ("userId","mediaId")
);

-- CreateTable
CREATE TABLE "StudioOrder" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "albumId" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "paidAmount" INTEGER,
    "paidAt" TIMESTAMP(3),
    "bankRef" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudioPick_mediaId_idx" ON "StudioPick"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "StudioPick_mediaId_visitorId_key" ON "StudioPick"("mediaId", "visitorId");

-- CreateIndex
CREATE INDEX "StudioComment_mediaId_createdAt_idx" ON "StudioComment"("mediaId", "createdAt");

-- CreateIndex
CREATE INDEX "StudioSave_userId_createdAt_idx" ON "StudioSave"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StudioOrder_code_key" ON "StudioOrder"("code");

-- CreateIndex
CREATE UNIQUE INDEX "StudioOrder_bankRef_key" ON "StudioOrder"("bankRef");

-- CreateIndex
CREATE INDEX "StudioOrder_albumId_visitorId_status_idx" ON "StudioOrder"("albumId", "visitorId", "status");

-- CreateIndex
CREATE INDEX "StudioOrder_status_createdAt_idx" ON "StudioOrder"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "StudioPick" ADD CONSTRAINT "StudioPick_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "StudioMedia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioComment" ADD CONSTRAINT "StudioComment_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "StudioMedia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioComment" ADD CONSTRAINT "StudioComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioSave" ADD CONSTRAINT "StudioSave_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioSave" ADD CONSTRAINT "StudioSave_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "StudioMedia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioOrder" ADD CONSTRAINT "StudioOrder_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "StudioAlbum"("id") ON DELETE CASCADE ON UPDATE CASCADE;

