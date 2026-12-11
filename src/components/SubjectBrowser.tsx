"use client";

import { useMemo, useState } from "react";
import { FileSearch, Search, X } from "lucide-react";
import { MaterialCard } from "@/components/MaterialCard";
import type { DbTopic, MaterialWithRelations } from "@/types/database";

type FormatFilter = "all" | "video" | "notes" | "summary";

interface SubjectBrowserProps {
  subjectName: string;
  topics: DbTopic[];
  materials: MaterialWithRelations[];
}

export function SubjectBrowser({
  subjectName,
  topics,
  materials,
}: SubjectBrowserProps) {
  const [query, setQuery] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState<string>("all");
  const [formatFilter, setFormatFilter] = useState<FormatFilter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials.filter((item) => {
      if (selectedTopicId !== "all" && item.topic_id !== selectedTopicId) {
        return false;
      }

      if (formatFilter === "video" && !item.youtube_id) return false;
      if (formatFilter === "notes" && item.note_images.length === 0) {
        return false;
      }
      if (formatFilter === "summary" && !item.summary.trim()) return false;

      if (!q) return true;
      const inTitle = item.title.toLowerCase().includes(q);
      const inSummary = item.summary.toLowerCase().includes(q);
      const inTopic = item.topic?.name.toLowerCase().includes(q) ?? false;
      return inTitle || inSummary || inTopic;
    });
  }, [materials, query, selectedTopicId, formatFilter]);

  return (
    <div className="space-y-5">
      {/* Search + Format Filter Row */}
      <div className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari materi ${subjectName} (judul, rumus, topik)...`}
            aria-label={`Cari materi ${subjectName}`}
            className="w-full rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] py-2.5 pr-9 pl-10 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:text-[#1E1F23]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter format materi"
        >
          {[
            { value: "all" as const, label: "Semua Format" },
            { value: "video" as const, label: "Video" },
            { value: "notes" as const, label: "Foto Catatan" },
            { value: "summary" as const, label: "Ringkasan" },
          ].map((btn) => {
            const active = formatFilter === btn.value;
            return (
              <button
                key={btn.value}
                type="button"
                onClick={() => setFormatFilter(btn.value)}
                aria-pressed={active}
                className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#EA582C] text-white"
                    : "border border-[#1E1F23]/20 bg-[#FAF8F3] text-[#1E1F23] hover:bg-[#FFE27A]"
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Topic Pills */}
      {topics.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter berdasarkan topik"
        >
          <button
            type="button"
            onClick={() => setSelectedTopicId("all")}
            aria-pressed={selectedTopicId === "all"}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              selectedTopicId === "all"
                ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
            }`}
          >
            Semua Topik ({materials.length})
          </button>

          {topics.map((topic) => {
            const count = materials.filter(
              (m) => m.topic_id === topic.id
            ).length;
            const active = selectedTopicId === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopicId(topic.id)}
                aria-pressed={active}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                    : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
                }`}
              >
                {topic.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Result Count */}
      <div className="flex items-center justify-between text-xs font-medium text-slate-600">
        <span>
          Menampilkan <strong className="text-[#1E1F23]">{filtered.length}</strong>{" "}
          dari {materials.length} materi {subjectName}
        </span>
      </div>

      {/* Materials Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((material) => (
            <MaterialCard key={material.id} material={material} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border-[1.5px] border-dashed border-[#1E1F23]/30 bg-white p-10 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] text-[#1E1F23]">
            <FileSearch className="h-6 w-6" />
          </span>
          <h3 className="font-heading mt-3 text-lg font-bold text-[#1E1F23]">
            Belum ada materi yang cocok
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Coba ubah kata kunci pencarian, pilih topik lain, atau reset filter.
          </p>
          {(query || selectedTopicId !== "all" || formatFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedTopicId("all");
                setFormatFilter("all");
              }}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1E1F23] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Reset Filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}
