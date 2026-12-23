# LotLogic — Community Management Engine

**The Command Center for Your Community.** A full-stack web platform that gives mobile home park managers, maintenance staff and residents one place to handle sites, residents, work orders, payments and communication.

LotLogic (internally "Park Command Center") was built around the day-to-day operations of two mobile home communities, with separate staff and resident experiences and role-based access.

## Features

- **Role-based login:** session authentication with three roles — `admin` (full access), `staff` (work orders and vehicles) and `resident` (read-only resident portal). Passwords are hashed with bcrypt, new accounts must change a temporary password on first login, and password reset works by emailed, hashed, expiring tokens.
- **Dashboard:** at-a-glance park statistics.
- **Sites & residents:** clickable site cards with a detail pane showing the resident, vehicles, payments, work orders and violations; resident management with CSV bulk import.
- **Work orders:** problem and completion photo uploads, technician notes, assignment, and a Verify & Close step with the technician's name; message the tenant or front office directly from a work order.
- **Vehicles:** detail view with owner, site, park and violations; staff can edit vehicle details.
- **Payments:** rent tracking plus **Stripe card payments**, so residents can pay pending lot rent or leased-home rent from the portal (Stripe Elements, idempotency keys, amount validation and atomic status updates).
- **Communication:** resident messaging, staff team chat, announcements and a community bulletin board.
- **Violations / enforcement** tracking.
- **Utility map:** Leaflet GPS map of water shutoffs, electric panels, gas meters and sewer cleanouts.
- **Resident portal:** mobile-friendly messages, announcements and payments tabs.
- **AI park assistant:** a Google Gemini-powered assistant that can look up residents, sites, vehicles and payments and help create work orders, issue violations and send messages, confirming before it changes data.

## Tech stack

- **Language / monorepo:** TypeScript, pnpm workspaces, Node.js 24
- **Front end:** React + Vite, Tailwind CSS, shadcn/ui components, TanStack Query, wouter, Leaflet / react-leaflet, PapaParse (CSV), Stripe.js
- **Back end:** Express 5 API server, express-session with a PostgreSQL session store, bcrypt, Nodemailer, Stripe, Google Generative AI (Gemini)
- **Database:** PostgreSQL with Drizzle ORM
- **API contract:** OpenAPI 3.1 spec with Orval codegen for the React Query client and Zod schemas
- **Build:** esbuild for the API bundle, Vite for the web app

## Project layout

```
artifacts/park-command/   React web app (staff dashboard, resident portal, AI assistant)
artifacts/api-server/     Express API: auth, parks, sites, residents, work orders, payments, Stripe, AI
artifacts/mockup-sandbox/ UI mockups used during design
lib/api-spec/             OpenAPI spec + codegen config
lib/api-client-react/     Generated React Query hooks
lib/api-zod/              Generated Zod schemas
lib/db/                   Drizzle schema and database connection
scripts/                  Seed and utility scripts
```

## Run locally

```bash
pnpm install
# set DATABASE_URL (PostgreSQL). Optional: SESSION_SECRET, GEMINI_API_KEY (AI assistant),
# SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS (password-reset email), and a Stripe connection.
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev     # API on /api
pnpm --filter @workspace/park-command run dev   # web app
pnpm run typecheck
```

The API creates its tables and seeds demo data on first start.

---

Built by **Ali Sadehvandi**
