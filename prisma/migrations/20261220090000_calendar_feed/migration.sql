-- AlterTable
ALTER TABLE "CreatorProfile" ADD COLUMN "calendarToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "CreatorProfile_calendarToken_key" ON "CreatorProfile"("calendarToken");
