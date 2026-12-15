# Daily & Event Expense Tracker

A complete, responsive full-stack expense tracker for day-to-day spending **and** dedicated event budgets (trips, weddings, functions), with all amounts in Indian Rupees (₹ / INR).

## Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 + Vite + TypeScript |
| UI | Tailwind CSS v4, shadcn/ui (base-ui), Lucide icons |
| State | Zustand (`persist` for UI preferences, async actions for server state) |
| Charts | Recharts (donut breakdown, cumulative spend, budget progress) |
| Backend | Node.js + Express 5 + TypeScript |
| Database | Neon serverless PostgreSQL |
| ORM / Validation | Drizzle ORM (`neon-http`), drizzle-zod + Zod |
| Auth | Email + password (scrypt hashing), signed JWT in an httpOnly cookie |
| Money | Postgres `DECIMAL(12, 2)` — never `FLOAT` |

## Quick start

```bash
# 1. Install dependencies
npm --prefix server install
npm --prefix client install

# 2. Configure the API
cp server/.env.example server/.env      # add your real Neon DATABASE_URL + JWT_SECRET

# 3. Create tables and seed the default categories
npm run db:push
npm run db:seed

# 4. Run both apps (two terminals)
npm run dev:server                      # http://localhost:4000
npm run dev:client                      # http://localhost:5173
```

### No Neon account? Use the embedded database

```bash
# server/.env
USE_LOCAL_DB=true
JWT_SECRET=any-local-secret

npm run db:local                        # applies server/drizzle/*.sql to .local-db
npm run dev:server
```

`USE_LOCAL_DB=true` runs the same API against an embedded PGlite database, so registration, login and per-user data isolation can be exercised locally without any external service.

The Vite dev server proxies `/api` to `http://localhost:4000`, so no CORS setup is needed locally. For production, `npm run build` produces `server/dist` and `client/dist`; starting the API also serves the built client.

> Upgrading an existing database: the auth schema adds `users` plus a required `userId` on every data table. Run `npm run db:push`; if you already have rows, backfill `userId` with your first account's id before pushing, or start with a fresh database. New accounts get their default categories automatically at registration.

### Explore without any backend

```bash
cp client/.env.example client/.env.local
# set VITE_DEMO_MODE=true
npm run dev:client
```

In demo mode authentication is bypassed with a built-in demo user; no API calls are made.

Demo mode uses a bundled in-memory dataset that follows the exact API contract. No Neon account is required to explore the UI.

## Features

- **Quick Add** — a focused Dialog on desktop / bottom Drawer on mobile. Amount is auto-focused, category and date are one tap away, payment method is a pill selector, and expenses can be attached to an active event.
- **Overview** — KPI cards (monthly daily spend, today's spend, active events remaining), a Recharts donut by category, active-event cards with shadcn `Progress` bars that turn amber above 80% and red above 100%, and recent transactions.
- **Daily Expenses** — filterable shadcn Table (type, event, category, date range, search) with CSV export and optimistic delete.
- **Events Manager** — event cards with budget burn, remaining budget, status badges, and one-click mark complete / reactivate. New events are created in a validated dialog.
- **Event Detail** — cumulative spend area chart, event-only category split, itemized expenses, editable budget and status.
- **Multi-user accounts** — registration, login, logout and session restore. Passwords are hashed with scrypt + a random per-user salt; sessions are 7-day JWTs in an httpOnly, `SameSite=Lax` cookie. Every category, event and expense row carries `userId`, and all queries are scoped to the signed-in user — accounts cannot see or modify each other's data.
- **Optimistic UI** — adding or deleting an expense updates the store immediately and rolls back on failure. Only filters/preferences (month, tab, selected event, expense filters) are persisted to `localStorage`.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness probe |
| `POST` | `/api/auth/register` | Create account, seed categories, set session cookie |
| `POST` | `/api/auth/login` | Verify password, set session cookie |
| `GET` | `/api/auth/me` | Current signed-in user |
| `POST` | `/api/auth/logout` | Clear session cookie |
| `GET` | `/api/categories` | List categories (seeds defaults when empty) |
| `POST` | `/api/categories` | Create a category |
| `GET` | `/api/expenses` | `type=all\|daily\|event`, `eventId`, `categoryId`, `startDate`, `endDate`, `q` |
| `POST` | `/api/expenses` | Create an expense (`amount > 0`) |
| `DELETE` | `/api/expenses/:id` | Delete an expense |
| `GET` | `/api/events` | Events with spent / remaining / % |
| `POST` | `/api/events` | Create an event budget |
| `PATCH` | `/api/events/:id` | Update budget, dates, description or status |
| `GET` | `/api/dashboard/summary?month=YYYY-MM` | KPIs, category breakdown, recent transactions, active events |

Every request body and query string is validated with Zod; invalid input returns `400` with field-level details.

## Project structure

```
.
├── .env.example
├── drizzle.config.ts (in /server)
├── server/
│   ├── drizzle/          # generated migrations
│   └── src/
│       ├── db/           # schema.ts, neon/pglite client, seed.ts, localSetup.ts
│       ├── data/         # default categories
│       ├── lib/          # validation, serializers, shared queries, http helpers
│       ├── routes/       # categories, expenses, events, dashboard
│       └── index.ts      # Express app
└── client/
    └── src/
        ├── components/   # ui/, layout/, quick-add/, dashboard/, expenses/, events/, common/
        ├── components/auth/  # login / registration screen
        ├── hooks/        # useIsMobile
        ├── lib/          # api, demo, format (INR), icons
        ├── store/        # useAuthStore, useExpenseStore
        ├── types/        # shared DTOs
        ├── App.tsx
        └── index.css
```

## Data model

- `categories(id, name, type, color, icon)` — `type` is `daily | event | both`.
- `events(id, name, description, totalBudget DECIMAL(12,2), startDate, endDate, status, createdAt)`.
- `expenses(id, userId, title, amount DECIMAL(12,2), categoryId, eventId NULLABLE, paymentMethod, note, spentAt, createdAt)` — `eventId = NULL` means a daily expense.
- `users(id, name, email UNIQUE, passwordHash, createdAt)` — categories are unique per `(userId, name)`; all data rows cascade-delete with their owner.

All money columns use `DECIMAL(12, 2)`; Drizzle returns them as strings, which the serializers convert to numbers for JSON. The client formats everything with `Intl.NumberFormat('en-IN', { currency: 'INR' })`.
