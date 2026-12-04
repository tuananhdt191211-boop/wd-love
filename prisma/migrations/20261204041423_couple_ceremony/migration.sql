-- AlterTable
ALTER TABLE "Wedding" ADD COLUMN     "bridePhotoId" TEXT,
ADD COLUMN     "coupleStory" TEXT,
ADD COLUMN     "dressColors" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "eventTitle" TEXT NOT NULL DEFAULT 'Lễ Thành Hôn',
ADD COLUMN     "groomPhotoId" TEXT;
