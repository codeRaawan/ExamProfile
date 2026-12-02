# DRPE Versioning & Rollback

Every draft save or JSON import creates an immutable `RecruitmentProfileVersion` row (`versionNumber`, `configuration`, `changeSummary`, `createdBy`).
- Optimistic concurrency (`concurrencyVersion`) prevents silent overwrites.
- `transitionDrpeWorkflow({ action: "rollback", versionId })` restores any historical version and logs `DRPE_VERSION_RESTORED` in `AuditLog`.
