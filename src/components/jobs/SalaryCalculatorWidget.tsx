"use client";

import React, { useState } from "react";
import { Calculator } from "lucide-react";
import { ClayCard } from "@/components/ui/ClayPrimitives";
import {
  calculateDeterministicSalary,
  CityClass,
  SALARY_RATE_SCHEDULES,
} from "@/lib/salaryCalculator";

export function SalaryCalculatorWidget({
  basicPay,
  payLevel,
}: {
  basicPay: number;
  payLevel: string;
}) {
  const [cityClass, setCityClass] = useState<CityClass>("X");
  const [scheduleId, setScheduleId] = useState(SALARY_RATE_SCHEDULES[0].id);

  const calc = calculateDeterministicSalary({
    basicPay,
    payLevel,
    cityClass,
    scheduleId,
  });

  return (
    <ClayCard className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calculator className="h-4.5 w-4.5 text-[#7357D9]" />
          <div>
            <h3 className="text-base font-bold text-[#142B50]">
              Deterministic Salary Calculator
            </h3>
            <p className="text-xs text-[#78849A]">
              Effective from {calc.effectiveFrom} · Distinguishes official basic pay from
              estimated allowances & deductions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Select posting city class"
            value={cityClass}
            onChange={(e) => setCityClass(e.target.value as CityClass)}
            className="px-3 py-1.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px] font-semibold"
          >
            <option value="X">City Class X (Metro — 30% HRA)</option>
            <option value="Y">City Class Y (Tier-2 — 20% HRA)</option>
            <option value="Z">City Class Z (Town/Rural — 10% HRA)</option>
          </select>

          <select
            aria-label="Select DA/HRA rate schedule"
            value={scheduleId}
            onChange={(e) => setScheduleId(e.target.value)}
            className="px-3 py-1.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px] font-semibold"
          >
            {SALARY_RATE_SCHEDULES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
        <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
          <span className="text-[#78849A] block">Official Basic Pay</span>
          <span className="font-bold text-[#142B50] text-sm">
            ₹{calc.officialBasicPay.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
          <span className="text-[#78849A] block">DA (Statutory)</span>
          <span className="font-bold text-[#142B50] text-sm">
            ₹{calc.daAmount.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
          <span className="text-[#78849A] block">HRA (Class {calc.cityClass})</span>
          <span className="font-bold text-[#142B50] text-sm">
            ₹{calc.hraAmount.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
          <span className="text-[#78849A] block">Transport (TA)</span>
          <span className="font-bold text-[#142B50] text-sm">
            ₹{calc.taAmount.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
          <span className="text-[#78849A] block">Deductions (NPS/CGHS)</span>
          <span className="font-bold text-[#DB5262] text-sm">
            -₹{calc.totalDeductions.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="p-3 rounded-[14px] bg-[#239B76]/12 border border-[#239B76]/25">
          <span className="text-[#239B76] font-semibold block">Est. In-Hand</span>
          <span className="font-bold text-[#239B76] text-base">
            ₹{calc.estimatedInHandPay.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </ClayCard>
  );
}
