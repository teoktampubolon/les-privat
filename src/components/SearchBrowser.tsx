"use client";

import { useMemo, useState } from "react";
import { FileSearch, Search, X } from "lucide-react";
import { MaterialCard } from "@/components/MaterialCard";
import type { DbSubject, DbTopic, MaterialWithRelations } from "@/types/database";

interface SearchBrowserProps {
  initialQuery: string;
  subjects: DbSubject[];
  topics: DbTopic[];
  materials: MaterialWithRelations[];
}

export function SearchBrowser({
  initialQuery,
  subjects,
  topics,
  materials,
}: SearchBrowserProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [selectedTopicId, setSelectedTopicId] = useState<string>("all");

  const availableTopics = useMemo(() => {
    if (selectedSubjectId === "all") return topics;
    return topics.filter((t) => t.subject_id === selectedSubjectId);
  }, [topics, selectedSubjectId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials.filter((item) => {
      if (
        selectedSubjectId !== "all" &&
        item.subject_id !== selectedSubjectId
      ) {
        return false;
      }
      if (selectedTopicId !== "all" && item.topic_id !== selectedTopicId) {
        return false;
      }
      if (!q) return true;

      const inTitle = item.title.toLowerCase().includes(q);
      const inSummary = item.summary.toLowerCase().includes(q);
      const inTopic = item.topic?.name.toLowerCase().includes(q) ?? false;
      const inSubject = item.subject?.name.toLowerCase().includes(q) ?? false;
      return inTitle || inSummary || inTopic || inSubject;
    });
  }, [materials, query, selectedSubjectId, selectedTopicId]);

  function handleSelectSubject(subjectId: string) {
    setSelectedSubjectId(subjectId);
    setSelectedTopicId("all");
  }

  return (
    <div className="space-y-5">
      {/* Search Box */}
      <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ketik judul materi, topik, atau rumus (misal: GLBB, turunan, mol)..."
              aria-label="Kata kunci pencarian materi"
              className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] py-2.5 pr-9 pl-10 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Bersihkan kata kunci"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:text-[#1E1F23]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="sm:w-64">
            <label htmlFor="topic-filter-select" className="sr-only">
              Filter Topik
            </label>
            <select
              id="topic-filter-select"
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="w-full cursor-pointer rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1E1F23] focus:outline-none"
            >
              <option value="all">Semua Topik</option>
              {availableTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subject Pills */}
        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter mata pelajaran"
        >
          <button
            type="button"
            onClick={() => handleSelectSubject("all")}
            aria-pressed={selectedSubjectId === "all"}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              selectedSubjectId === "all"
                ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
            }`}
          >
            Semua Mapel
          </button>

          {subjects.map((subject) => {
            const active = selectedSubjectId === subject.id;
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => handleSelectSubject(subject.id)}
                aria-pressed={active}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                    : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
                }`}
              >
                {subject.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Header */}
      <div className="text-xs font-medium text-slate-600">
        Ditemukan <strong className="text-[#1E1F23]">{filtered.length}</strong>{" "}
        materi
        {query.trim() ? ` untuk “${query.trim()}”` : ""}
      </div>

      {/* Results Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((material) => (
            <MaterialCard
              key={material.id}
              material={material}
              showSubjectBadge
            />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border-[1.5px] border-dashed border-[#1E1F23]/30 bg-white p-10 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] text-[#1E1F23]">
            <FileSearch className="h-6 w-6" />
          </span>
          <h3 className="font-heading mt-3 text-lg font-bold text-[#1E1F23]">
            Materi tidak ditemukan
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Coba gunakan kata kunci lain atau pilih &ldquo;Semua Mapel&rdquo;.
          </p>
        </div>
      )}
    </div>
  );
}
