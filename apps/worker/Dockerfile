# syntax=docker/dockerfile:1
#
# Worker Pengingat Pajak & Servis.
# Build dari AKAR monorepo (bukan dari apps/worker):
#
#   docker build -f apps/worker/Dockerfile -t garage-worker .
#   docker run --rm --env-file apps/worker/.env -p 8080:8080 garage-worker
#
# Di Render/Fly.io/VPS: build context = akar repo, Dockerfile = apps/worker/Dockerfile.
# Koyeb kini berbayar (paket Free/Starter dihentikan) — lihat docs/deploy-worker.md.

FROM node:22-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@12.14.0 --activate
WORKDIR /app

# Tahap dependensi: hanya paket worker dan dependensi workspace-nya.
# tsx adalah devDependency tetapi dipakai saat runtime (menjalankan TypeScript
# langsung), jadi tahap ini sengaja tidak memakai NODE_ENV=production.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/worker/package.json apps/worker/
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter worker...

# Tahap runtime: kode sumber + node_modules hasil tahap deps.
FROM base AS runtime
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/worker/node_modules ./apps/worker/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/shared ./packages/shared
COPY apps/worker ./apps/worker

WORKDIR /app/apps/worker

# PORT wajib diisi platform (Koyeb/Render). Server /health mendengarkan di sini.
EXPOSE 8080

# Tanpa HEALTHCHECK: /health sengaja 503 selama WhatsApp belum terhubung,
# sehingga platform akan me-restart container terus-menerus. Health check
# dilakukan oleh cron-job.org (ARCHITECTURE.md bagian 15).
USER node
CMD ["./node_modules/.bin/tsx", "src/index.ts"]
