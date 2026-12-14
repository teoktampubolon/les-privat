"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileSearch,
  HelpCircle,
  Search,
  X,
} from "lucide-react";
import { SubjectIcon } from "@/components/SubjectIcon";
import { getSubjectBySlug } from "@/lib/subjects";
import type { DbSubject, QuizWithRelations } from "@/types/database";

interface QuizBrowserProps {
  subjects: DbSubject[];
  quizzes: QuizWithRelations[];
}

export function QuizBrowser({ subjects, quizzes }: QuizBrowserProps) {
  const [query, setQuery] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      if (
        selectedSubjectId !== "all" &&
        quiz.subject_id !== selectedSubjectId
      ) {
        return false;
      }
      if (!q) return true;
      return (
        quiz.title.toLowerCase().includes(q) ||
        quiz.description.toLowerCase().includes(q) ||
        (quiz.topic?.name.toLowerCase().includes(q) ?? false) ||
        (quiz.subject?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [quizzes, query, selectedSubjectId]);

  return (
    <div className="space-y-5">
      {/* Search + Subject Filter */}
      <div className="space-y-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4 sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul kuis atau topik latihan (misal: GLBB, turunan, mol)..."
            aria-label="Cari kuis"
            className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] py-2.5 pr-9 pl-10 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Bersihkan pencarian"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:text-[#1E1F23]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter kuis berdasarkan mata pelajaran"
        >
          <button
            type="button"
            onClick={() => setSelectedSubjectId("all")}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              selectedSubjectId === "all"
                ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
            }`}
          >
            Semua Mapel ({quizzes.length})
          </button>

          {subjects.map((subject) => {
            const count = quizzes.filter(
              (q) => q.subject_id === subject.id
            ).length;
            const active = selectedSubjectId === subject.id;
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => setSelectedSubjectId(subject.id)}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                    : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
                }`}
              >
                {subject.name} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiz Cards Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((quiz) => {
            const subjectMeta = quiz.subject
              ? getSubjectBySlug(quiz.subject.slug)
              : undefined;

            return (
              <article
                key={quiz.id}
                className="flex flex-col justify-between rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 transition-colors hover:bg-[#FAF8F3]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {quiz.subject && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg border border-[#1E1F23] px-2.5 py-0.5 text-[11px] font-bold text-[#1E1F23] ${
                            subjectMeta?.cardBg ?? "bg-[#FFE27A]"
                          }`}
                        >
                          {subjectMeta && (
                            <SubjectIcon
                              slug={subjectMeta.slug}
                              className="h-3 w-3"
                            />
                          )}
                          <span>{quiz.subject.name}</span>
                        </span>
                      )}
                      {quiz.topic && (
                        <span className="rounded-lg border border-[#1E1F23]/20 bg-[#FAF8F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E1F23]">
                          {quiz.topic.name}
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                      <HelpCircle className="h-3.5 w-3.5" />
                      {quiz.question_count} soal
                    </span>
                  </div>

                  <h2 className="font-heading mt-3.5 text-lg font-bold leading-snug text-[#1E1F23]">
                    {quiz.title}
                  </h2>

                  {quiz.description && (
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {quiz.description}
                    </p>
                  )}

                  {quiz.material && (
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#C7EEFF]/60 px-2.5 py-1 text-[11px] font-semibold text-[#1E1F23]">
                      <BookOpen className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        Materi: {quiz.material.title}
                      </span>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#1E1F23]/12 pt-4">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <ClipboardCheck className="h-3.5 w-3.5 text-[#EA582C]" />
                    <span>Nilai Otomatis</span>
                  </span>

                  <Link
                    href={`/kuis/${quiz.id}`}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EA582C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D8491E]"
                  >
                    <span>Kerjakan Kuis</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border-[1.5px] border-dashed border-[#1E1F23]/30 bg-white p-10 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] text-[#1E1F23]">
            <FileSearch className="h-6 w-6" />
          </span>
          <h3 className="font-heading mt-3 text-lg font-bold text-[#1E1F23]">
            Belum ada kuis yang cocok
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Coba kata kunci lain atau pilih &ldquo;Semua Mapel&rdquo;.
          </p>
        </div>
      )}
    </div>
  );
}
