# ExamProfile — Stage 2 Docker Desktop & PostgreSQL Environment Setup Report

**Date:** 2026-12-02 21:52 IST  
**Git Branch:** `stage-2/database-foundation`  
**Checkpoint Commit:** `5207c72` (`chore: checkpoint before stage 2 database foundation`)  
**Project Backup:** `d:\pro\backups\ExamProfile_pre_stage2_20261202_213035.zip` (1,973,047 bytes, 154 entries)

---

## Status Summary

- **COMPLETED:**
  - Windows, virtualization, storage, and WSL 2 pre-flight inspection ([STAGE_2_ENVIRONMENT_INSPECTION.md](file:///d:/pro/ExamProfile/docs/reports/STAGE_2_ENVIRONMENT_INSPECTION.md)).
  - `D:\` storage directories created (`D:\DevTools\DockerDesktop`, `D:\DockerData\WSL`, `D:\DockerData\Images`, `D:\DockerData\PostgreSQL`, `D:\DockerData\Backups`, `D:\Temp\DockerInstaller`).
  - Official Docker Desktop installer (`4.101.0.247714`, DigiCert-signed by `Docker Inc`) downloaded to `D:\Temp\DockerInstaller\Docker Desktop Installer.exe`, verified, and installed to `D:\DevTools\DockerDesktop` with `--backend=wsl-2` and `--wsl-default-data-root=D:\DockerData\WSL`.
  - Conservative WSL 2 resource limits configured in `%USERPROFILE%\.wslconfig` (`memory=4GB`, `processors=4`, `swap=1GB`; takes full effect on next WSL/Docker Desktop restart).
  - PostgreSQL 17 (`postgres:17-alpine`) configured in [docker/compose.yaml](file:///d:/pro/ExamProfile/docker/compose.yaml), started as container `examprofile-postgres` on `127.0.0.1:5432`, with named volume `examprofile_pgdata`.
  - Database `examprofile_dev` and application user `examprofile_app` verified via `pg_isready`, `psql`, and TCP `localhost:5432`.
  - Data persistence verified across container restart (`_stage2_persistence_check` created, restarted, queried, and dropped).
  - `.env.local` and `.env` created with a 32-character cryptographic password (excluded from Git via `.gitignore`, never printed).
  - `.gitignore` updated with `*.dump`, `*.sql.backup`, and `docker-data/`.
  - `.env.example` updated with placeholder PostgreSQL variables.
- **PARTIALLY COMPLETED:** None.
- **BLOCKED:** None.
- **REQUIRES USER APPROVAL:** Explicit authorization to proceed with **Stage 2 Prisma schema modifications, migrations, and demo data seeding** (held back per strict stop condition).

---

## 1. Windows System Information

- **OS:** Microsoft Windows 11 Home Single Language (`10.0.26300`, Build `26300`, `64-bit`)
- **CPU:** 12th Gen Intel(R) Core(TM) i5-12500H (12 Cores, 16 Logical Processors)
- **RAM:** `15.70 GB` total (`2.70 GB` free before setup)
- **Hypervisor:** Active (`HypervisorPresent: True`, `VirtualMachinePlatform = 1`, `HvHost` & `vmcompute` running)

---

## 2. Storage Space (Before vs. After Installation)

| Drive | Free Before (GB) | Free After (GB) | Used Delta (GB) | Notes |
| :--- | ---: | ---: | ---: | :--- |
| `C:` | 10.02 | **26.79** | -16.77 | Zero heavy Docker/PostgreSQL data placed on `C:`. |
| `D:` | 114.05 | **108.30** | +5.75 | Hosts `D:\DevTools\DockerDesktop`, `D:\DockerData\WSL`, `D:\Temp\DockerInstaller`, `postgres:17-alpine`, and `examprofile_pgdata`. |
| `E:` | 111.46 | 111.46 | 0.00 | Unchanged. |

---

## 3. WSL Version, Health & Repair

- **WSL Version:** `2.4.13.0` (Kernel `5.15.167.4-1`, WSLg `1.0.65`)
- **Health:** Healthy (`WSLService` Running, `Default Version: 2`).
- **Repair Performed:** None required — `wsl --version`, `wsl --status`, and `wsl --list --verbose` all succeeded without `Wsl/Service/E_UNEXPECTED`.
- **Distributions:** `docker-desktop` (`Running`, Version `2`). No user distributions were modified or unregistered.

---

## 4. Docker Desktop Configuration

| Setting | Verified Value |
| :--- | :--- |
| **Docker Engine / CLI Version** | `29.10.1` (`build c48360f`) |
| **Docker Compose Version** | `v5.8.1` |
| **Installation Directory** | `D:\DevTools\DockerDesktop` |
| **Backend** | `wsl2` (`EngineTypeWindows: wsl2` in `%APPDATA%\Docker\settings-store.json`) |
| **WSL Data & Disk Image Location** | `D:\DockerData\WSL` (`main\ext4.vhdx` = 134 MB, `disk\docker_data.vhdx` = 885 MB) |
| **AppData Overhead (`%LOCALAPPDATA%\Docker`)** | `5,975` bytes (24 small metadata files) |
| **WSL Resource Config (`%USERPROFILE%\.wslconfig`)** | `memory=4GB`, `processors=4`, `swap=1GB` |

---

## 5. PostgreSQL Container & Database Verification

| Check | Result |
| :--- | :--- |
| **Compose File** | [docker/compose.yaml](file:///d:/pro/ExamProfile/docker/compose.yaml) |
| **Image & Version** | `postgres:17-alpine` → `PostgreSQL 17.12 on x86_64-pc-linux-musl, 64-bit` |
| **Container Name & Status** | `examprofile-postgres` — `Up (healthy)`, `restart: unless-stopped` |
| **Port Binding** | `127.0.0.1:5432->5432/tcp` (`Test-NetConnection localhost:5432` → `True`) |
| **Database Name** | `examprofile_dev` |
| **Application User** | `examprofile_app` (verified via `SELECT version(), current_database(), current_user;`) |
| **Persistent Volume** | Named volume `examprofile_pgdata` → `/var/lib/postgresql/data` (stored inside `D:\DockerData\WSL\disk\docker_data.vhdx`) |
| **Persistence Test** | Created `_stage2_persistence_check`, inserted `(1, 'persist_ok')`, restarted `examprofile-postgres`, verified row persisted, dropped test table |
| **Environment Configuration** | `DATABASE_URL` and `DIRECT_URL` configured in `.env.local` and `.env` (pointing to `postgresql://examprofile_app:***@localhost:5432/examprofile_dev?schema=public`); excluded from Git |

---

## 6. Operational Commands Reference

Start / check PostgreSQL from `d:\pro\ExamProfile`:
```powershell
& "D:\DevTools\DockerDesktop\resources\bin\docker.exe" compose -f docker/compose.yaml --env-file .env.local up -d
& "D:\DevTools\DockerDesktop\resources\bin\docker.exe" compose -f docker/compose.yaml --env-file .env.local ps
```

---

## 7. Stage 2 Schema Migration Readiness

All prerequisites for Stage 2 database schema migrations are **READY**:
- Backup verified (`d:\pro\backups\ExamProfile_pre_stage2_20261202_213035.zip`)
- Branch `stage-2/database-foundation` active at checkpoint `5207c72`
- PostgreSQL `17.12` healthy on `localhost:5432` with `examprofile_dev` and `examprofile_app`
- `DATABASE_URL` securely configured in `.env.local` and `.env`

**Next Step (Awaiting Authorization):** Proceed with Stage 2 Part B–L (Prisma schema audit/corrections, migrations, demo data seeding, repository/transaction layer, database integration tests, and Stage 2 documentation).
