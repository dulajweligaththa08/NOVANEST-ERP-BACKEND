# NovaNest ERP — Backend

Node.js + Express + TypeScript REST API for the NovaNest Properties ERP platform.

## Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 22 |
| Framework | Express 4 |
| Language | TypeScript 5 (strict) |
| Database | PostgreSQL via Prisma ORM |
| Hosting DB | Neon (serverless Postgres) |
| Auth | JWT (access token 8h) + bcrypt |
| Validation | Zod |
| Logging | Pino |

## Modules built

- **Auth** — login, JWT issue, `/me`
- **Customer Files** — full CRUD, 29-item checklist, status workflow, dashboard stats, audit log

## Getting started

```bash
# 1. Install dependencies
npm install

# 2. Copy env template and fill in values
cp .env.example .env

# 3. Push schema to your database and generate Prisma client
npx prisma db push --schema ../database/prisma/schema.prisma

# 4. Seed roles, permissions and admin user
npx tsx src/seed.ts

# 5. Start development server (hot reload)
npm run dev
```

The server starts on `http://localhost:4000`.

## Key endpoints

| Method | Path | Description |
|---|---|---|
| POST | /v1/auth/login | Returns JWT access token |
| GET | /v1/auth/me | Current user details |
| GET | /v1/customer-files | List files (paginated, searchable) |
| POST | /v1/customer-files | Create new customer file |
| GET | /v1/customer-files/stats | Dashboard KPI counts |
| GET | /v1/customer-files/audit-log | Audit trail |
| GET | /v1/customer-files/:id | Full file + checklist |
| PATCH | /v1/customer-files/:id/checklist | Update document received status |
| PATCH | /v1/customer-files/:id/status | Transition file status |

## Default admin credentials (after seed)

```
Email:    admin@novanest.lk
Password: Admin@1234
```

> Change the password immediately after first login in production.

## Scripts

```bash
npm run dev      # tsx watch — hot reload
npm run build    # tsc compile to dist/
npm run start    # node dist/server.js
npm run db:generate  # regenerate Prisma client
npm run db:migrate   # run migrations
npm run db:studio    # open Prisma Studio
npm run db:seed      # seed roles + admin user
```
