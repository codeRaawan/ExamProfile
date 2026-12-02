# ExamProfile — System Overview

**Product:** ExamProfile — *Your Government Career Intelligence Platform*  
**Market:** India (SSC, UPSC, BPSC, State PSCs, Railway, Banking, Defence, Police, Teaching, PSU, State Govt)  
**AI Policy:** Strictly **Non-AI / Deterministic**. All eligibility evaluations, salary calculations, vacancy aggregations, cutoff comparisons, recommendations, clash detection, notification diffs, and Method A official monitoring are deterministic and rule-based.

## Core Domain Hierarchy

```
Organisation (e.g., Staff Selection Commission - SSC)
  └── Examination (e.g., SSC CGL)
        └── Recruitment Cycle (e.g., SSC CGL 2025, SSC CGL 2026, SSC CGL 2027)
              ├── Recruitment Posts (ASO CSS, Income Tax Inspector, SI CBI, Auditor, Tax Assistant)
              │     ├── PostVacancy (UR/OBC/EWS/SC/ST/PwBD, nullable)
              │     ├── PostSalary (Pay Level, Basic, DA/HRA/TA, NPS, City X/Y/Z)
              │     ├── PostEligibilityRule (Age, Education, Physical/Medical, AND/OR AST)
              │     └── PostCutoff (Post-Allocation vs Exam-Level Qualifying)
              ├── Notifications & Documents (Original, Corrigendum, Vacancy Revision, Extension)
              ├── Important Dates (Notification, Apply Window, Fee, Correction, Admit Card, Exam, Result)
              ├── Selection Process & Exam Pattern
              ├── Syllabus Hierarchy (Subject → Unit → Topic → Subtopics)
              ├── Previous-Year Papers
              └── Official Sources & Verification Provenance
```

## Candidate vs. Official Separation

- **Public Official Monitoring (Method A Only):** Monitors only official public recruitment websites, notifications, RSS feeds, and public APIs (`src/lib/monitoringEngine.ts`, `src/app/api/monitoring/check/route.ts`).
- **Student Confirmation Principle:** Public announcements only trigger contextual questions; personal application status (`UserApplication.status`) updates only after explicit student confirmation (`StudentConfirmationResponse` audit trail).
