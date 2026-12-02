# ExamProfile — Migration & Recovery Guide

## 1. Safe Migration Workflow

1. Edit `prisma/schema.prisma`.
2. Validate schema: `npm run db:validate`.
3. Generate migration SQL without applying:
   ```powershell
   npx prisma migrate dev --create-only --name <descriptive_name>
   ```
4. Inspect `prisma/migrations/<timestamp>_<name>/migration.sql` for unintended `DROP`, `TRUNCATE`, or `DELETE` statements.
5. Apply migration to `examprofile_dev`: `npm run db:deploy` (or `npm run db:migrate`).
6. Regenerate client if needed: `npm run db:generate`.

## 2. Safety Rules

- **Never** run `prisma migrate reset` or `prisma db push --force-reset` to bypass migration errors.
- **Never** point `DATABASE_URL` in `.env` / `.env.local` to a production host when running `db:migrate` or `db:seed`.
- `assertDevDatabaseTarget()` in `src/lib/db/errors.ts` blocks seed operations on non-local or non-dev/test database names.

## 3. Backup & Recovery

- Pre-Stage 2 source backup: `d:\pro\backups\ExamProfile_pre_stage2_20261202_213035.zip`
- Logical PostgreSQL backup (`examprofile_dev`):
  ```powershell
  & "D:\DevTools\DockerDesktop\resources\bin\docker.exe" exec examprofile-postgres pg_dump -U examprofile_app -Fc examprofile_dev > "D:\DockerData\Backups\examprofile_dev_$(Get-Date -Format yyyyMMdd_HHmmss).dump"
  ```
