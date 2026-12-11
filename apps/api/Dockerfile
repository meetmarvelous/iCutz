FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# Copy workspace manifests
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/api/package.json ./apps/api/

RUN pnpm install --frozen-lockfile --filter @icutz/shared --filter @icutz/api

# Copy source files
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN pnpm --filter @icutz/shared build \
  && pnpm --filter @icutz/api prisma:generate \
  && pnpm --filter @icutz/api build

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["node", "apps/api/dist/main.js"]
