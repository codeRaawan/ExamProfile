# DRPE Import Operations

Supports 8 deterministic import modes in `src/features/recruitment-profile/lib/importEngine.ts`:
- `CREATE`, `UPDATE`, `PARTIAL_UPDATE`, `REPLACE_SELECTED_SECTION`, `ADD_TAB`, `UPDATE_TAB`, `DELETE_TAB`, `CLONE_AND_IMPORT`.
- Every import records `ImportJob` + `ImportFile` (with SHA-256 `fileChecksum`) in PostgreSQL and never overwrites `publishedConfig`.
