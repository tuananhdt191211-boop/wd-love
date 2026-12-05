# syntax=docker/dockerfile:1
# Ảnh Docker cho production (chạy được cả máy ARM của Oracle Always Free lẫn x86).
# Dùng qua docker-compose.prod.yml; xem DEPLOY.md.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# postinstall chạy `prisma generate`
RUN npm ci

# Tạo/cập nhật bảng database (dịch vụ `migrate` trong compose dùng tầng này)
CMD ["npx", "prisma", "migrate", "deploy"]

FROM deps AS build
COPY . .
# Lúc build, Next dựng sẵn các trang có dữ liệu ("use cache") nên cần đọc được database
ARG DATABASE_URL
ARG SITE_URL
ENV DATABASE_URL=$DATABASE_URL \
    SITE_URL=$SITE_URL \
    SESSION_SECRET=chi-dung-luc-build
RUN npx prisma generate && npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    STORAGE_DIR=/app/storage
# Giữ cả devDependencies: lệnh tạo admin (scripts/create-admin.mjs) và prisma CLI cần chúng
COPY --from=build --chown=node:node /app ./
RUN mkdir -p /app/storage && chown node:node /app/storage
USER node
EXPOSE 3000
CMD ["npm", "run", "start"]
