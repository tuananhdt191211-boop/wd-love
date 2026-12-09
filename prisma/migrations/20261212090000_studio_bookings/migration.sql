-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('REQUEST', 'CONFIRMED', 'DONE', 'CANCELLED');

-- AlterTable
ALTER TABLE "CreatorProfile" ADD COLUMN     "bookingEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bookingNote" TEXT,
ADD COLUMN     "dailyCapacity" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "StudioBooking" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
    "isBlock" BOOLEAN NOT NULL DEFAULT false,
    "title" TEXT NOT NULL,
    "service" TEXT,
    "clientName" TEXT,
    "clientPhone" TEXT,
    "clientNote" TEXT,
    "location" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "allDay" BOOLEAN NOT NULL DEFAULT false,
    "priceVnd" INTEGER,
    "depositVnd" INTEGER,
    "depositPaid" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "fromGuest" BOOLEAN NOT NULL DEFAULT false,
    "cancelReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioBooking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StudioBooking_profileId_startAt_idx" ON "StudioBooking"("profileId", "startAt");

-- CreateIndex
CREATE INDEX "StudioBooking_profileId_status_idx" ON "StudioBooking"("profileId", "status");

-- AddForeignKey
ALTER TABLE "StudioBooking" ADD CONSTRAINT "StudioBooking_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

