# ExamProfile — Database Setup Guide

## 1. Prerequisites

- Docker Desktop (WSL 2 backend, installed on `D:\DevTools\DockerDesktop` with WSL data on `D:\DockerData\WSL`)
- Node.js & npm dependencies installed (`@prisma/client@^6`, `prisma@^6`, `tsx`)
- Local `.env.local` and `.env` configured with `POSTGRES_DB="examprofile_dev"`, `POSTGRES_USER="examprofile_app"`, `POSTGRES_PASSWORD`, and `DATABASE_URL`

## 2. Starting PostgreSQL (Development)

From `d:\pro\ExamProfile`:

```powershell
& "D:\DevTools\DockerDesktop\resources\bin\docker.exe" compose -f docker/compose.yaml --env-file .env.local up -d
& "D:\DevTools\DockerDesktop\resources\bin\docker.exe" compose -f docker/compose.yaml --env-file .env.local ps
```

## 3. Prisma Commands

- `npm run db:validate` — Validate `prisma/schema.prisma`
- `npm run db:generate` — Generate Prisma Client into `node_modules/@prisma/client`
- `npm run db:migrate` — Create/apply dev migrations (`prisma migrate dev`)
- `npm run db:deploy` — Apply pending migrations (`prisma migrate deploy`)
- `npm run db:seed` — Run idempotent demo data seed (`tsx prisma/seed.ts`)
- `npm run db:studio` — Open Prisma Studio UI

## 4. Health Verification

```powershell
& "D:\DevTools\DockerDesktop\resources\bin\docker.exe" exec examprofile-postgres pg_isready -U examprofile_app -d examprofile_dev
```
