# iCutz Monorepo

Production-oriented workspace for **iCutz** (iOS & Android Mobile App, Web Admin Operations Panel, and NestJS + PostgreSQL Backend API).

## Structure

- `apps/mobile` — Expo SDK 58 (React Native, TypeScript, Expo Router, NativeWind) for Client & Barber roles
- `apps/admin` — Next.js 16 (App Router, TypeScript, Tailwind CSS) for restricted Admin Operations
- `apps/api` — NestJS 12 + Prisma (PostgreSQL `btree_gist` slot-lock exclusion) + Redis/BullMQ
- `packages/shared` — Shared booking state machine, kobo-accurate financial & cancellation rules, Zod schemas, and design tokens

## Quick Start

```bash
pnpm install
pnpm --filter @icutz/shared build
```

### Run Mobile App (iOS & Android via Expo Go)
```bash
pnpm mobile
```

### Run Web Admin Panel
```bash
pnpm admin
```

### Run Backend API
1. Copy `apps/api/.env.example` to `apps/api/.env` and set `DATABASE_URL` and `REDIS_URL`.
2. Generate client and apply schema + exclusion constraint migration:
   ```bash
   pnpm --filter @icutz/api prisma:generate
   pnpm --filter @icutz/api exec prisma migrate deploy
   pnpm --filter @icutz/api exec tsx prisma/seed.ts
   pnpm api
   ```

## Verification

```bash
pnpm test
pnpm typecheck
```
