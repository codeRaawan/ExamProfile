export type CityClass = "X" | "Y" | "Z";

export interface SalaryRateSchedule {
  id: string;
  label: string;
  effectiveFrom: string; // YYYY-MM-DD
  daPercent: number;
  hraRates: Record<CityClass, number>;
  taBaseByPayLevel: { high: number; standard: number };
  npsEmployeePercent: number;
  cghsDeduction: number;
}

export const SALARY_RATE_SCHEDULES: SalaryRateSchedule[] = [
  {
    id: "cpc7-2026-h2",
    label: "7th CPC — Jul 2026 Rate (53% DA Demo)",
    effectiveFrom: "2026-07-01",
    daPercent: 53,
    hraRates: { X: 30, Y: 20, Z: 10 },
    taBaseByPayLevel: { high: 7200, standard: 3600 },
    npsEmployeePercent: 10,
    cghsDeduction: 450,
  },
  {
    id: "cpc7-2025-h1",
    label: "7th CPC — Jan 2025 Rate (50% DA Demo)",
    effectiveFrom: "2025-01-01",
    daPercent: 50,
    hraRates: { X: 27, Y: 18, Z: 9 },
    taBaseByPayLevel: { high: 7200, standard: 3600 },
    npsEmployeePercent: 10,
    cghsDeduction: 450,
  },
];

export interface SalaryCalculationResult {
  officialBasicPay: number;
  cityClass: CityClass;
  scheduleLabel: string;
  effectiveFrom: string;
  daAmount: number;
  hraAmount: number;
  taAmount: number;
  estimatedGrossPay: number;
  npsDeduction: number;
  cghsDeduction: number;
  totalDeductions: number;
  estimatedInHandPay: number;
}

export function calculateDeterministicSalary(params: {
  basicPay: number;
  payLevel: string;
  cityClass: CityClass;
  scheduleId?: string;
}): SalaryCalculationResult {
  const schedule =
    SALARY_RATE_SCHEDULES.find((s) => s.id === params.scheduleId) ??
    SALARY_RATE_SCHEDULES[0];

  const daAmount = Math.round((params.basicPay * schedule.daPercent) / 100);
  const hraPercent = schedule.hraRates[params.cityClass];
  const hraAmount = Math.round((params.basicPay * hraPercent) / 100);

  const isHigherLevel = /Level\s*(6|7|8|9|10|11|12)/i.test(params.payLevel);
  const taBase = isHigherLevel
    ? schedule.taBaseByPayLevel.high
    : schedule.taBaseByPayLevel.standard;
  const taAmount = Math.round(taBase + (taBase * schedule.daPercent) / 100);

  const estimatedGrossPay = params.basicPay + daAmount + hraAmount + taAmount;
  const npsDeduction = Math.round(((params.basicPay + daAmount) * schedule.npsEmployeePercent) / 100);
  const totalDeductions = npsDeduction + schedule.cghsDeduction;
  const estimatedInHandPay = Math.max(0, estimatedGrossPay - totalDeductions);

  return {
    officialBasicPay: params.basicPay,
    cityClass: params.cityClass,
    scheduleLabel: schedule.label,
    effectiveFrom: schedule.effectiveFrom,
    daAmount,
    hraAmount,
    taAmount,
    estimatedGrossPay,
    npsDeduction,
    cghsDeduction: schedule.cghsDeduction,
    totalDeductions,
    estimatedInHandPay,
  };
}
