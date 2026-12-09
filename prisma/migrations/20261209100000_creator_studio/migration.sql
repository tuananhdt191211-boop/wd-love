-- CreateEnum
CREATE TYPE "CreatorRole" AS ENUM ('PHOTOGRAPHER', 'ARTIST');

-- CreateEnum
CREATE TYPE "AlbumVisibility" AS ENUM ('PUBLIC', 'PASSCODE', 'PRIVATE');

-- CreateTable
CREATE TABLE "CreatorProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "role" "CreatorRole" NOT NULL DEFAULT 'PHOTOGRAPHER',
    "bio" TEXT,
    "contactZalo" TEXT,
    "avatarKey" TEXT,
    "coverKey" TEXT,
    "watermarkKey" TEXT,
    "specialties" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "storageBytes" BIGINT NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreatorProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioAlbum" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "visibility" "AlbumVisibility" NOT NULL DEFAULT 'PRIVATE',
    "passcodeHash" TEXT,
    "watermarkPreview" BOOLEAN NOT NULL DEFAULT true,
    "allowProofing" BOOLEAN NOT NULL DEFAULT false,
    "allowDownload" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioAlbum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioMedia" (
    "id" TEXT NOT NULL,
    "albumId" TEXT NOT NULL,
    "thumbKey" TEXT NOT NULL,
    "previewKey" TEXT NOT NULL,
    "originalKey" TEXT,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "caption" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "showOnFeed" BOOLEAN NOT NULL DEFAULT true,
    "likeCount" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioMedia_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioFollow" (
    "followerId" TEXT NOT NULL,
    "followingProfileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioFollow_pkey" PRIMARY KEY ("followerId","followingProfileId")
);

-- CreateTable
CREATE TABLE "StudioLike" (
    "id" TEXT NOT NULL,
    "mediaId" TEXT NOT NULL,
    "userId" TEXT,
    "visitorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudioLike_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CreatorProfile_userId_key" ON "CreatorProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CreatorProfile_username_key" ON "CreatorProfile"("username");

-- CreateIndex
CREATE INDEX "CreatorProfile_isPublic_role_idx" ON "CreatorProfile"("isPublic", "role");

-- CreateIndex
CREATE INDEX "StudioAlbum_profileId_visibility_idx" ON "StudioAlbum"("profileId", "visibility");

-- CreateIndex
CREATE UNIQUE INDEX "StudioAlbum_profileId_slug_key" ON "StudioAlbum"("profileId", "slug");

-- CreateIndex
CREATE INDEX "StudioMedia_albumId_sortOrder_idx" ON "StudioMedia"("albumId", "sortOrder");

-- CreateIndex
CREATE INDEX "StudioMedia_showOnFeed_createdAt_idx" ON "StudioMedia"("showOnFeed", "createdAt");

-- CreateIndex
CREATE INDEX "StudioMedia_showOnFeed_likeCount_idx" ON "StudioMedia"("showOnFeed", "likeCount");

-- CreateIndex
CREATE INDEX "StudioFollow_followingProfileId_idx" ON "StudioFollow"("followingProfileId");

-- CreateIndex
CREATE INDEX "StudioLike_mediaId_idx" ON "StudioLike"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "StudioLike_mediaId_userId_key" ON "StudioLike"("mediaId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "StudioLike_mediaId_visitorId_key" ON "StudioLike"("mediaId", "visitorId");

-- AddForeignKey
ALTER TABLE "CreatorProfile" ADD CONSTRAINT "CreatorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioAlbum" ADD CONSTRAINT "StudioAlbum_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioMedia" ADD CONSTRAINT "StudioMedia_albumId_fkey" FOREIGN KEY ("albumId") REFERENCES "StudioAlbum"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioFollow" ADD CONSTRAINT "StudioFollow_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioFollow" ADD CONSTRAINT "StudioFollow_followingProfileId_fkey" FOREIGN KEY ("followingProfileId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioLike" ADD CONSTRAINT "StudioLike_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "StudioMedia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudioLike" ADD CONSTRAINT "StudioLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

