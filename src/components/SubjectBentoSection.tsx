"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Bookmark } from "lucide-react";
import { ScrollReveal } from "@/components/ScrollReveal";
import { SubjectIcon } from "@/components/SubjectIcon";
import { SUBJECTS, type SubjectSlug } from "@/lib/subjects";

type FilterValue = "all" | SubjectSlug;

export function SubjectBentoSection() {
  const [selected, setSelected] = useState<FilterValue>("all");

  const visibleSubjects =
    selected === "all"
      ? SUBJECTS
      : SUBJECTS.filter((subject) => subject.slug === selected);

  const filterButtons: { value: FilterValue; label: string }[] = [
    { value: "all", label: "Semua Mapel" },
    ...SUBJECTS.map((s) => ({ value: s.slug, label: s.name })),
  ];

  return (
    <section id="mata-pelajaran" aria-labelledby="heading-mapel">
      {/* Header Row with Filter Pills (Reference Style) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="heading-mapel"
            className="font-heading text-2xl font-bold tracking-tight text-[#1E1F23]"
          >
            Mata Pelajaran
          </h2>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter mata pelajaran"
        >
          {filterButtons.map((btn) => {
            const active = selected === btn.value;
            return (
              <button
                key={btn.value}
                type="button"
                onClick={() => setSelected(btn.value)}
                aria-pressed={active}
                className={`btn-interactive cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${
                  active
                    ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                    : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pastel Tactile Bento Cards */}
      <div
        key={selected}
        className={`mt-5 grid grid-cols-1 gap-5 ${
          visibleSubjects.length === 1
            ? "md:grid-cols-1 lg:max-w-xl"
            : "md:grid-cols-3"
        }`}
      >
        {visibleSubjects.map((subject, idx) => {
          const card = (
            <article
              key={subject.slug}
              style={
                selected !== "all"
                  ? { animationDelay: `${idx * 70}ms` }
                  : undefined
              }
              className={`${
                selected !== "all" ? "animate-filter-enter" : ""
              } card-interactive group flex h-full flex-col justify-between rounded-2xl border-[1.5px] border-[#1E1F23] p-5 sm:p-6 ${
                subject.cardBg
              }`}
            >
              <div>
                {/* Top Pill + Icon */}
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${subject.pillBg} ${subject.pillText}`}
                  >
                    <SubjectIcon slug={subject.slug} className="h-3.5 w-3.5" />
                    <span>{subject.name}</span>
                  </span>

                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E1F23]/20 bg-white/50 text-[#1E1F23]"
                  >
                    <Bookmark className="h-4 w-4" />
                  </span>
                </div>

                {/* Title & Description */}
                <h3 className="font-heading mt-4 text-xl font-bold leading-snug text-[#1E1F23]">
                  {subject.name}: {subject.subtitle}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-[#1E1F23]/80">
                  {subject.shortDesc}
                </p>

                {/* Topic Strip & Visual Meter */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1E1F23]">
                    <span>Fokus Topik</span>
                    <span>{subject.sampleTopics.length} topik utama</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#1E1F23]/12">
                    <div className={`h-full rounded-full ${subject.barFill}`} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {subject.sampleTopics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md border border-[#1E1F23]/20 bg-white/65 px-2 py-0.5 text-[11px] font-medium text-[#1E1F23]"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Row: Format info + Coral CTA */}
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#1E1F23]/12 pt-4">
                <span className="text-xs font-semibold text-[#1E1F23]/75">
                  Video • Catatan • Rumus
                </span>

                <Link
                  href={`/mapel/${subject.slug}`}
                  className="btn-interactive inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EA582C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D8491E] sm:text-sm"
                >
                  <span>Buka Materi</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          );

          return selected === "all" ? (
            <ScrollReveal key={subject.slug} delayMs={idx * 100} className="h-full">
              {card}
            </ScrollReveal>
          ) : (
            card
          );
        })}
      </div>
    </section>
  );
}
