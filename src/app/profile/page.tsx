"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { computeMasterProfileCompleteness } from "@/lib/profileCompleteness";
import { mapApiProfileToUserProfile } from "@/lib/profileMapper";
import {
  DocumentReadinessStatus,
  EducationLevel,
  RecruitmentCategory,
  SocialCategory,
  UserEducationRecord,
  UserLanguageSkillRecord,
  UserProfile,
  UserQualificationRecord,
  UserWorkExperienceRecord,
} from "@/types/examprofile";
import {
  Award,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  GraduationCap,
  HeartPulse,
  Languages,
  Plus,
  Save,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
} from "lucide-react";

const EXAM_CATEGORIES: { id: RecruitmentCategory; label: string }[] = [
  { id: "UPSC", label: "UPSC" },
  { id: "SSC", label: "SSC" },
  { id: "BPSC", label: "BPSC" },
  { id: "BANKING", label: "Banking (IBPS/SBI)" },
  { id: "RAILWAY", label: "Railway (RRB)" },
  { id: "TEACHING", label: "Teaching (CTET/KVS)" },
  { id: "DEFENCE", label: "Defence / Police" },
  { id: "BIHAR_STATE", label: "Bihar State" },
  { id: "OTHER_STATE_PSC", label: "Other State PSC (UP/MP/RJ)" },
  { id: "PSU", label: "PSU (GATE)" },
];

const STATES = [
  "All India",
  "Bihar",
  "Uttar Pradesh",
  "Delhi",
  "Maharashtra",
  "Madhya Pradesh",
  "Rajasthan",
  "West Bengal",
  "Tamil Nadu",
  "Karnataka",
  "Gujarat",
  "Jharkhand",
  "Haryana",
  "Punjab",
  "Odisha",
  "Assam",
  "Kerala",
];

const DOCUMENT_CHECKLIST_ITEMS: Array<{ key: string; label: string; hint: string }> = [
  { key: "photograph", label: "Passport Photograph", hint: "Recent colour photo per SSC/UPSC spec" },
  { key: "signature", label: "Scanned Signature", hint: "Black/blue ink on white paper" },
  { key: "govId", label: "Aadhaar / Photo ID", hint: "Valid government photo identity" },
  { key: "tenthMarksheet", label: "10th Marksheet & Certificate", hint: "Proof of Date of Birth" },
  { key: "twelfthMarksheet", label: "12th / Diploma Marksheet", hint: "Intermediate qualification" },
  { key: "degreeCertificate", label: "Degree / Provisional Certificate", hint: "Graduation / PG proof" },
  { key: "casteCertificate", label: "Caste / OBC-NCL / EWS Certificate", hint: "Required if claiming reservation" },
  { key: "domicileCertificate", label: "Domicile / Residence Certificate", hint: "Required for State PSC quotas" },
  { key: "pwbdCertificate", label: "PwBD / UDID Certificate", hint: "Required if claiming PwBD relaxation" },
  { key: "esmOrNoc", label: "ESM Discharge / Govt NOC", hint: "Required for Ex-Servicemen / Govt employees" },
];

const STEPS = [
  { id: "identity", label: "1. Identity", icon: User },
  { id: "reservation", label: "2. Reservation", icon: ShieldCheck },
  { id: "education", label: "3. Education", icon: GraduationCap },
  { id: "skills", label: "4. Skills", icon: Award },
  { id: "experience", label: "5. Experience", icon: Briefcase },
  { id: "physical", label: "6. Physical", icon: HeartPulse },
  { id: "defence", label: "7. Defence", icon: Shield },
  { id: "preferences", label: "8. Languages & Goals", icon: Languages },
  { id: "documents", label: "9. Documents", icon: FileCheck2 },
] as const;

type StepId = (typeof STEPS)[number]["id"];

