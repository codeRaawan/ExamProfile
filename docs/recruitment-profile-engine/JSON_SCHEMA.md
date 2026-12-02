# DRPE JSON Schema Specification (`1.0.0`)

Every canonical DRPE profile document conforms to `drpeProfileDocumentSchema`:
- `schemaVersion`: `"1.0.0"` (unsupported versions are rejected)
- `profile`: `{ recruitmentId, title, description?, status }`
- `layout.tabs[]`: `{ id, title, slug, icon, order, visible, enabled, badge?, sections[] }`
- `data`: arbitrary structured key-value metadata
- `sources[]`: `{ id, title, url, sourceType, publishedAt?, lastVerifiedAt?, verificationStatus, reference? }`
- `metadata`: `{ importMode?, createdAt?, updatedAt? }`

See `docs/recruitment-profile-engine/examples/*.json` for 6 validated examples.
