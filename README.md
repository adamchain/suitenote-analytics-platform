# SuiteNote Analytics Panel

Isolated analytics system with a read-only API and dashboard. Connects to your existing MongoDB and exposes metrics for users, organizations, revenue, deals, and leads.

## Architecture

- **API** – Express server (port 4000), read-only MongoDB, JWT auth, rate limiting, in-memory cache
- **Web** – React + Vite dashboard (port 3000) with Recharts, proxying API requests in dev

## Setup

1. **Environment**

   ```bash
   cp .env.example .env
   # Edit .env: set MONGODB_URI, JWT_SECRET, and ADMIN_PASSWORD (or leave ADMIN_PASSWORD unset to use JWT_SECRET as login password)
   ```

2. **Backend**

   ```bash
   npm install
   npm run dev
   ```

3. **Frontend**

   ```bash
   cd web && npm install && npm run dev
   ```

   Open http://localhost:3000. Sign in with `ADMIN_PASSWORD` (or `JWT_SECRET` if `ADMIN_PASSWORD` is not set).

## API (all under `/api`, require `Authorization: Bearer <token>`)

| Endpoint           | Description                    |
|--------------------|--------------------------------|
| `POST /api/auth/login` | Body: `{ "password": "…" }` → `{ "token": "…" }` |
| `GET /api/dashboard`  | Overview counts (users, orgs, revenue, deals, leads) |
| `GET /api/revenue?period=day\|week\|month` | MRR, ARR, revenue by period, payment trends |
| `GET /api/users?period=day\|week\|month`  | Signups over time, active users |
| `GET /api/deals`      | Pipeline value, conversion rate, avg deal size, by stage |
| `GET /api/leads`      | By source, conversion funnel, avg time to convert |

## MongoDB collections and field assumptions

Aggregations assume collections and fields typical of a CRM. Adjust `src/services/aggregations/*.ts` to match your schema.

| Collection       | Assumed fields (examples) |
|------------------|---------------------------|
| `users`          | `createdAt`, `updatedAt` or `lastLoginAt` |
| `organizations`  | (count only) |
| `payments` or `invoices` | `amount`, `status` ∈ paid/completed/succeeded, `createdAt` or `date` or `paidAt` |
| `deals`          | `value` or `amount`, `stage` (e.g. won, lost, closed) |
| `leads`          | `source`, `status`, `createdAt`, `convertedAt` |

**Security:** Use a **read-only** MongoDB user for this app in production. Create a user with `read` role on the target database.

## Deployment

- **API:** Run `npm run build && npm start` (e.g. Railway, Docker, or same infra as main app). Set `PORT` and env vars.
- **Web:** Run `cd web && npm run build` and serve `web/dist` (e.g. Vercel, Netlify, or subdomain `analytics.suitenote.com`).
- Ensure the frontend can call the API (same origin, or CORS and correct `API` base URL in `web/src/api.ts` for production).