function ProfileMasterContent() {
  const { profile, updateProfile } = useExamProfile();
  const searchParams = useSearchParams();
  const requestedStep = searchParams.get("step") as StepId | null;

  const [activeStep, setActiveStep] = useState<StepId>(
    requestedStep && STEPS.some((s) => s.id === requestedStep) ? requestedStep : "identity"
  );
  const [form, setForm] = useState<UserProfile>(profile);
  const [loadingApi, setLoadingApi] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [newQualInput, setNewQualInput] = useState("");
  const [newQualifiedExamInput, setNewQualifiedExamInput] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/profile", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.profile) {
          const mapped = mapApiProfileToUserProfile(data.profile);
          setForm(mapped);
          updateProfile(mapped);
        }
      })
      .catch(() => {
        // Fallback to context profile
      })
      .finally(() => {
        if (active) setLoadingApi(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const completeness = useMemo(() => computeMasterProfileCompleteness(form), [form]);

  const currentStepIdx = STEPS.findIndex((s) => s.id === activeStep);

  const handleSave = async (advanceToNext = false) => {
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      setError("Full Name is required (at least 2 characters).");
      setActiveStep("identity");
      return;
    }

    setSaving(true);
    setError(null);
    setSavedMsg(null);

    try {
      const payload = {
        ...form,
        dateOfBirth: form.dateOfBirth || null,
        qualificationCompletionDate: form.qualificationCompletionDate || null,
        gender: form.gender || null,
        domicileState: form.domicileState || null,
        additionalQualifications: form.additionalQualifications ?? [],
        preferredExams: form.preferredExams ?? [],
        preferredStates: form.preferredStates ?? [],
        qualifiedExams: form.qualifiedExams ?? [],
        preferredPosts: form.preferredPosts ?? [],
        preferredDepartments: form.preferredDepartments ?? [],
        educations: form.educations ?? [],
        qualifications: form.qualifications ?? [],
        workExperiences: form.workExperiences ?? [],
        languageSkills: form.languageSkills ?? [],
        physicalProfile: form.physicalProfile ?? null,
        defenceProfile: form.defenceProfile ?? null,
        documentReadiness: form.documentReadiness ?? {},
      };

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to save profile.");
        return;
      }

      if (data?.profile) {
        const mapped = mapApiProfileToUserProfile(data.profile);
        setForm(mapped);
        updateProfile(mapped);
      }

      setSavedMsg("Candidate Master Profile saved to PostgreSQL.");
      setTimeout(() => setSavedMsg(null), 3500);

      if (advanceToNext && currentStepIdx < STEPS.length - 1) {
        setActiveStep(STEPS[currentStepIdx + 1].id);
      }
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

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

  const addEducationRow = () => {
    const nextRow: UserEducationRecord = {
      level: "GRADUATE",
      degreeName: "",
      stream: "",
      institution: "",
      boardOrUniversity: "",
      modeOfStudy: "REGULAR",
      status: "COMPLETED",
      passingYear: new Date().getFullYear(),
      completionDate: "",
      percentage: null,
      cgpa: null,
      subjects: [],
      isHighest: (form.educations?.length ?? 0) === 0,
    };
    setForm((prev) => ({ ...prev, educations: [...(prev.educations ?? []), nextRow] }));
  };

  const updateEducationRow = (idx: number, patch: Partial<UserEducationRecord>) => {
    setForm((prev) => ({
      ...prev,
      educations: (prev.educations ?? []).map((row, i) => (i === idx ? { ...row, ...patch } : row)),
    }));
  };

  const removeEducationRow = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      educations: (prev.educations ?? []).filter((_, i) => i !== idx),
    }));
  };

  const addQualificationRow = () => {
    const nextRow: UserQualificationRecord = {
      type: "CERTIFICATION",
      title: "",
      issuingBody: "",
      streamOrTrade: "",
      status: "COMPLETED",
      completionDate: "",
      scoreOrGrade: "",
    };
    setForm((prev) => ({ ...prev, qualifications: [...(prev.qualifications ?? []), nextRow] }));
  };

  const addExperienceRow = () => {
    const nextRow: UserWorkExperienceRecord = {
      organizationName: "",
      sector: "PRIVATE",
      designation: "",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "",
      isCurrent: false,
      totalMonths: 12,
      payLevelOrGrade: "",
      isRelevantGovtService: false,
      description: "",
    };
    setForm((prev) => ({
      ...prev,
      workExperiences: [...(prev.workExperiences ?? []), nextRow],
    }));
  };

  const addLanguageRow = () => {
    const nextRow: UserLanguageSkillRecord = {
      language: "",
      canRead: true,
      canWrite: true,
      canSpeak: true,
      studiedUpToClass: "10th",
      isMotherTongue: false,
    };
    setForm((prev) => ({
      ...prev,
      languageSkills: [...(prev.languageSkills ?? []), nextRow],
    }));
  };

  const setDocStatus = (key: string, status: DocumentReadinessStatus) => {
    setForm((prev) => ({
      ...prev,
      documentReadiness: {
        ...(prev.documentReadiness ?? {}),
        [key]: status,
      },
    }));
  };

  return (
    <AppShell
      title="Candidate Master Profile"
      subtitle="Structured single-source profile powering deterministic eligibility checks across all Indian government exams"
    >
      {/* Completeness Overview */}
      <ClayCard className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <UserCheck className="h-5 w-5 text-[#7357D9]" />
            <div>
              <h2 className="text-base font-bold text-[#142B50]">
                Master Profile Completeness: {completeness.percentage}%
              </h2>
              <p className="text-xs text-[#78849A]">
                {completeness.completedSections} of {completeness.applicableSections} applicable
                sections complete{" "}
                {loadingApi ? "· Syncing with PostgreSQL..." : "· PostgreSQL synced"}
              </p>
            </div>
          </div>
          {completeness.missingFields.length > 0 ? (
            <span className="text-xs text-[#D68B22] font-semibold">
              Missing: {completeness.missingFields.join(", ")}
            </span>
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#179469]/12 text-[#179469] text-xs font-semibold">
              Ready for Eligibility Matching
            </span>
          )}
        </div>

        <div className="w-full h-3 rounded-full bg-[#F3F5FA] overflow-hidden border border-[#E8EBF3]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#142B50] to-[#7357D9] transition-all"
            style={{ width: `${completeness.percentage}%` }}
          />
        </div>

        {/* Step Navigation Pills */}
        <div className="flex flex-wrap gap-2 pt-1">
          {STEPS.map((step) => {
            const Icon = step.icon;
            const sec = completeness.sections.find(
              (s) => s.id === step.id || (step.id === "preferences" && s.id === "languages")
            );
            const isActive = activeStep === step.id;
            const statusTone =
              sec?.status === "COMPLETED"
                ? "text-[#179469]"
                : sec?.status === "INCOMPLETE"
                ? "text-[#D68B22]"
                : "text-[#78849A]";
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveStep(step.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-[14px] text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[#142B50] text-white shadow-sm"
                    : "bg-[#F3F5FA] text-[#4F5D75] hover:bg-[#E8EBF3]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{step.label}</span>
                {!isActive && sec && (
                  <span className={`text-[10px] font-bold ${statusTone}`}>
                    {sec.status === "COMPLETED"
                      ? "✓"
                      : sec.status === "NOT_APPLICABLE"
                      ? "N/A"
                      : sec.status === "INCOMPLETE"
                      ? "!"
                      : ""}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </ClayCard>

      {error && (
        <div className="p-3.5 rounded-[14px] bg-[#DB5262]/10 text-[#DB5262] text-sm font-semibold">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="p-3.5 rounded-[14px] bg-[#179469]/10 text-[#179469] text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {savedMsg}
        </div>
      )}

      {/* Step 1: Identity & Contact */}
      {activeStep === "identity" && (
        <ClayCard className="space-y-4">
          <h3 className="text-base font-bold text-[#142B50]">1. Identity & Contact Details</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Full Name *</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
                required
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Date of Birth *
              </label>
              <input
                type="date"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Gender *</label>
              <select
                value={form.gender}
                onChange={(e) =>
                  setForm({ ...form, gender: e.target.value as UserProfile["gender"] })
                }
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Father&apos;s Name
              </label>
              <input
                type="text"
                value={form.fatherName ?? ""}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Mother&apos;s Name
              </label>
              <input
                type="text"
                value={form.motherName ?? ""}
                onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Nationality *
              </label>
              <input
                type="text"
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Domicile State *
              </label>
              <select
                value={form.domicileState}
                onChange={(e) => setForm({ ...form, domicileState: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="">Select Domicile State</option>
                {STATES.filter((s) => s !== "All India").map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                value={form.mobileNumber ?? ""}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                placeholder="+91 98XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Marital Status
              </label>
              <select
                value={form.maritalStatus ?? ""}
                onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="">Select</option>
                <option value="UNMARRIED">Unmarried</option>
                <option value="MARRIED">Married</option>
                <option value="WIDOWED">Widowed</option>
                <option value="DIVORCED">Divorced</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Permanent District
              </label>
              <input
                type="text"
                value={form.permanentDistrict ?? ""}
                onChange={(e) => setForm({ ...form, permanentDistrict: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Permanent PIN Code
              </label>
              <input
                type="text"
                value={form.permanentPinCode ?? ""}
                onChange={(e) => setForm({ ...form, permanentPinCode: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.domicileCertificateAvailable)}
                onChange={(e) =>
                  setForm({ ...form, domicileCertificateAvailable: e.target.checked })
                }
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              Domicile Certificate Available
            </label>
          </div>
        </ClayCard>
      )}

      {/* Step 2: Reservation & Quotas */}
      {activeStep === "reservation" && (
        <ClayCard className="space-y-4">
          <h3 className="text-base font-bold text-[#142B50]">
            2. Reservation, Category & Special Quotas
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Social Category *
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as SocialCategory,
                    isEws: e.target.value === "EWS",
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="UR">UR / General</option>
                <option value="OBC">OBC (Non-Creamy Layer)</option>
                <option value="EWS">EWS</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Caste Certificate Issuing State
              </label>
              <input
                type="text"
                value={form.casteCertificateState ?? ""}
                onChange={(e) => setForm({ ...form, casteCertificateState: e.target.value })}
                placeholder="e.g. Bihar, Central"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Certificate Issue Year
              </label>
              <input
                type="number"
                value={form.casteCertificateIssueYear ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    casteCertificateIssueYear: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="e.g. 2026"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>

            {form.category === "OBC" && (
              <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.obcNonCreamyLayer)}
                  onChange={(e) => setForm({ ...form, obcNonCreamyLayer: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#7357D9]"
                />
                OBC Non-Creamy Layer (NCL)
              </label>
            )}

            {form.category === "EWS" && (
              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  EWS Valid Financial Year
                </label>
                <input
                  type="number"
                  value={form.ewsCertificateValidYear ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      ewsCertificateValidYear: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder="2026"
                  className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
                />
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-[#E8EBF3]">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPwbd}
                onChange={(e) => setForm({ ...form, isPwbd: e.target.checked })}
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              PwBD Candidate (Benchmark Disability)
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isExServiceman)}
                onChange={(e) => setForm({ ...form, isExServiceman: e.target.checked })}
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              Ex-Serviceman (ESM)
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isCentralGovtEmployee)}
                onChange={(e) => setForm({ ...form, isCentralGovtEmployee: e.target.checked })}
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              Central Govt Civilian Employee
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isStateGovtEmployee)}
                onChange={(e) => setForm({ ...form, isStateGovtEmployee: e.target.checked })}
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              State Govt Employee
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isWidowDivorcedWoman)}
                onChange={(e) => setForm({ ...form, isWidowDivorcedWoman: e.target.checked })}
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              Widow / Divorced Woman Quota
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isSportsQuota)}
                onChange={(e) => setForm({ ...form, isSportsQuota: e.target.checked })}
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              Meritorious Sports Quota
            </label>
          </div>

          {form.isPwbd && (
            <div className="grid sm:grid-cols-3 gap-4 pt-2 text-sm">
              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  PwBD Category Type
                </label>
                <input
                  type="text"
                  value={form.pwbdType ?? ""}
                  onChange={(e) => setForm({ ...form, pwbdType: e.target.value })}
                  placeholder="OH / VH / HH / MD"
                  className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#78849A] block mb-1">
                  Disability Percentage (%)
                </label>
                <input
                  type="number"
                  min={40}
                  max={100}
                  value={form.pwbdPercentage ?? ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      pwbdPercentage: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.pwbdScribeRequired)}
                  onChange={(e) => setForm({ ...form, pwbdScribeRequired: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#7357D9]"
                />
                Scribe Required
              </label>
            </div>
          )}
        </ClayCard>
      )}

      {/* Step 3: Education History */}
      {activeStep === "education" && (
        <ClayCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#142B50]">3. Education History</h3>
            <ClayButton type="button" variant="secondary" onClick={addEducationRow}>
              <Plus className="h-4 w-4" />
              Add Qualification
            </ClayButton>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Highest Qualification *
              </label>
              <select
                value={form.highestQualification}
                onChange={(e) =>
                  setForm({ ...form, highestQualification: e.target.value as EducationLevel })
                }
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="TENTH">10th Pass</option>
                <option value="TWELFTH">12th Pass</option>
                <option value="DIPLOMA">Diploma / ITI</option>
                <option value="GRADUATE">Graduate (Bachelor&apos;s)</option>
                <option value="POST_GRADUATE">Post Graduate (Master&apos;s)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Degree / Stream
              </label>
              <input
                type="text"
                value={form.degree ?? ""}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
                placeholder="e.g. B.Tech CSE, B.A. History"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Board / University
              </label>
              <input
                type="text"
                value={form.university ?? ""}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
                placeholder="e.g. Delhi University, CBSE"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Education Status
              </label>
              <select
                value={form.educationStatus ?? "COMPLETED"}
                onChange={(e) => setForm({ ...form, educationStatus: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="COMPLETED">Completed</option>
                <option value="PURSUING">Pursuing (Final Year)</option>
                <option value="RESULT_AWAITED">Result Awaited</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Completion Date
              </label>
              <input
                type="date"
                value={form.qualificationCompletionDate}
                onChange={(e) =>
                  setForm({ ...form, qualificationCompletionDate: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Passing Year
              </label>
              <input
                type="number"
                value={form.passingYear ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    passingYear: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="2024"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
          </div>

          {(form.educations ?? []).length > 0 && (
            <div className="space-y-3 pt-3 border-t border-[#E8EBF3]">
              <p className="text-xs font-bold uppercase tracking-wide text-[#78849A]">
                Detailed Education Records (10th, 12th, Graduation, PG)
              </p>
              {(form.educations ?? []).map((edu, idx) => (
                <div
                  key={edu.id ?? idx}
                  className="p-4 rounded-[18px] bg-[#F3F5FA] border border-[#E8EBF3] grid sm:grid-cols-3 gap-3 text-sm"
                >
                  <select
                    value={edu.level}
                    onChange={(e) =>
                      updateEducationRow(idx, { level: e.target.value as EducationLevel })
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  >
                    <option value="TENTH">10th</option>
                    <option value="TWELFTH">12th</option>
                    <option value="DIPLOMA">Diploma</option>
                    <option value="GRADUATE">Graduate</option>
                    <option value="POST_GRADUATE">Post Graduate</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Degree / Course *"
                    value={edu.degreeName}
                    onChange={(e) => updateEducationRow(idx, { degreeName: e.target.value })}
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <input
                    type="text"
                    placeholder="Institution / Board *"
                    value={edu.institution}
                    onChange={(e) => updateEducationRow(idx, { institution: e.target.value })}
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <input
                    type="text"
                    placeholder="Stream / Subjects (comma-separated)"
                    value={(edu.subjects ?? []).join(", ")}
                    onChange={(e) =>
                      updateEducationRow(idx, {
                        subjects: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <select
                    value={edu.status}
                    onChange={(e) => updateEducationRow(idx, { status: e.target.value })}
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  >
                    <option value="COMPLETED">Completed</option>
                    <option value="PURSUING">Pursuing</option>
                    <option value="RESULT_AWAITED">Result Awaited</option>
                  </select>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      placeholder="% Marks"
                      value={edu.percentage ?? ""}
                      onChange={(e) =>
                        updateEducationRow(idx, {
                          percentage: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="w-full px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                    />
                    <button
                      type="button"
                      onClick={() => removeEducationRow(idx)}
                      className="p-2 rounded-[12px] text-[#DB5262] hover:bg-[#DB5262]/10 cursor-pointer"
                      aria-label="Remove education record"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ClayCard>
      )}

      {/* Step 4: Additional Qualifications & Technical Skills */}
      {activeStep === "skills" && (
        <ClayCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#142B50]">
              4. Additional Qualifications, Typing & Exam Certifications
            </h3>
            <ClayButton type="button" variant="secondary" onClick={addQualificationRow}>
              <Plus className="h-4 w-4" />
              Add Certificate / Exam
            </ClayButton>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                English Typing (WPM)
              </label>
              <input
                type="number"
                value={form.typingEnglishWpm ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    typingEnglishWpm: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="e.g. 35"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Hindi Typing (WPM)
              </label>
              <input
                type="number"
                value={form.typingHindiWpm ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    typingHindiWpm: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="e.g. 30"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Shorthand (WPM)
              </label>
              <input
                type="number"
                value={form.shorthandSpeedWpm ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    shorthandSpeedWpm: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="e.g. 80"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.hasCccCertificate)}
                onChange={(e) => setForm({ ...form, hasCccCertificate: e.target.checked })}
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              NIELIT CCC Certificate
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Qualified National/State Exams (e.g., CTET, GATE, NET)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newQualifiedExamInput}
                  onChange={(e) => setNewQualifiedExamInput(e.target.value)}
                  placeholder="e.g. CTET Paper 1, GATE CS"
                  className="flex-1 px-3.5 py-2 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3] text-sm"
                />
                <ClayButton
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (!newQualifiedExamInput.trim()) return;
                    setForm((prev) => ({
                      ...prev,
                      qualifiedExams: [...(prev.qualifiedExams ?? []), newQualifiedExamInput.trim()],
                    }));
                    setNewQualifiedExamInput("");
                  }}
                >
                  Add
                </ClayButton>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {(form.qualifiedExams ?? []).map((ex) => (
                  <span
                    key={ex}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#7357D9]/10 text-[#7357D9] text-xs font-semibold"
                  >
                    {ex}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          qualifiedExams: (prev.qualifiedExams ?? []).filter((x) => x !== ex),
                        }))
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Additional Certifications / Trades
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newQualInput}
                  onChange={(e) => setNewQualInput(e.target.value)}
                  placeholder="e.g. ITI Electrician, O-Level"
                  className="flex-1 px-3.5 py-2 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3] text-sm"
                />
                <ClayButton
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    if (!newQualInput.trim()) return;
                    setForm((prev) => ({
                      ...prev,
                      additionalQualifications: [
                        ...prev.additionalQualifications,
                        newQualInput.trim(),
                      ],
                    }));
                    setNewQualInput("");
                  }}
                >
                  Add
                </ClayButton>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.additionalQualifications.map((q) => (
                  <span
                    key={q}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F3F5FA] text-[#17243A] text-xs font-semibold"
                  >
                    {q}
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          additionalQualifications: prev.additionalQualifications.filter(
                            (x) => x !== q
                          ),
                        }))
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {(form.qualifications ?? []).length > 0 && (
            <div className="space-y-3 pt-3 border-t border-[#E8EBF3]">
              {(form.qualifications ?? []).map((qual, idx) => (
                <div
                  key={qual.id ?? idx}
                  className="p-3.5 rounded-[16px] bg-[#F3F5FA] grid sm:grid-cols-4 gap-3 text-sm"
                >
                  <select
                    value={qual.type}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        qualifications: (prev.qualifications ?? []).map((r, i) =>
                          i === idx ? { ...r, type: e.target.value } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  >
                    <option value="CERTIFICATION">Certification</option>
                    <option value="EXAM_QUALIFIED">Qualified Exam</option>
                    <option value="DIPLOMA">Diploma</option>
                    <option value="ITI">ITI Trade</option>
                    <option value="SKILL">Skill</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Title *"
                    value={qual.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        qualifications: (prev.qualifications ?? []).map((r, i) =>
                          i === idx ? { ...r, title: e.target.value } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <input
                    type="text"
                    placeholder="Issuing Body"
                    value={qual.issuingBody ?? ""}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        qualifications: (prev.qualifications ?? []).map((r, i) =>
                          i === idx ? { ...r, issuingBody: e.target.value } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Score / Grade"
                      value={qual.scoreOrGrade ?? ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          qualifications: (prev.qualifications ?? []).map((r, i) =>
                            i === idx ? { ...r, scoreOrGrade: e.target.value } : r
                          ),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          qualifications: (prev.qualifications ?? []).filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-2 text-[#DB5262] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ClayCard>
      )}

      {/* Step 5: Work Experience & Service History */}
      {activeStep === "experience" && (
        <ClayCard className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#142B50]">
                5. Work Experience & Government Service History
              </h3>
              <p className="text-xs text-[#78849A]">
                Optional for freshers. Used for PSU/Specialist roles and Govt Employee age
                relaxation.
              </p>
            </div>
            <ClayButton type="button" variant="secondary" onClick={addExperienceRow}>
              <Plus className="h-4 w-4" />
              Add Experience
            </ClayButton>
          </div>

          {(form.workExperiences ?? []).length === 0 ? (
            <div className="p-4 rounded-[16px] bg-[#F3F5FA] text-xs text-[#4F5D75]">
              No work experience entries added. Click &ldquo;Add Experience&rdquo; if you have
              prior employment or government service.
            </div>
          ) : (
            <div className="space-y-3">
              {(form.workExperiences ?? []).map((exp, idx) => (
                <div
                  key={exp.id ?? idx}
                  className="p-4 rounded-[16px] bg-[#F3F5FA] grid sm:grid-cols-3 gap-3 text-sm"
                >
                  <input
                    type="text"
                    placeholder="Organization Name *"
                    value={exp.organizationName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        workExperiences: (prev.workExperiences ?? []).map((r, i) =>
                          i === idx ? { ...r, organizationName: e.target.value } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <input
                    type="text"
                    placeholder="Designation *"
                    value={exp.designation}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        workExperiences: (prev.workExperiences ?? []).map((r, i) =>
                          i === idx ? { ...r, designation: e.target.value } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <select
                    value={exp.sector}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        workExperiences: (prev.workExperiences ?? []).map((r, i) =>
                          i === idx ? { ...r, sector: e.target.value } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  >
                    <option value="PRIVATE">Private</option>
                    <option value="CENTRAL_GOVT">Central Govt</option>
                    <option value="STATE_GOVT">State Govt</option>
                    <option value="PSU">PSU</option>
                    <option value="TEACHING">Teaching</option>
                    <option value="RESEARCH">Research</option>
                    <option value="DEFENCE">Defence</option>
                  </select>
                  <input
                    type="date"
                    value={exp.startDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        workExperiences: (prev.workExperiences ?? []).map((r, i) =>
                          i === idx ? { ...r, startDate: e.target.value } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <input
                    type="number"
                    placeholder="Total Months"
                    value={exp.totalMonths}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        workExperiences: (prev.workExperiences ?? []).map((r, i) =>
                          i === idx ? { ...r, totalMonths: Number(e.target.value || 0) } : r
                        ),
                      }))
                    }
                    className="px-3 py-2 rounded-[12px] bg-white border border-[#E8EBF3]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={exp.isRelevantGovtService}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            workExperiences: (prev.workExperiences ?? []).map((r, i) =>
                              i === idx
                                ? { ...r, isRelevantGovtService: e.target.checked }
                                : r
                            ),
                          }))
                        }
                      />
                      Govt Service
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          workExperiences: (prev.workExperiences ?? []).filter(
                            (_, i) => i !== idx
                          ),
                        }))
                      }
                      className="p-2 text-[#DB5262] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ClayCard>
      )}

      {/* Step 6: Physical Standards */}
      {activeStep === "physical" && (
        <ClayCard className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#142B50]">
              6. Physical Standards & Medical Attributes
            </h3>
            <p className="text-xs text-[#78849A]">
              Required only for Police, CAPF, Defence, Forest, and Excise posts. Marked Not
              Applicable otherwise.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Height (cm)</label>
              <input
                type="number"
                value={form.physicalProfile?.heightCm ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    physicalProfile: {
                      ...(form.physicalProfile ?? {}),
                      heightCm: e.target.value ? Number(e.target.value) : null,
                    },
                  })
                }
                placeholder="e.g. 170"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Weight (kg)</label>
              <input
                type="number"
                value={form.physicalProfile?.weightKg ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    physicalProfile: {
                      ...(form.physicalProfile ?? {}),
                      weightKg: e.target.value ? Number(e.target.value) : null,
                    },
                  })
                }
                placeholder="e.g. 65"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Chest Unexpanded (cm)
              </label>
              <input
                type="number"
                value={form.physicalProfile?.chestUnexpandedCm ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    physicalProfile: {
                      ...(form.physicalProfile ?? {}),
                      chestUnexpandedCm: e.target.value ? Number(e.target.value) : null,
                    },
                  })
                }
                placeholder="e.g. 81"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Chest Expanded (cm)
              </label>
              <input
                type="number"
                value={form.physicalProfile?.chestExpandedCm ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    physicalProfile: {
                      ...(form.physicalProfile ?? {}),
                      chestExpandedCm: e.target.value ? Number(e.target.value) : null,
                    },
                  })
                }
                placeholder="e.g. 86"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Vision (Left / Right)
              </label>
              <input
                type="text"
                value={form.physicalProfile?.visionLeft ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    physicalProfile: {
                      ...(form.physicalProfile ?? {}),
                      visionLeft: e.target.value,
                    },
                  })
                }
                placeholder="e.g. 6/6"
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.physicalProfile?.colorVisionNormal)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    physicalProfile: {
                      ...(form.physicalProfile ?? {}),
                      colorVisionNormal: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              Normal Colour Vision
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#17243A] pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.physicalProfile?.medicalFitnessDeclaration)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    physicalProfile: {
                      ...(form.physicalProfile ?? {}),
                      medicalFitnessDeclaration: e.target.checked,
                    },
                  })
                }
                className="h-4 w-4 rounded accent-[#7357D9]"
              />
              Medically Fit Declaration
            </label>
          </div>
        </ClayCard>
      )}

      {/* Step 7: Defence / ESM / NCC */}
      {activeStep === "defence" && (
        <ClayCard className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#142B50]">
              7. Defence, Ex-Serviceman & NCC / NSS Details
            </h3>
            <p className="text-xs text-[#78849A]">
              Only required if claiming Ex-Serviceman age relaxation or NCC/NSS bonus marks.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Service Branch
              </label>
              <select
                value={form.defenceProfile?.serviceBranch ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defenceProfile: {
                      ...(form.defenceProfile ?? {}),
                      serviceBranch: e.target.value,
                    },
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="">None / Not Applicable</option>
                <option value="ARMY">Indian Army</option>
                <option value="NAVY">Indian Navy</option>
                <option value="AIR_FORCE">Indian Air Force</option>
                <option value="COAST_GUARD">Coast Guard</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Years of Service
              </label>
              <input
                type="number"
                value={form.defenceProfile?.serviceYears ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defenceProfile: {
                      ...(form.defenceProfile ?? {}),
                      serviceYears: e.target.value ? Number(e.target.value) : null,
                    },
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                NCC Certificate Grade
              </label>
              <select
                value={form.defenceProfile?.nccCertificateGrade ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defenceProfile: {
                      ...(form.defenceProfile ?? {}),
                      hasNccCertificate: Boolean(e.target.value),
                      nccCertificateGrade: e.target.value,
                    },
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F3F5FA] border border-[#E8EBF3]"
              >
                <option value="">None</option>
                <option value="A">NCC &apos;A&apos; Certificate</option>
                <option value="B">NCC &apos;B&apos; Certificate</option>
                <option value="C">NCC &apos;C&apos; Certificate</option>
              </select>
            </div>
          </div>
        </ClayCard>
      )}

      {/* Step 8: Languages & Exam Preferences */}
      {activeStep === "preferences" && (
        <ClayCard className="space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#142B50]">
                8. Language Proficiency & Exam Goals
              </h3>
              <ClayButton type="button" variant="secondary" onClick={addLanguageRow}>
                <Plus className="h-4 w-4" />
                Add Language
              </ClayButton>
            </div>

            {(form.languageSkills ?? []).map((lang, idx) => (
              <div
                key={lang.id ?? idx}
                className="p-3 rounded-[14px] bg-[#F3F5FA] grid sm:grid-cols-5 gap-3 text-xs items-center"
              >
                <input
                  type="text"
                  placeholder="Language (e.g. Hindi)"
                  value={lang.language}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      languageSkills: (prev.languageSkills ?? []).map((r, i) =>
                        i === idx ? { ...r, language: e.target.value } : r
                      ),
                    }))
                  }
                  className="px-3 py-2 rounded-[10px] bg-white border border-[#E8EBF3] text-sm"
                />
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={lang.canRead}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        languageSkills: (prev.languageSkills ?? []).map((r, i) =>
                          i === idx ? { ...r, canRead: e.target.checked } : r
                        ),
                      }))
                    }
                  />
                  Read
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={lang.canWrite}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        languageSkills: (prev.languageSkills ?? []).map((r, i) =>
                          i === idx ? { ...r, canWrite: e.target.checked } : r
                        ),
                      }))
                    }
                  />
                  Write
                </label>
                <label className="flex items-center gap-1.5 font-semibold">
                  <input
                    type="checkbox"
                    checked={lang.canSpeak}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        languageSkills: (prev.languageSkills ?? []).map((r, i) =>
                          i === idx ? { ...r, canSpeak: e.target.checked } : r
                        ),
                      }))
                    }
                  />
                  Speak
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      languageSkills: (prev.languageSkills ?? []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-[#DB5262] justify-self-end cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-3 border-t border-[#E8EBF3]">
            <h4 className="text-sm font-bold text-[#142B50]">Target Exam Categories *</h4>
            <div className="flex flex-wrap gap-2">
              {EXAM_CATEGORIES.map((cat) => {
                const active = form.preferredExams.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleExam(cat.id)}
                    className={`px-3.5 py-2 rounded-[14px] text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-[#7357D9] text-white"
                        : "bg-[#F3F5FA] text-[#4F5D75] hover:bg-[#E8EBF3]"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-[#142B50]">Preferred States / Regions</h4>
            <div className="flex flex-wrap gap-2">
              {STATES.map((st) => {
                const active = form.preferredStates.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleState(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      active
                        ? "bg-[#142B50] text-white"
                        : "bg-[#F3F5FA] text-[#4F5D75] hover:bg-[#E8EBF3]"
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>
        </ClayCard>
      )}

      {/* Step 9: Document Readiness Checklist */}
      {activeStep === "documents" && (
        <ClayCard className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#142B50]">9. Document Readiness Checklist</h3>
            <p className="text-xs text-[#78849A]">
              Track whether your key application documents and certificates are ready before form
              submission.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {DOCUMENT_CHECKLIST_ITEMS.map((item) => {
              const current = form.documentReadiness?.[item.key] ?? "MISSING";
              return (
                <div
                  key={item.key}
                  className="p-3.5 rounded-[16px] bg-[#F3F5FA] flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#142B50]">{item.label}</p>
                    <p className="text-xs text-[#78849A]">{item.hint}</p>
                  </div>
                  <select
                    value={current}
                    onChange={(e) =>
                      setDocStatus(item.key, e.target.value as DocumentReadinessStatus)
                    }
                    className="px-2.5 py-1.5 rounded-[12px] bg-white border border-[#E8EBF3] text-xs font-semibold"
                  >
                    <option value="AVAILABLE">Available</option>
                    <option value="MISSING">Missing</option>
                    <option value="EXPIRED">Expired</option>
                    <option value="NOT_APPLICABLE">N/A</option>
                  </select>
                </div>
              );
            })}
          </div>
        </ClayCard>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          <ClayButton
            type="button"
            variant="secondary"
            disabled={currentStepIdx <= 0}
            onClick={() => {
              if (currentStepIdx > 0) setActiveStep(STEPS[currentStepIdx - 1].id);
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </ClayButton>
          {currentStepIdx < STEPS.length - 1 && (
            <ClayButton
              type="button"
              variant="secondary"
              onClick={() => handleSave(true)}
              disabled={saving}
            >
              Save &amp; Next
              <ChevronRight className="h-4 w-4" />
            </ClayButton>
          )}
        </div>

        <ClayButton
          type="button"
          variant="primary"
          onClick={() => handleSave(false)}
          disabled={saving}
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Master Profile"}
        </ClayButton>
      </div>
    </AppShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Candidate Master Profile" subtitle="Loading profile...">
          <ClayCard className="p-6 text-sm text-[#78849A]">Loading Master Profile...</ClayCard>
        </AppShell>
      }
    >
      <ProfileMasterContent />
    </Suspense>
  );
}
