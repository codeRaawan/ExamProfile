# DRPE Validation Rules

`validateDrpeDocument()` in `src/features/recruitment-profile/schemas/drpeValidator.ts` enforces:
- JSON syntax & payload byte limit (`512 KB` default)
- Supported `schemaVersion` (`1.0.0`)
- Unique tab `id` and `slug`, unique section `id` across the tree
- Maximum nesting depth (`4`), tab count (`25`), section count (`30`), component count (`25`), table rows (`500`)
- Safe `http(s)` URLs and XSS/script payload rejection with exact JSON path reporting.
