-- AlterTable
ALTER TABLE "BlogPost" ADD COLUMN     "aiAssisted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "aiReview" JSONB;

-- AlterTable
ALTER TABLE "VendorClaim" ADD COLUMN     "aiReview" JSONB;

