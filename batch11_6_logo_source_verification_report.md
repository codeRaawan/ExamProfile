# ExamProfile — Batch 11.6 Logo Source Verification Report

## 1. Database Inventory
- **Organisations in PostgreSQL:** 11 (`BPSC`, `BSSC`, `CSBC`, `IBPS`, `KVS`, `NTPC`, `RRB`, `SBI`, `SSC`, `UPPSC`, `UPSC`)
- **Examinations in PostgreSQL:** 22

## 2. Official Source Verification Summary
- **Verified Official Direct / Commons Assets Downloaded Locally (`public/branding/orgs/`):** 10 of 11 organisations:
  - `SSC` (`/branding/orgs/ssc.webp`, 17,660 B) — `https://ssc.gov.in/assets/sscLogo.webp`
  - `IBPS` (`/branding/orgs/ibps.png`, 43,033 B) — `https://www.ibps.in/wp-content/uploads/logo-2.png`
  - `BPSC` (`/branding/orgs/bpsc.png`, 18,010 B) — `https://onlinebpsc.bihar.gov.in/resources/images/logo.png`
  - `UPSC` (`/branding/orgs/upsc.png`, 58,483 B) — Wikimedia Commons `Union_Public_Service_Commission_Logo.png`
  - `SBI` (`/branding/orgs/sbi.svg`, 4,860 B) — Wikimedia Commons `State_Bank_of_India.svg`
  - `RRB` (`/branding/orgs/rrb.svg`, 773 B) — Wikimedia Commons `Indian_Railways_Suburban_Railway_Logo.svg`
  - `BSSC` (`/branding/orgs/bssc.svg`, 18,757 B) — Wikimedia Commons `Seal_of_Bihar.svg` (`bssc.bihar.gov.in` fetch failed)
  - `CSBC` (`/branding/orgs/csbc.svg`, 18,757 B) — Wikimedia Commons `Seal_of_Bihar.svg`
  - `UPPSC` (`/branding/orgs/uppsc.png`, 453,051 B) — Wikimedia Commons `Seal_of_Uttar_Pradesh.png`
  - `NTPC` (`/branding/orgs/ntpc-psu.svg`, 99,935 B) — Wikimedia Commons `NTPC_Logo.svg`
- **Source Unavailable (Neutral Placeholder):** 1 of 11 organisations:
  - `KVS` (`SOURCE_UNAVAILABLE`) — `https://kvsangathan.nic.in/sites/all/themes/kvs/logo.png` returned `text/html` and Wikimedia returned 404. Marked `SOURCE_UNAVAILABLE` in PostgreSQL; renders neutral initials placeholder without a verified badge.
- **Examinations:** All 22 examinations inherit their conducting organisation's verified branding; `BrandingAsset` supports exam-specific overrides whenever an official exam-specific logo is added.
