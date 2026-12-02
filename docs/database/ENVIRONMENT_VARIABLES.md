# ExamProfile — Environment Variables Reference

> **Security Rule:** Never commit `.env`, `.env.local`, or real passwords to Git. Only `.env.example` contains placeholder values.

| Variable | Scope | Purpose | Example / Placeholder |
| :--- | :--- | :--- | :--- |
| `POSTGRES_DB` | Docker Compose | PostgreSQL database name | `examprofile_dev` |
| `POSTGRES_USER` | Docker Compose | Dedicated PostgreSQL application user | `examprofile_app` |
| `POSTGRES_PASSWORD` | Docker Compose | Application user password (local secret) | `replace-with-strong-dev-password` |
| `DATABASE_URL` | Server / Prisma | Primary PostgreSQL connection string | `postgresql://examprofile_app:PASSWORD@localhost:5432/examprofile_dev?schema=public` |
| `DIRECT_URL` | Server / Prisma | Direct PostgreSQL connection string | `postgresql://examprofile_app:PASSWORD@localhost:5432/examprofile_dev?schema=public` |
| `NEXT_PUBLIC_PROTOTYPE_MODE` | Client & Server | Preserves prototype `localStorage` UX | `"true"` |
| `NEXT_PUBLIC_APP_URL` | Client & Server | Local application base URL | `"http://localhost:3000"` |
