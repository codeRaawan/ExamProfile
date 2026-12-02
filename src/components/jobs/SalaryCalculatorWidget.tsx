"use client";

import React, { useMemo, useState } from "react";
import { Calculator, Info } from "lucide-react";
import { ClayCard, VerificationBadge } from "@/components/ui/ClayPrimitives";
import {
  calculateDeterministicSalary,
  CityClass,
  SALARY_RATE_SCHEDULES,
} from "@/lib/salaryCalculator";
import type { RecruitmentPost } from "@/types/examprofile";

export function SalaryCalculatorWidget({
  basicPay,
  payLevel,
  posts = [],
}: {
  basicPay: number;
  payLevel: string;
  posts?: RecruitmentPost[];
}) {
  const postsWithSalary = useMemo(
    () => posts.filter((p) => p.salary && p.salary.basicPay > 0),
    [posts]
  );

  const [selectedPostId, setSelectedPostId] = useState<string>("__default__");
  const [cityClass, setCityClass] = useState<CityClass>("X");
  const [scheduleId, setScheduleId] = useState(SALARY_RATE_SCHEDULES[0].id);

  const activePost = useMemo(() => {
    if (selectedPostId === "__default__") {
      return postsWithSalary[0] ?? null;
    }
    return posts.find((p) => p.id === selectedPostId) ?? postsWithSalary[0] ?? null;
  }, [posts, postsWithSalary, selectedPostId]);

  const effectiveBasicPay =
    activePost && activePost.salary.basicPay > 0 ? activePost.salary.basicPay : basicPay;
  const effectivePayLevel =
    activePost && activePost.salary.payLevel ? activePost.salary.payLevel : payLevel;
  const effectiveSource =
    activePost?.salary?.source || "Official Notification Pay Matrix";
  const effectiveVerification = activePost?.salary?.verificationStatus ?? "UNVERIFIED";

  const hasValidBasicPay = Number.isFinite(effectiveBasicPay) && effectiveBasicPay > 0;

  const calc = useMemo(
    () =>
      calculateDeterministicSalary({
        basicPay: hasValidBasicPay ? effectiveBasicPay : 0,
        payLevel: effectivePayLevel,
        cityClass,
        scheduleId,
      }),
    [effectiveBasicPay, effectivePayLevel, cityClass, scheduleId, hasValidBasicPay]
  );

  return (
    <ClayCard className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Calculator className="h-5 w-5 text-[#7357D9] mt-0.5 shrink-0" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#142B50]">
                Deterministic Salary Calculator
              </h3>
              <VerificationBadge status={effectiveVerification} />
            </div>
            <p className="text-xs text-[#78849A] mt-0.5">
              Effective from {calc.effectiveFrom} · Official basic pay ({effectivePayLevel || "Pay Level"})
              combined with user-selected city HRA &amp; DA assumptions.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {posts.length > 0 && (
            <select
              aria-label="Select post for salary calculation"
              value={activePost ? activePost.id : "__default__"}
              onChange={(e) => setSelectedPostId(e.target.value)}
              className="px-3 py-1.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[10px] font-semibold max-w-[260px]"
            >
              {posts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.postName} ({p.salary.payLevel || "Pay Level N/A"})
                </option>
              ))}
            </select>
          )}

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

      {!hasValidBasicPay ? (
        <div className="p-4 rounded-[14px] bg-[#E6A23C]/10 border border-[#E6A23C]/30 text-xs text-[#142B50] flex items-start gap-2">
          <Info className="h-4 w-4 text-[#E6A23C] shrink-0 mt-0.5" />
          <span>
            Official basic pay for this selection is currently unavailable in the structured pay
            matrix. Please refer to the official notification before estimating allowances.
          </span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 text-xs">
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">Official Basic Pay</span>
              <span className="font-bold text-[#142B50] text-sm">
                ₹{calc.officialBasicPay.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="p-3 rounded-[14px] bg-[#F8F9FD] border border-[#E8EBF3]">
              <span className="text-[#78849A] block">DA (Estimated)</span>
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
              <span className="text-[#78849A] block">Est. Gross</span>
              <span className="font-bold text-[#142B50] text-sm">
                ₹{calc.estimatedGrossPay.toLocaleString("en-IN")}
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

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#78849A] pt-1">
            <span>
              <strong>Official Source:</strong> {effectiveSource}
              {activePost?.salary?.allowances ? ` · Allowances: ${activePost.salary.allowances}` : ""}
            </span>
            <span>
              <strong>Disclaimer:</strong> DA/HRA/TA/NPS values are calculated estimates based on{" "}
              {calc.scheduleLabel}.
            </span>
          </div>
        </>
      )}
    </ClayCard>
  );
}
