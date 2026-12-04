-- AlterTable
ALTER TABLE "Wedding" ADD COLUMN     "brideBankAccount" TEXT,
ADD COLUMN     "brideBankBin" TEXT,
ADD COLUMN     "brideBankHolder" TEXT,
ADD COLUMN     "brideFamilyAddress" TEXT,
ADD COLUMN     "brideFather" TEXT,
ADD COLUMN     "brideMother" TEXT,
ADD COLUMN     "dressCode" TEXT,
ADD COLUMN     "groomBankAccount" TEXT,
ADD COLUMN     "groomBankBin" TEXT,
ADD COLUMN     "groomBankHolder" TEXT,
ADD COLUMN     "groomFamilyAddress" TEXT,
ADD COLUMN     "groomFather" TEXT,
ADD COLUMN     "groomMother" TEXT,
ADD COLUMN     "timeline" JSONB NOT NULL DEFAULT '[]';

-- CreateTable
CREATE TABLE "Wish" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "hidden" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Wish_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Wish_weddingId_createdAt_idx" ON "Wish"("weddingId", "createdAt");

-- AddForeignKey
ALTER TABLE "Wish" ADD CONSTRAINT "Wish_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;
