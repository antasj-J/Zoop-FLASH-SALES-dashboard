# Zoop Flash Sale Ops

Internal operations dashboard for booking, tracking, and reviewing livestream flash sales.
Calendar-first. Calm, dense, mostly monochrome — Linear/Vercel, not the consumer brand.

Built per `flash-sale-dashboard-spec.md` + `flash-sale-dashboard-ui-guidelines.md`.

## Stack

- **Next.js 16** (App Router) + **React 19** + TypeScript
- **Supabase Postgres** via **Drizzle ORM** (`postgres-js`)
- **Auth.js v5** — email + password, admin-seeded, server-side email allowlist + RBAC
- **TanStack Query v5** (server-state cache) + **TanStack Table v8** (tracker)
- **Tailwind v4** + hand-built shadcn-style primitives on Radix
- **Zod** + **React Hook Form**, **date-fns** / **date-fns-tz** (store UTC, display `Asia/Kolkata`)
- Custom calendar (no FullCalendar/react-big-calendar) with drag-reschedule, resize, clash overlays

## Getting started

```bash
npm install
cp .env.example .env.local      # then fill in the values below
npm run db:push                 # apply schema to your Supabase DB (or: db:generate + migrate)
npm run seed                    # load real historical data + demo bookings
npm run dev
```

Log in with **amj@zoop.app / zoop1234** (seeded admin). All seeded users share that password.

### Environment (`.env.local`)

| Var | What |
|---|---|
| `DATABASE_URL` | Supabase Postgres connection string (Session pooler, port 5432, for migrate/seed) |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `AUTH_URL` | `http://localhost:3000` in dev |
| `AUTH_ALLOWED_EMAILS` | Comma-separated allowlist enforced server-side at sign-in |

## Roles (enforced server-side in `src/lib/rbac.ts`)

- **Operator** — CRUD own sales, read all, CRUD pipeline sellers, cannot delete others' sales
- **Founder** — read all, edit any sale, reassign POC
- **Finance** — read all, edit commercials + payout status only
- **Admin** — user & role management (`/admin`), CSV import

## Routes

| Route | What |
|---|---|
| `/` | **Calendar** (centerpiece) — week + month, drag-reschedule, resize, click-to-create, clash overlays, filters in URL, right rail (quick-add + today's checklist) |
| `/tracker` | TanStack Table — saved views (All / This week / Pending payouts), search, bulk reassign/cancel |
| `/scoreboard` | Per-operator stats with week/month/all-time range; click row → filtered tracker |
| `/pipeline` | Seller CRM kanban (drag between stages) + Recurring tab + seller drawer with history |
| `/admin` | User management (admin only) |
| `/admin/import` | CSV import of the old Dashboard tab with status→stage mapping |

## Data model

`users`, `sellers`, `flash_sales`, `activity_log` — see `src/db/schema.ts`.
`ends_at`, `zoop_borne_pct`, and `has_clash` are computed server-side in `src/server/queries.ts`
(clash = any live-window overlap among non-cancelled sales; default duration 90 min).

## Scripts

| Command | What |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm run db:generate` | Generate SQL migration from schema → `drizzle/` |
| `npm run db:push` | Push schema straight to the DB (fast for dev) |
| `npm run db:studio` | Drizzle Studio |
| `npm run seed` | Seed users + sellers + ~30 sales (incl. a deliberate clash on 2026-06-12 for demo) |
| `npx tsx scripts/validate.ts` | In-memory Postgres (pglite) check of migration + join + clash + IST helpers |

## Deploy

Netlify (Next.js runtime) + Supabase Postgres. Set the same env vars in Netlify.
Run `npm run db:push` (or apply `drizzle/` migrations) against the production DB once, then seed/import.

## Out of scope for v1 (designed to fit later)

Buyer-facing surfaces, real WhatsApp/CleverTap sending, Linkrunner/PostHog ingestion,
payout automation, notifications, native mobile. Dark mode tokens are defined but the toggle ships disabled.
