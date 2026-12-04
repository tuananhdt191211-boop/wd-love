-- AlterTable
ALTER TABLE "Wedding" ADD COLUMN     "eventSide" TEXT NOT NULL DEFAULT 'both',
ADD COLUMN     "extraEvents" JSONB NOT NULL DEFAULT '[]';
