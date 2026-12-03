# ExamProfile — Batch 8 Git Integration & Ancestry Audit

**Date:** 2026-12-03  
**Base Stable Branch:** `integration/examprofile-p0-p4-stable` (`f4110ab`)  
**Target Remediation Tip:** `remediation/batch-7-browser-and-data-audit` (`cb7ce7d`)  
**Release Candidate Branch:** `integration/examprofile-p0-p7-release-candidate`

---

## 1. Verified Commit Ancestry Chain

Every checkpoint from `f4110ab` through `cb7ce7d` was verified with `git merge-base --is-ancestor`:

| Ancestor Check | Result | Branch / Role |
| --- | --- | --- |
| `f4110ab` -> `8a4a75b` | `True` (exit `0`) | `integration/examprofile-p0-p4-stable` -> `remediation/batch-3-vacancy-cutoff-provenance` |
| `8a4a75b` -> `bfde806` | `True` (exit `0`) | Batch 3 -> `remediation/batch-4-cutoff-validation-backlog` |
| `bfde806` -> `b28a2a2` | `True` (exit `0`) | Batch 4 -> `remediation/batch-5-evidence-audit` |
| `b28a2a2` -> `b0e7099` | `True` (exit `0`) | Batch 5 -> `remediation/batch-6-manual-research-completion` |
| `b0e7099` -> `cb7ce7d` | `True` (exit `0`) | Batch 6 -> `remediation/batch-7-browser-and-data-audit` |
| `f4110ab` -> `cb7ce7d` | `True` (exit `0`) | Full linear ancestry confirmed |

- **`git merge-base f4110ab cb7ce7d`:** `f4110ab2e0b4f9694a2224b3c85517935d8f3f21`
- **Intermediate commits in chain:** `be0a629` (`audit/recruitment-data-quality`), `86c251d` (`remediation/recruitment-data-enrichment`), `08b4453` (`remediation/batch-2-official-data-enrichment`)
- **Diff summary (`f4110ab..cb7ce7d`):** `95 files changed, 4313 insertions(+)` (zero deletions of prior features, zero merge conflicts)

## 2. Integration Strategy Decision

Because `cb7ce7d` is a strict linear descendant of `f4110ab` with zero divergence:
- Created `integration/examprofile-p0-p7-release-candidate` from `integration/examprofile-p0-p4-stable` (`f4110ab`).
- Executed a controlled fast-forward (`git merge --ff-only cb7ce7d`).
- No cherry-picking, rebasing, history rewriting, or duplicate merges were performed.
- `integration/examprofile-p0-p4-stable` (`f4110ab`) and `main` (`7e2f803`) remain completely untouched.
