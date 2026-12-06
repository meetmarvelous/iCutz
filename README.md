# iCutz

**On-demand grooming & barber booking marketplace** — unifying home and salon appointments, escrow-backed payments, barber KYC verification, and platform operations.

---

## Architecture Overview

iCutz is organized as a `pnpm` TypeScript monorepo:

| Package / App | Stack | Purpose |
| :--- | :--- | :--- |
| `apps/mobile` | **Expo SDK 58 · React Native · Expo Router · NativeWind** | Single iOS & Android app for **Clients** (discovery, 6-step booking, check-in PIN, reviews) and **Barbers** (SLA requests, schedule, earnings, KYC). |
| `apps/admin` | **Next.js 16 · App Router · Tailwind CSS v4** | Restricted **Web Admin Panel** for KYC approvals, booking/dispute resolution, service/commission pricing, manual batch payouts, cities, and user access. |
| `apps/api` | **NestJS 12 · Prisma · PostgreSQL · Redis / BullMQ** | Core RBAC API, strict booking state machine, PostgreSQL `btree_gist` double-booking lock, Paystack/Flutterwave webhooks, and SLA/reconciliation workers. |
| `packages/shared` | **TypeScript · Zod** | Shared booking state transitions, integer-kobo financial & cancellation calculations, validation schemas, formatters, and design tokens. |

---

## Core Platform Guarantees

- **Zero Double-Booking:** PostgreSQL `EXCLUDE USING gist` constraint on `(barberId, tstzrange(slotStartAt, slotEndAt))` across active booking states (`PAYMENT_PENDING`, `PENDING_ACCEPTANCE`, `CONFIRMED`, `IN_PROGRESS`), with 10-minute temporary checkout locks.
- **Strict Booking Lifecycle & SLA:** Webhook-verified transitions (`Paystack` primary, `Flutterwave` failover), 30-minute Barber acceptance SLA with automatic refund on expiry/decline, and 4-digit client check-in PIN verification before service starts.
- **Financial & Trust Controls:** Integer-kobo calculations, automated cancellation/no-show splits, 24-hour post-completion payout clearance for manual Admin batch settlements, 3-strike 30-day suspension policy, and rolling rating monitoring.
- **Privacy & Security:** Client home addresses are masked from barbers until `CONFIRMED`; barber government IDs are stored in private object storage and served only to Admins via short-lived signed URLs; Admin account suspension immediately invalidates active sessions via Redis token versioning.

---

## Prerequisites

- **Node.js** `>= 22`
- **pnpm** `>= 10`
- **PostgreSQL** `>= 15` & **Redis** *(required only when running `apps/api` against a live database; `apps/mobile` and `apps/admin` work out of the box in local preview mode)*

---

## Quick Start

```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Build shared domain package
pnpm --filter @icutz/shared build
```

### 1. Mobile App (iOS & Android via Expo Go)

```bash
pnpm mobile
```
- Scan the QR code with **Expo Go** on iOS or Android, or press `w` for web preview.
- Use the **Quick Preview** buttons on the login screen to jump directly into **Client App** or **Barber Studio** during development.

### 2. Web Admin Panel

```bash
pnpm admin
```
- Open `http://localhost:3001` to access Overview, Barber KYC Queue, Bookings & Disputes, Services & Pricing, Payouts Ledger (with CSV export), Cities, and Users.

### 3. Backend API

```bash
# Copy environment template and configure DATABASE_URL, REDIS_URL, and gateway secrets
cp apps/api/.env.example apps/api/.env

# Generate Prisma client, apply migrations (including double-booking exclusion), and seed catalog
pnpm --filter @icutz/api prisma:generate
pnpm --filter @icutz/api exec prisma migrate deploy
pnpm --filter @icutz/api exec tsx prisma/seed.ts

# Start NestJS API in watch mode
pnpm api
```

---

## Environment Configuration

| Surface | Template | Key Variables |
| :--- | :--- | :--- |
| Mobile | `apps/mobile/.env.example` | `EXPO_PUBLIC_API_URL` |
| Web Admin | `apps/admin/.env.example` | `NEXT_PUBLIC_API_URL` |
| Backend API | `apps/api/.env.example` | `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `PAYSTACK_SECRET_KEY`, `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_HASH`, `TERMII_API_KEY`, `RESEND_API_KEY`, `STORAGE_SIGNING_SECRET` |

---

## Verification

Run typechecking and all unit/integration tests across the monorepo:

```bash
pnpm typecheck
pnpm test
```

---

## Deployment Notes

- **Mobile (`apps/mobile`):** Configure EAS builds via `apps/mobile/eas.json` (`eas build --platform all --profile preview` or `production`).
- **Web Admin (`apps/admin`):** Deploy directly to **Vercel** with root directory set to `apps/admin`.
- **Backend API (`apps/api`):** Deploy as a persistent container/service (e.g., Railway, Fly.io, Render, or VPS) alongside managed PostgreSQL and Redis so BullMQ SLA timers and 15-minute payment reconciliation jobs run continuously.
