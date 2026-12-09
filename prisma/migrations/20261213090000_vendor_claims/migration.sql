-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN     "externalPlaceId" TEXT,
ADD COLUMN     "isClaimed" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "sourceUrl" TEXT;

-- CreateTable
CREATE TABLE "VendorClaim" (
    "id" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "ClaimStatus" NOT NULL DEFAULT 'PENDING',
    "contactName" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "roleInBusiness" TEXT NOT NULL,
    "officialUrl" TEXT,
    "proofNote" TEXT,
    "proofKeys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rejectReason" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VendorClaim_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VendorClaim_status_createdAt_idx" ON "VendorClaim"("status", "createdAt");

-- CreateIndex
CREATE INDEX "VendorClaim_vendorId_status_idx" ON "VendorClaim"("vendorId", "status");

-- CreateIndex
CREATE INDEX "VendorClaim_userId_idx" ON "VendorClaim"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Vendor_externalPlaceId_key" ON "Vendor"("externalPlaceId");

-- CreateIndex
CREATE INDEX "Vendor_isClaimed_status_idx" ON "Vendor"("isClaimed", "status");

-- AddForeignKey
ALTER TABLE "VendorClaim" ADD CONSTRAINT "VendorClaim_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorClaim" ADD CONSTRAINT "VendorClaim_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

