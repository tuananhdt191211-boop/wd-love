-- Bản dịch bằng AI, lưu lại để không gọi AI lần nữa
CREATE TABLE "AiTranslation" (
    "key" TEXT NOT NULL,
    "fields" JSONB NOT NULL,
    "model" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiTranslation_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "AiTranslation_createdAt_idx" ON "AiTranslation"("createdAt");
