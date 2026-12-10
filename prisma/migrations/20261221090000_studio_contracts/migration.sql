-- CreateEnum
CREATE TYPE "ContractStatus" AS ENUM ('DRAFT', 'SENT', 'SIGNED', 'CANCELLED');

-- AlterTable
ALTER TABLE "CreatorProfile" ADD COLUMN     "bankAccountName" TEXT,
ADD COLUMN     "bankAccountNo" TEXT,
ADD COLUMN     "bankBin" TEXT,
ADD COLUMN     "contractAddress" TEXT,
ADD COLUMN     "contractPhone" TEXT,
ADD COLUMN     "contractTerms" TEXT;

-- CreateTable
CREATE TABLE "StudioPackage" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priceVnd" INTEGER NOT NULL,
    "details" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioContract" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "bookingId" TEXT,
    "token" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "status" "ContractStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "clientPhone" TEXT,
    "clientEmail" TEXT,
    "clientAddress" TEXT,
    "workDate" TIMESTAMP(3),
    "workDateText" TEXT,
    "location" TEXT,
    "items" JSONB NOT NULL,
    "discountVnd" INTEGER NOT NULL DEFAULT 0,
    "totalVnd" INTEGER NOT NULL,
    "terms" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "viewedAt" TIMESTAMP(3),
    "signedName" TEXT,
    "signedAt" TIMESTAMP(3),
    "signature" TEXT,
    "signedIp" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioContract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioPayment" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amountVnd" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "StudioPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudioPackage_profileId_sortOrder_idx" ON "StudioPackage"("profileId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "StudioContract_bookingId_key" ON "StudioContract"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "StudioContract_token_key" ON "StudioContract"("token");

-- CreateIndex
CREATE INDEX "StudioContract_profileId_createdAt_idx" ON "StudioContract"("profileId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "StudioContract_profileId_number_key" ON "StudioContract"("profileId", "number");

-- CreateIndex
CREATE INDEX "StudioPayment_contractId_sortOrder_idx" ON "StudioPayment"("contractId", "sortOrder");

-- AddForeignKey
ALTER TABLE "StudioPackage" ADD CONSTRAINT "StudioPackage_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioContract" ADD CONSTRAINT "StudioContract_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioContract" ADD CONSTRAINT "StudioContract_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "StudioBooking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioPayment" ADD CONSTRAINT "StudioPayment_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "StudioContract"("id") ON DELETE CASCADE ON UPDATE CASCADE;
