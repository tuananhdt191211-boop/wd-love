-- CreateTable
CREATE TABLE "GameRestaurant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Quán Cơm Nhà Mình',
    "coins" INTEGER NOT NULL DEFAULT 800,
    "exp" INTEGER NOT NULL DEFAULT 0,
    "level" INTEGER NOT NULL DEFAULT 1,
    "popularity" INTEGER NOT NULL DEFAULT 65,
    "gridSize" INTEGER NOT NULL DEFAULT 8,
    "wallTheme" TEXT NOT NULL DEFAULT 'cream_brick',
    "floorTheme" TEXT NOT NULL DEFAULT 'wood_checker',
    "menuIds" TEXT[],
    "layout" JSONB NOT NULL,
    "inventory" JSONB NOT NULL,
    "lastTickAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastDailyAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameRestaurant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameCookSlot" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "stoveUid" TEXT NOT NULL,
    "recipeId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'COOKING',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishAt" TIMESTAMP(3) NOT NULL,
    "servingsLeft" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "GameCookSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameStaff" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "outfitColor" TEXT NOT NULL DEFAULT '#f43f5e',
    "friendUserId" TEXT,
    "energy" INTEGER NOT NULL DEFAULT 100,
    "status" TEXT NOT NULL DEFAULT 'WORKING',
    "speedLevel" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GameStaff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameVisitLog" (
    "id" TEXT NOT NULL,
    "visitorRestaurantId" TEXT NOT NULL,
    "hostRestaurantId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "rewardCoins" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameVisitLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GameRestaurant_userId_key" ON "GameRestaurant"("userId");

-- CreateIndex
CREATE INDEX "GameRestaurant_level_idx" ON "GameRestaurant"("level");

-- CreateIndex
CREATE UNIQUE INDEX "GameCookSlot_restaurantId_stoveUid_key" ON "GameCookSlot"("restaurantId", "stoveUid");

-- CreateIndex
CREATE INDEX "GameStaff_restaurantId_idx" ON "GameStaff"("restaurantId");

-- CreateIndex
CREATE INDEX "GameVisitLog_visitorRestaurantId_hostRestaurantId_createdAt_idx" ON "GameVisitLog"("visitorRestaurantId", "hostRestaurantId", "createdAt");

-- AddForeignKey
ALTER TABLE "GameRestaurant" ADD CONSTRAINT "GameRestaurant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameCookSlot" ADD CONSTRAINT "GameCookSlot_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "GameRestaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameStaff" ADD CONSTRAINT "GameStaff_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "GameRestaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
