# Dynamic Tab Engine

Tabs are driven entirely by `layout.tabs[]` in the published DRPE JSON:
- Admins can add custom tabs (e.g., `medical-standards`, `typing-test`, `zone-preferences`) without frontend code changes.
- Tabs are sorted by `order`, filtered by `visible && enabled` in public mode, and validated for unique `id` and `slug` plus whitelisted Lucide icon names (`SUPPORTED_LUCIDE_ICONS`).
