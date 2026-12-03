# EXAMPROFILE — SALARY CALCULATOR VERIFICATION

- **Engine:** `src/lib/salaryCalculator.ts` (`calculateDeterministicSalary`, `SALARY_RATE_SCHEDULES`)
- **UI Component:** `src/components/jobs/SalaryCalculatorWidget.tsx`
- **Data Source:** PostgreSQL `PostSalary` via `/api/v1/recruitments/[id]/posts` with cycle-level `Recruitment.basicPay` fallback.

## Verified Calculations (Live Browser & Unit Tests)
1. **SSC CGL 2026 — Assistant Audit Officer (AAO, Level 8, City Class X, 53% DA):**
   - Official Basic Pay: `₹47,600` | Est. Gross: `₹98,124` | Est. In-Hand: `₹90,391`
2. **SSC CGL 2026 — Assistant Section Officer (ASO, Level 7, City Class Y, 50% DA):**
   - Official Basic Pay: `₹44,900` | Est. Gross: `₹86,232` | Est. In-Hand: `₹79,047`
3. **SSC CGL 2026 — Auditor (Level 5, City Class Z, 50% DA):**
   - Official Basic Pay: `₹29,200` | DA: `₹14,600` | HRA: `₹2,628` | TA: `₹5,400` | Gross: `₹51,828` | Deductions: `-₹4,830` | Est. In-Hand: `₹46,998`
4. **SSC CGL 2026 — Tax Assistant (Level 4, City Class Y, 50% DA):**
   - Official Basic Pay: `₹25,500` | Est. Gross: `₹48,240` | Est. In-Hand: `₹43,965`
5. **SSC GD Constable 2026 (Level 3, City Class Y):**
   - Official Basic Pay: `₹21,700` | Est. Gross: `₹43,049` | Est. In-Hand: `₹39,279`
6. **Unavailable Basic Pay (`basicPay <= 0`):**
   - Displays explicit limitation notice: *"Official basic pay for this selection is currently unavailable in the structured pay matrix."*
