"use client";

import React, { useState } from "react";
import { CheckCircle2, UserCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { EDUCATION_LABELS } from "@/lib/eligibilityEngine";
import { calculateProfileCompletion } from "@/lib/jobFilters";
import { userProfileSchema } from "@/lib/validation";
import {
  EducationLevel,
  RecruitmentCategory,
  SocialCategory,
  UserProfile,
} from "@/types/examprofile";

const EXAM_PREFS: RecruitmentCategory[] = [
  "SSC",
  "UPSC",
  "BPSC",
  "RAILWAY",
  "BANKING",
  "BIHAR_STATE",
  "OTHER_STATE_PSC",
  "DEFENCE",
  "TEACHING",
  "PSU",
];

const STATE_PREFS = [
  "All India",
  "Bihar",
  "Uttar Pradesh",
  "Delhi",
  "Maharashtra",
  "Rajasthan",
  "Madhya Pradesh",
];

export default function ProfilePage() {
  const { profile, updateProfile } = useExamProfile();
  const [form, setForm] = useState<UserProfile>(profile);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const completion = calculateProfileCompletion(form);

  const toggleExam = (cat: RecruitmentCategory) => {
    setForm((prev) => ({
      ...prev,
      preferredExams: prev.preferredExams.includes(cat)
        ? prev.preferredExams.filter((c) => c !== cat)
        : [...prev.preferredExams, cat],
    }));
  };

  const toggleState = (st: string) => {
    setForm((prev) => ({
      ...prev,
      preferredStates: prev.preferredStates.includes(st)
        ? prev.preferredStates.filter((s) => s !== st)
        : [...prev.preferredStates, st],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = userProfileSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your profile fields.");
      return;
    }
    setError(null);
    updateProfile({ ...form, ...parsed.data });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <AppShell
      title="Aspirant Profile"
      subtitle="Feeds your personalized dashboard and deterministic eligibility calculator"
    >
      <ClayCard className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-5 w-5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">
              Profile Completion: {completion.percentage}%
            </h2>
          </div>
          {completion.missingFields.length > 0 && (
            <span className="text-xs text-[#78849A]">
              Missing: {completion.missingFields.join(", ")}
            </span>
          )}
        </div>
        <div className="w-full h-3 rounded-full bg-[#F3F5FA] overflow-hidden border border-[#E8EBF3]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#142B50] to-[#7357D9] transition-all"
            style={{ width: `${completion.percentage}%` }}
          />
        </div>
      </ClayCard>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="p-3.5 rounded-[14px] bg-[#DB5262]/10 text-[#DB5262] text-sm font-semibold">
            {error}
          </div>
        )}

        <ClayCard className="space-y-4">
          <h3 className="text-base font-bold text-[#142B50]">Personal & Category Details</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as SocialCategory })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                <option value="UR">General (UR)</option>
                <option value="OBC">OBC (NCL)</option>
                <option value="EWS">EWS</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Gender</label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as UserProfile["gender"] })
                }
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Domicile State
              </label>
              <input
                type="text"
                value={form.domicileState}
                onChange={(e) => setForm({ ...form, domicileState: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Nationality</label>
              <input
                type="text"
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Highest Qualification
              </label>
              <select
                value={form.highestQualification}
                onChange={(e) =>
                  setForm({
                    ...form,
                    highestQualification: e.target.value as EducationLevel,
                  })
                }
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                {Object.entries(EDUCATION_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Qualification Completion Date
              </label>
              <input
                type="date"
                value={form.qualificationCompletionDate}
                onChange={(e) =>
                  setForm({ ...form, qualificationCompletionDate: e.target.value })
                }
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-[#142B50] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPwbd}
              onChange={(e) => setForm({ ...form, isPwbd: e.target.checked })}
              className="h-4 w-4 accent-[#7357D9]"
            />
            Person with Benchmark Disability (PwBD)
          </label>
        </ClayCard>

        <ClayCard className="space-y-4">
          <h3 className="text-base font-bold text-[#142B50]">Exam & State Preferences</h3>
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#78849A] block">Preferred Exams</span>
            <div className="flex flex-wrap gap-2">
              {EXAM_PREFS.map((cat) => {
                const active = form.preferredExams.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleExam(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      active ? "clay-inset-violet text-[#7357D9]" : "bg-[#F3F5FA] text-[#78849A]"
                    }`}
                  >
                    {cat.replace("_", " ")}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#78849A] block">Preferred States</span>
            <div className="flex flex-wrap gap-2">
              {STATE_PREFS.map((st) => {
                const active = form.preferredStates.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleState(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      active ? "clay-inset-violet text-[#7357D9]" : "bg-[#F3F5FA] text-[#78849A]"
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>
        </ClayCard>

        <div className="flex items-center gap-3">
          <ClayButton type="submit" variant="primary">
            Save Profile Changes
          </ClayButton>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#239B76]">
              <CheckCircle2 className="h-4 w-4" /> Profile saved to localStorage
            </span>
          )}
        </div>
      </form>
    </AppShell>
  );
}
