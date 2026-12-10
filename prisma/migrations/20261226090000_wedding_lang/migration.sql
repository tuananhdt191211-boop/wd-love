-- Thiệp tiếng Anh / song ngữ
ALTER TABLE "Wedding" ADD COLUMN "lang" TEXT NOT NULL DEFAULT 'vi';
ALTER TABLE "Wedding" ADD COLUMN "messageEn" TEXT;
ALTER TABLE "Wedding" ADD COLUMN "coupleStoryEn" TEXT;
ALTER TABLE "Wedding" ADD COLUMN "dressCodeEn" TEXT;
ALTER TABLE "Wedding" ADD COLUMN "eventTitleEn" TEXT;
