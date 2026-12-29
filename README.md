# RICOZ platform (Next.js + Express + MongoDB)

Run every command from the folder that contains this README and `package.json`.

## Setup (Windows PowerShell)
```powershell
cp .env.example .env
npm install
npm run db:up        # MongoDB + Redis in Docker (Docker Desktop must be running)
npm run seed         # idempotent: safe to run again
npm test             # shared unit tests + API end-to-end tests (first run downloads a test MongoDB binary)
npm run dev:api      # http://localhost:4000/health
npm run dev:web      # http://localhost:3000    (second terminal)
```
No Docker? Install MongoDB Community or create a free MongoDB Atlas cluster and set `MONGODB_URI` in `.env`.

## Development logins (local only, never use in production)
| Who | URL | Credentials |
|---|---|---|
| Admin | http://localhost:3000/admin | `admin@ricoz.local` / `RicozAdmin#2026` (override with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` before seeding) |
| Customer | http://localhost:3000/signup | create your own account |
| Coupons | checkout | `WELCOME10` (10% off, min ₹499), `FLAT50` (₹50 off, min ₹399) |
Forgot password is a dev mock: the code is shown on screen, nothing is sent.

## Viewing the database
- **MongoDB Compass** (GUI, free): connect to `mongodb://localhost:27017`, open database `ricoz`.
- **mongosh**: `docker compose exec mongo mongosh ricoz` then e.g. `db.customers.find({}, {passwordHash:0}).pretty()`, `db.orders.find().sort({createdAt:-1}).limit(5)`, `db.payments.find()`.
- **Atlas**: Browse Collections in the Atlas dashboard.
- Collections: customers, addresses, products, categories, carts, orders, payments, refunds, batches, batchstocks, coupons, adminusers, auditlogs.

## Payments are simulated
`/api/v1/payments/*` is a simulator. No money moves, no card data is accepted, every record has `isSimulated: true`. It is disabled when `NODE_ENV=production` unless `ALLOW_SIMULATED_PAYMENTS=true`. A real gateway must be a separate module.

## Structure
`apps/api` Express + Mongoose (modules, services, models) · `apps/web` Next.js · `packages/shared` pricing and zod schemas shared by both.
Cookies: `ricoz_session` (customer) and `ricoz_admin` (admin), both HTTP-only, SameSite=Strict, secure in production.
