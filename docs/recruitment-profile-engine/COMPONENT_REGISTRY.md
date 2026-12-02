# DRPE Universal Component Registry

`src/features/recruitment-profile/components/registry.tsx` registers 13 approved component types:
1. `hero` — Headline, badge, subtitle, highlights
2. `stat_cards` — Key KPI metrics
3. `text` — Safe sanitized paragraphs
4. `table` — Dynamic columns, alignment, number/INR formatting, responsive overflow
5. `data_grid` — Structured key-value cards
6. `post_list` — Linked recruitment posts & pay levels
7. `accordion` — Expandable eligibility/rule clauses
8. `category_breakdown` — UR/OBC/EWS/SC/ST/PwBD or custom categories
9. `timeline` — Recruitment dates & milestone badges
10. `notice` — Info/warning/danger/success callouts
11. `document_list` — Official PDFs & verification badges
12. `comparison` — Multi-post / multi-subject comparison matrix
13. `nested_sections` — Multi-level section grouping

Unknown component types render a safe fallback card and are blocked from publication. Executable HTML/JS is rejected by Zod validation.
