"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Info,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { ClayButton, ClayCard } from "@/components/ui/ClayPrimitives";
import { useExamProfile } from "@/context/ExamProfileContext";
import { DocumentCategory, UserDocumentMetadata } from "@/types/examprofile";

const DOC_CATEGORIES: DocumentCategory[] = [
  "Photograph",
  "Signature",
  "10th Certificate",
  "12th Certificate",
  "Graduation Certificate",
  "Category Certificate",
  "Domicile",
  "Other Documents",
];

function getValidityStatus(expiryDate?: string): {
  label: string;
  cls: string;
} {
  if (!expiryDate) {
    return { label: "No Expiry", cls: "bg-[#239B76]/12 text-[#239B76]" };
  }
  const diffDays = Math.ceil(
    (new Date(expiryDate).getTime() - new Date("2026-12-02").getTime()) / 86400000
  );
  if (diffDays < 0) {
    return { label: "Expired", cls: "bg-[#DB5262]/15 text-[#DB5262]" };
  }
  if (diffDays <= 60) {
    return { label: `Expiring in ${diffDays}d`, cls: "bg-[#E6A23C]/18 text-[#b57918]" };
  }
  return { label: `Valid until ${expiryDate}`, cls: "bg-[#239B76]/12 text-[#239B76]" };
}

export default function DocumentsPage() {
  const { documents, addDocument, deleteDocument } = useExamProfile();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<DocumentCategory | "ALL">("ALL");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocumentCategory>("Category Certificate");
  const [expiryDate, setExpiryDate] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (categoryFilter !== "ALL" && d.category !== categoryFilter) return false;
      if (q && !`${d.title} ${d.fileName} ${d.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [documents, search, categoryFilter]);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const docTitle = title.trim() || selectedFile?.name || `${category} Document`;
    const fileName = selectedFile?.name ?? `${category.toLowerCase().replace(/\s+/g, "_")}_demo.pdf`;
    const fileSizeKb = selectedFile ? Math.max(1, Math.round(selectedFile.size / 1024)) : 180;
    const previewUrl = selectedFile ? URL.createObjectURL(selectedFile) : undefined;

    const newDoc: UserDocumentMetadata = {
      id: `doc-${Date.now()}`,
      title: docTitle,
      category,
      fileName,
      fileSizeKb,
      expiryDate: expiryDate || undefined,
      uploadedAt: new Date().toISOString().slice(0, 10),
      previewUrl,
    };

    addDocument(newDoc);
    setTitle("");
    setExpiryDate("");
    setSelectedFile(null);
    setUploadMsg("Document metadata saved (local prototype only).");
    setTimeout(() => setUploadMsg(null), 2500);
  };

  return (
    <AppShell
      title="Document Vault"
      subtitle="Organize recruitment certificates, expiry dates, and application-ready files"
      showSearch={false}
    >
      {/* Prototype Storage Limitation Notice */}
      <div className="flex items-start gap-2.5 p-4 rounded-[18px] bg-[#142B50] text-white text-xs sm:text-sm">
        <Info className="h-4.5 w-4.5 text-[#F0ECFF] shrink-0 mt-0.5" />
        <p>
          <strong>Prototype Security Limitation:</strong> To protect your privacy, ExamProfile does{" "}
          <strong>not</strong> store actual sensitive document files in{" "}
          <code>localStorage</code>. Only document metadata and temporary session previews are
          stored locally until PostgreSQL + encrypted object storage is connected.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Upload Metadata Form */}
        <ClayCard className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-[#7357D9]" />
            <h2 className="text-base font-bold text-[#142B50]">Add Document Metadata</h2>
          </div>

          <form onSubmit={handleUpload} className="space-y-3 text-sm">
            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Document Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., EWS Certificate 2026-27"
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              >
                {DOC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Expiry Date (Optional, e.g., OBC-NCL / EWS)
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#78849A] block mb-1">
                Select Local File (Optional Demo Preview)
              </label>
              <input
                type="file"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs text-[#78849A] file:mr-3 file:py-2 file:px-3 file:rounded-[12px] file:border-0 file:bg-[#F0ECFF] file:text-[#7357D9] file:font-semibold"
              />
            </div>

            <ClayButton type="submit" variant="primary" className="w-full">
              Add to Vault
            </ClayButton>

            {uploadMsg && (
              <p className="text-xs font-semibold text-[#239B76] flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> {uploadMsg}
              </p>
            )}
          </form>
        </ClayCard>

        {/* Vault List */}
        <div className="lg:col-span-8 space-y-4">
          <ClayCard className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#78849A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents..."
                className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as DocumentCategory | "ALL")}
              className="px-3 py-2.5 text-sm bg-[#F8F9FD] border border-[#E8EBF3] rounded-[14px]"
            >
              <option value="ALL">All Categories</option>
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </ClayCard>

          <div className="grid sm:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => {
              const validity = getValidityStatus(doc.expiryDate);
              return (
                <ClayCard key={doc.id} className="space-y-3 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 clay-icon-tile bg-[#F0ECFF] text-[#7357D9] flex items-center justify-center shrink-0">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#142B50] truncate">{doc.title}</p>
                        <p className="text-xs text-[#78849A]">{doc.category}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteDocument(doc.id)}
                      aria-label={`Delete ${doc.title}`}
                      className="p-2 rounded-[10px] text-[#DB5262] hover:bg-[#DB5262]/10 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="text-xs text-[#78849A] bg-[#F8F9FD] p-3 rounded-[14px] border border-[#E8EBF3] space-y-1">
                    <p className="font-mono truncate">{doc.fileName}</p>
                    <p>
                      {doc.fileSizeKb} KB · Added {doc.uploadedAt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${validity.cls}`}
                    >
                      {validity.label.includes("Expired") && (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                      {validity.label}
                    </span>
                    {doc.previewUrl && (
                      <a
                        href={doc.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-[#7357D9] hover:underline"
                      >
                        Local Preview
                      </a>
                    )}
                  </div>
                </ClayCard>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
