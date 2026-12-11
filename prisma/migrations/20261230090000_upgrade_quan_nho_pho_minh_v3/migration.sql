-- AlterTable
ALTER TABLE "GameCookSlot" ADD COLUMN     "queuedRecipeId" TEXT;

-- AlterTable
ALTER TABLE "GameRestaurant" ADD COLUMN     "achievements" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "dailyStallBought" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "dailyStallDate" TEXT,
ADD COLUMN     "decorScore" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "dishOfDayDate" TEXT,
ADD COLUMN     "dishOfDayId" TEXT,
ADD COLUMN     "hireEarnings" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "layoutPresets" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "questClaimed" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "questDate" TEXT,
ADD COLUMN     "questProgress" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "queuedRecipes" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "stats" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "tutorialStep" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "GameGuestbook" (
    "id" TEXT NOT NULL,
    "hostRestaurantId" TEXT NOT NULL,
    "authorRestaurantId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameGuestbook_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameGuestbook_hostRestaurantId_createdAt_idx" ON "GameGuestbook"("hostRestaurantId", "createdAt");

-- CreateIndex
CREATE INDEX "GameGuestbook_authorRestaurantId_createdAt_idx" ON "GameGuestbook"("authorRestaurantId", "createdAt");

-- CreateIndex
CREATE INDEX "GameRestaurant_popularity_idx" ON "GameRestaurant"("popularity");

-- CreateIndex
CREATE INDEX "GameRestaurant_decorScore_idx" ON "GameRestaurant"("decorScore");

-- AddForeignKey
ALTER TABLE "GameGuestbook" ADD CONSTRAINT "GameGuestbook_hostRestaurantId_fkey" FOREIGN KEY ("hostRestaurantId") REFERENCES "GameRestaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameGuestbook" ADD CONSTRAINT "GameGuestbook_authorRestaurantId_fkey" FOREIGN KEY ("authorRestaurantId") REFERENCES "GameRestaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
