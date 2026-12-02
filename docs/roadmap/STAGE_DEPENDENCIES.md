# ExamProfile — Stage Dependencies & Parallelization Plan

```
Stage 1 (Audit)
  └──> Stage 2 (PostgreSQL + Prisma Migrations + Seed)
         ├──> Stage 3 (Auth + RBAC)
         │      ├──> Stage 4 (Org & Exam Admin APIs)
         │      │      └──> Stage 5 (Centralized 11-Section Editor APIs)
         │      │             ├──> Stage 6 (JSON CMS & Bulk Transaction Engine)
         │      │             └──> Stage 7 (Verification & Publishing Gate)
         │      ├──> Stage 10 (Candidate Eligibility Persistence)
         │      └──> Stage 11 (My Jobs & Candidate Workspace APIs)
         │             └──> Stage 12 (Monitoring Worker, Confirmations & Analytics)
         └──> Stage 8 (Public Discovery DB Queries)  [parallelizable with 4-6]
         └──> Stage 9 (Recruitment & Post Profile DB) [parallelizable with 8]
```

## Parallelization Rules
- **Must Be Sequential:** `Stage 1 → Stage 2 → Stage 3` (cannot wire server APIs or RBAC before PostgreSQL schema & auth exist).
- **Safe to Parallelize:** Once Stage 3 & Stage 5 interfaces stabilize, public read-only DB hydration (Stages 8–9) can run in parallel with CMS/Publishing (Stages 6–7) and Candidate Workspace (Stages 10–11).
- **Shared File Conflict Guard:** Only one stage/agent at a time may modify `prisma/schema.prisma`, `src/types/examprofile.ts`, and `src/context/ExamProfileContext.tsx`.
