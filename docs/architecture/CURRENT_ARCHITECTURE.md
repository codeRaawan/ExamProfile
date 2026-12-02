# ExamProfile — Current Architecture

## Technology Stack (Verified from `package.json`)

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router, Turbopack, `cacheComponents: true`) | `16.4.6` |
| UI Runtime | React / React DOM | `19.3.0` |
| Language | TypeScript (`strict: true`) | `^5` |
| Styling | Tailwind CSS + `@tailwindcss/turbopack` | `4.3.3` |
| Validation | Zod + React Hook Form + `@hookform/resolvers` | `^4.6.7` / `^7.92.0` |
| Charts / Motion / Icons | Recharts (`^3.11.3`), Framer Motion (`^14.14.0`), Lucide React (`^1.85.0`) | — |
| Bulk Archive | JSZip | `^3.10.2` |
| Testing | Vitest + Testing Library + jsdom | `^5.1.2` |
| Database Target | PostgreSQL (Schema defined in `prisma/schema.prisma`, runtime currently `localStorage` + static seeds) | — |

## Current System Architecture Diagram

```
+-------------------------------------------------------------------+
|                     Next.js 16 App Router (55 Routes)             |
|                                                                   |
|  Public & Student Pages              Admin Control Center         |
|  - / (Landing + Hero GIF)            - /admin (Dashboard)         |
|  - /dashboard, /jobs, /jobs/[slug]   - /admin/organizations       |
|  - /jobs/[slug]/posts/[postSlug]     - /admin/exams               |
|  - /eligibility, /my-jobs/*          - /admin/recruitments/[id]   |
|  - /applications, /calendar          - /admin/studio/* (9 routes) |
|  - /intelligence, /syllabus          - /admin/monitoring          |
|  - /documents, /workspace, /profile  - /admin/users, /audit       |
+-------------------------------+-----------------------------------+
                                |
          +---------------------+---------------------+
          |                                           |
          v                                           v
+-----------------------------+      +------------------------------+
|  Client State & Persistence |      |  Next.js Route Handlers      |
|  ExamProfileContext.tsx     |      |  - /api/monitoring/check     |
|  src/lib/storage.ts         |      |  - /api/v1/organizations     |
|  (browser localStorage)     |      |  - /api/v1/examinations      |
|  + Static Seeds (src/data/) |      |  - /api/v1/recruitments/*    |
+-----------------------------+      |  - /api/v1/posts/*           |
                                     |  - /api/v1/me/*              |
                                     +------------------------------+
```

## Key Architectural Observation
The application already has rich domain engines (`src/lib/*`), 55 Next.js routes, and a normalized `prisma/schema.prisma`, **but** runtime persistence is currently backed by `localStorage` and static arrays in `src/data/*` rather than a live Prisma/PostgreSQL client.
