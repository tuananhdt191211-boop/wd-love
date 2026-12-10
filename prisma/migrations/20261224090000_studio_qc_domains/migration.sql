-- AlterTable
ALTER TABLE "StudioMedia" ADD COLUMN     "hiddenAt" TIMESTAMP(3),
ADD COLUMN     "qcFlags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "StudioDomain" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "checkedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioDomain_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StudioDomain_profileId_key" ON "StudioDomain"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "StudioDomain_host_key" ON "StudioDomain"("host");

-- AddForeignKey
ALTER TABLE "StudioDomain" ADD CONSTRAINT "StudioDomain_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
