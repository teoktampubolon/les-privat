"use client";

import { useState } from "react";
import { FileText, Image as ImageIcon, Layers, PlayCircle } from "lucide-react";
import { MarkdownMath } from "@/components/MarkdownMath";
import { NoteGallery } from "@/components/NoteGallery";
import { getYoutubeEmbedUrl } from "@/lib/youtube";
import type { MaterialWithRelations } from "@/types/database";

type DetailTab = "all" | "summary" | "notes";

export function MaterialDetailClient({
  material,
}: {
  material: MaterialWithRelations;
}) {
  const [activeTab, setActiveTab] = useState<DetailTab>("all");
  const hasVideo = Boolean(material.youtube_id);
  const noteCount = material.note_images.length;

  return (
    <div className="space-y-5">
      {/* YouTube Embed Video Player */}
      {hasVideo && material.youtube_id ? (
        <div className="overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-black">
          <div className="aspect-video w-full">
            <iframe
              src={getYoutubeEmbedUrl(material.youtube_id)}
              title={`Video pembelajaran: ${material.title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-5 py-4 text-sm text-slate-600">
          <PlayCircle className="h-5 w-5 shrink-0 text-[#EA582C]" />
          <span>
            Materi ini tidak menyertakan rekaman video. Pelajari lewat
            ringkasan rumus dan foto catatan di bawah ini.
          </span>
        </div>
      )}

      {/* Pill Tabs (Reference Screenshot 2 Style) */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Tampilan konten materi"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => setActiveTab("all")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === "all"
              ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
              : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Semua</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "summary"}
          onClick={() => setActiveTab("summary")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === "summary"
              ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
              : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Ringkasan &amp; Rumus</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "notes"}
          onClick={() => setActiveTab("notes")}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
            activeTab === "notes"
              ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
              : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span>Foto Catatan ({noteCount})</span>
        </button>
      </div>

      {/* Summary Section */}
      {(activeTab === "all" || activeTab === "summary") && (
        <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-[#1E1F23]/12 pb-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#C7EEFF] text-[#1E1F23]">
              <FileText className="h-4 w-4" />
            </span>
            <h2 className="font-heading text-base font-bold text-[#1E1F23] sm:text-lg">
              Ringkasan &amp; Rumus Penting
            </h2>
          </div>
          <MarkdownMath content={material.summary} />
        </section>
      )}

      {/* Handwritten Notes Gallery */}
      {(activeTab === "all" || activeTab === "notes") && (
        <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#1E1F23]/12 pb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DFC8FF] text-[#1E1F23]">
                <ImageIcon className="h-4 w-4" />
              </span>
              <h2 className="font-heading text-base font-bold text-[#1E1F23] sm:text-lg">
                Foto Coretan &amp; Catatan Tulis Tangan
              </h2>
            </div>
            {noteCount > 0 && (
              <span className="text-xs font-semibold text-slate-500">
                Klik foto untuk memperbesar
              </span>
            )}
          </div>
          <NoteGallery images={material.note_images} title={material.title} />
        </section>
      )}
    </div>
  );
}
