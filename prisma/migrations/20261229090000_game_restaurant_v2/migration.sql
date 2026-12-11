-- Mini game v2: nguyên liệu, cấp món, đố vui, bạn bè, chợ đổi, 4 vai nhân viên, bộ chủ đề.

-- GameRestaurant: cột mới + mặc định mới
ALTER TABLE "GameRestaurant" ADD COLUMN     "dailyQuizCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "dailyQuizDate" TEXT,
ADD COLUMN     "dishMastery" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "ingredients" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "weekExp" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "weekKey" TEXT,
ALTER COLUMN "name" SET DEFAULT 'Quán Nhỏ Vui Vẻ',
ALTER COLUMN "coins" SET DEFAULT 1000,
ALTER COLUMN "wallTheme" SET DEFAULT 'viet_classic',
ALTER COLUMN "floorTheme" SET DEFAULT 'viet_classic';

-- Quán cũ: sang bộ chủ đề mới và nhận gói nguyên liệu khởi đầu
UPDATE "GameRestaurant" SET
  "wallTheme" = 'viet_classic',
  "floorTheme" = 'viet_classic',
  "ingredients" = '{"trung":10,"banh_mi":10,"tra":10,"duong":10,"gao":6,"bun_pho":6,"thit_bo":4,"rau_thom":10,"nuoc_mam":6,"ot":6}';

-- GameStaff: màu áo cũ chuyển vào outfit, bỏ speedLevel
ALTER TABLE "GameStaff" ADD COLUMN "outfit" JSONB NOT NULL DEFAULT '{}';
UPDATE "GameStaff" SET "outfit" = jsonb_build_object(
  'hat', CASE WHEN "role" = 'CHEF' THEN 'chef' ELSE 'none' END,
  'shirt', CASE WHEN "role" = 'CHEF' THEN 'apron' ELSE 'vest' END,
  'color', "outfitColor");
ALTER TABLE "GameStaff" DROP COLUMN "outfitColor",
DROP COLUMN "speedLevel";

-- GameVisitLog: đổi sang userId + dayKey (lượt cũ chỉ có giá trị trong ngày, xoá đi)
DROP INDEX "GameVisitLog_visitorRestaurantId_hostRestaurantId_createdAt_idx";
DELETE FROM "GameVisitLog";
ALTER TABLE "GameVisitLog" DROP COLUMN "hostRestaurantId",
DROP COLUMN "rewardCoins",
DROP COLUMN "visitorRestaurantId",
ADD COLUMN     "dayKey" TEXT NOT NULL,
ADD COLUMN     "hostId" TEXT NOT NULL,
ADD COLUMN     "visitorId" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "GameFriend" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "friendId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameFriend_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameTrade" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "offerIng" TEXT NOT NULL,
    "offerQty" INTEGER NOT NULL DEFAULT 1,
    "wantIng" TEXT NOT NULL,
    "wantQty" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameTrade_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "GameFriend_friendId_status_idx" ON "GameFriend"("friendId", "status");
CREATE UNIQUE INDEX "GameFriend_userId_friendId_key" ON "GameFriend"("userId", "friendId");
CREATE INDEX "GameTrade_status_createdAt_idx" ON "GameTrade"("status", "createdAt");
CREATE INDEX "GameTrade_creatorId_status_idx" ON "GameTrade"("creatorId", "status");
CREATE INDEX "GameRestaurant_weekKey_weekExp_idx" ON "GameRestaurant"("weekKey", "weekExp");
CREATE INDEX "GameVisitLog_hostId_dayKey_idx" ON "GameVisitLog"("hostId", "dayKey");
CREATE UNIQUE INDEX "GameVisitLog_visitorId_hostId_action_dayKey_key" ON "GameVisitLog"("visitorId", "hostId", "action", "dayKey");
-- AddForeignKey
ALTER TABLE "GameFriend" ADD CONSTRAINT "GameFriend_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameFriend" ADD CONSTRAINT "GameFriend_friendId_fkey" FOREIGN KEY ("friendId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameTrade" ADD CONSTRAINT "GameTrade_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameVisitLog" ADD CONSTRAINT "GameVisitLog_visitorId_fkey" FOREIGN KEY ("visitorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameVisitLog" ADD CONSTRAINT "GameVisitLog_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

