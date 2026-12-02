# Examination Relationships & Integrity

- **Hierarchy:** `Organization (1) -> Examination (N) -> Recruitment (N)` with `onDelete: Restrict` at every tier.
- **Mandatory Active Parent:** `createExamination` rejects missing or archived parent organisations (`400` / `409`).
- **Controlled Parent Reassignment:** Changing `Examination.organizationId` requires `SUPER_ADMIN`, an active non-archived target organisation, and explicit `confirmParentReassignment: true` when recruitment cycles exist; logged as `EXAMINATION_PARENT_REASSIGNED` in `AuditLog`.
