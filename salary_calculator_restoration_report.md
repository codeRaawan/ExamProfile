# SALARY CALCULATOR RESTORATION REPORT

## 1. Historical Implementation & Regression
- **Original Engine (`src/lib/salaryCalculator.ts`, commit `7e2f803`)**:
  - Deterministic formula using `SALARY_RATE_SCHEDULES` (`cpc7-2026-h2`: 53% DA, X=30%/Y=20%/Z=10% HRA, TA base ₹7,200 for Level 6–12 or ₹3,600 standard + DA on TA, NPS 10% of `basicPay + DA`, CGHS ₹450; `cpc7-2025-h1`: 50% DA, X=27%/Y=18%/Z=9% HRA).
- **Original Widget (`src/components/jobs/SalaryCalculatorWidget.tsx`, commit `7e2f803`)**:
  - Accepted only cycle-level `{ basicPay, payLevel }`.
- **Why It Disappeared**:
  - In `51c049c`, `RecruitmentDetailClient.tsx` switched to `<DynamicProfileRenderer document={publishedDrpe} />` whenever a recruitment had a published DRPE config. Because all 23 recruitments in PostgreSQL were published with DRPE configs lacking a `salary_calculator` component, `SalaryCalculatorWidget` was never rendered on any public recruitment page.

## 2. Restoration & Post-Specific Enhancement
- `SalaryCalculatorWidget` is now rendered in **both** the `Posts & Salary` tab and a dedicated `Salary Calculator` tab for every recruitment.
- Added `posts?: RecruitmentPost[]` support:
  - Renders a **Post Selector** dropdown (`Select post for salary calculation`) populated from PostgreSQL `/api/v1/recruitments/[id]/posts`.
  - Uses the selected post's `salary.basicPay`, `salary.payLevel`, `salary.source`, and `salary.verificationStatus` instead of a single generic cycle estimate.
  - Clearly labels **Official Basic Pay**, **Official Source** + `VerificationBadge`, **User-Selected Assumptions** (City Class X/Y/Z and DA/HRA Rate Schedule), and **Calculated Estimates** (`DA`, `HRA`, `TA`, `Est. Gross`, `Deductions (NPS/CGHS)`, `Est. In-Hand`).
  - Displays an explicit limitation notice when `basicPay <= 0` instead of fabricating pay numbers.

## 3. Verification
- **Unit & UI Tests (`src/test/uiRegressionRestoration.test.tsx`)**:
  - Verified Level 7 (`₹44,900`) vs Level 4 (`₹25,500`) post switching and City Class X vs Z HRA recalculation.
  - Verified explicit unavailable-pay limitation notice when `basicPay` is `0`.
- **Live Browser Verification (`/jobs/ssc-cgl-2026`)**:
  - Initial `Assistant Audit Officer (AAO)` (Level 8, City Class X): Basic Pay `₹47,600`, DA `₹25,228`, HRA `₹14,280`, Est. Gross `₹98,124`, Est. In-Hand `₹90,391`.
  - Switched to `Auditor (CAG / CGDA)` (Level 5, City Class Z): Basic Pay `₹29,200`, DA `₹15,476`, HRA `₹2,920`, Est. Gross `₹53,104`, Est. In-Hand `₹48,186`.
