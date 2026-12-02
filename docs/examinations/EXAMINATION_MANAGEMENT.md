# Examination Management

## Overview
Examinations represent recurring competitive examination series (e.g., `SSC CGL`, `BPSC CCE`) strictly parented to an active `Organization`. Recruitment-cycle specifics (annual dates, vacancies, cutoffs) remain in Stage 5+ `Recruitment` records.

## Admin UI
- `/admin/exams` (with `/admin/examinations` redirecting here): searchable, filterable, paginated listing with mandatory **Select Parent Organisation** workflow in creation.
- `/admin/exams/[id]`: metadata editing, parent organisation link, linked recruitment cycles summary, archive/reactivate controls, and audit history.
