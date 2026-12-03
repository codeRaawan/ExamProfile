# EXAMPROFILE — P5 PREPARATION: RECRUITMENT DATA QUALITY & INFORMATION COMPLETENESS AUDIT

**Final Audit Status:** `AUDIT PARTIALLY COMPLETE — RESEARCH GAPS REMAIN`
*(All 23 recruitments, 45 posts, 24 official sources, 204 provenance records, and 74 research backlog items have been audited read-only; 74 open research gaps, 16 missing cycle syllabi, 22 pending cutoff cycles, 37 stale provenance entries, and 11 unreachable/HTTP-404 source URLs remain for P5 remediation.)*

- **Audit Branch:** `audit/recruitment-data-quality` (branched from `integration/examprofile-p0-p4-stable` at `f4110ab`)
- **Base Commit:** `f4110ab` (`checkpoint/pre-integration-ba6321a` preserved)
- **Database Safety:** Strictly read-only audit; zero PostgreSQL mutations, zero schema changes, zero P5/P6 code changes.

---

## 1. Reconciled PostgreSQL Inventory

| Entity | Expected (P0–P4 Report) | Observed (`examprofile_dev`) | Reconciliation |
| :--- | :---: | :---: | :--- |
| Organisations | 11 | **11** | Exact match |
| Examinations | 22 | **22** | Exact match |
| Recruitment Cycles | 23 | **23** | Exact match |
| Recruitment Posts | 45 | **45** | Exact match (45 Salary, 45 Vacancy, 45 Eligibility) |
| Syllabi | 7 | **7** | Exact match |
| Official Sources | 24 | **24** | Exact match (0 `ILLUSTRATIVE_DEMO`) |
| Field Provenance | 204 | **204** | Exact match |
| Research Backlog Items | 74 | **74** | Exact match (all 74 open) |
| DRPE Profile Versions | 69 | **69** | Exact match (23 `PUBLISHED` configs) |

---

## 2. Transparent Scoring Methodology

Two separate scores (`0–100`) are computed per recruitment so completeness is never conflated with verification quality:

1. **Data Completeness Score (`0–100`)** — equal-weighted average across 12 applicability-aware categories:
   `Overview`, `Important Dates`, `Vacancies`, `Eligibility`, `Salary`, `Selection Process`, `Cutoffs`, `Syllabus`, `Documents`, `Post-Specific Info`, `Source Provenance`, and `Public Presentation`.
   - **Portfolio Average:** **83 / 100** (`Needs improvement`)
   - **Range:** `71` (`ntpc-executive-trainee-2026`) to `100` (`ssc-cgl-2026`).
2. **Verification Quality Score (`0–100`)** — weighted across:
   - `50%` share of `FieldProvenance` entries with `verificationStatus === "VERIFIED"`
   - `30%` share of `OfficialSource` entries with `status === "VERIFIED"` and `freshnessStatus === "CURRENT"`
   - `20%` absence of `isConflict` flags and open `ResearchBacklogItem` penalties.
   - **Portfolio Average:** **87 / 100** (`Good`)
   - **Lowest Verification Quality:** `ssc-mts-2026` (**43 / 100** — `Critically incomplete`, awaiting official 2026 notification; source `rec-ssc-mts-2026-src-1` is `UNVERIFIED`).

Bands: `95–100` Excellent · `85–94` Good · `70–84` Needs improvement · `50–69` Incomplete · `<50` Critically incomplete.

---

## 3. Key Findings Across Categories & Posts

1. **Vacancies (`5` cycles with `0` / pending vacancies):**
   - `kvs-prt-tgt-pgt-2026`, `ntpc-executive-trainee-2026`, `ssc-mts-2026`, `upsc-cds-i-2027`, and `upsc-cse-2027` currently have `vacancies = 0` because official 2026/2027 category-wise vacancy notifications are pending release.
2. **Syllabus (`16` cycles pending structured syllabus):**
   - Only 7 recruitments (`bpsc-71st-cce-2026`, `ibps-po-xv-2026`, `rrb-ntpc-graduate-2026`, `ssc-cgl-2026`, `ssc-chsl-2026`, `uppsc-pcs-2026`, `upsc-cse-2026`) have structured `Syllabus` rows in PostgreSQL.
3. **Cutoffs (`22` cycles `NOT_PUBLISHED`):**
   - Only `ssc-cgl-2026` has a `PostCutoff` row; the remaining 22 cycles are `NOT_PUBLISHED` and correctly render a pending-publication notice on the public `Cutoffs` tab.
4. **Post-Wise Audit (`45` posts):**
   - All 45 posts have linked `PostSalary`, `PostVacancy`, and `PostEligibilityRule` rows. Full breakdown is in `post_wise_completeness_matrix.csv`.
5. **Official Source Reachability (`24` sources):**
   - **13 / 24** returned `HTTP 200` (`ibps.in`, `kvsangathan.nic.in`, `careers.ntpc.co.in`, `ssc.gov.in`, `upsc.gov.in`).
   - **11 / 24** returned `HTTP 404` or timed out / failed automated HEAD/GET (`csbc.bihar.gov.in`, `sbi.co.in/web/careers`, `uppsc.up.nic.in`, `bpsc.bih.nic.in`, `bssc.bihar.gov.in`, `www.rrbcdg.gov.in`).
   - **0** third-party references; all 24 URLs point to official government/PSU/banking domains.
6. **Provenance, Conflicts & Stale Records (`204` provenance records):**
   - **0** conflicting records (`isConflict = false` across all 204 rows).
   - **37** stale/review-due records (`freshnessStatus !== "CURRENT"` or `nextReviewDate < now`) documented in `recruitment_stale_information_report.csv`.
   - **74** open `ResearchBacklogItem` records prioritized (`P1`/`P2`/`P3`) in `recruitment_research_backlog_priorities.csv`.
7. **Public Profile Presentation (`23` profiles):**
   - All 23 profiles render unified DRPE + standard relational tabs (including custom DRPE tabs and post-aware `SalaryCalculatorWidget`). Missing cutoffs and missing syllabi display explicit pending-data notices rather than fabricated numbers.

---

## 4. Deliverables Generated

1. `EXAMPROFILE_RECRUITMENT_DATA_QUALITY_AUDIT.md` — Main audit report
2. `recruitment_master_inventory.csv` — 23-recruitment master inventory
3. `recruitment_completeness_matrix.csv` — 12-category completeness & verification scores
4. `post_wise_completeness_matrix.csv` — All 45 posts audited independently
5. `official_source_verification_matrix.csv` — All 24 official sources + live HTTP checks
6. `field_provenance_quality_report.csv` — All 204 provenance records
7. `recruitment_data_conflicts.csv` — Conflict audit (`0` conflicts)
8. `recruitment_stale_information_report.csv` — 37 stale/review-due provenance records
9. `recruitment_research_backlog_priorities.csv` — All 74 research backlog items prioritized
10. `public_profile_presentation_audit.csv` — Public UI audit across all 23 profiles
11. `recruitment_data_quality_summary.json` — Machine-readable audit summary
