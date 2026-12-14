"use client";

import { useState } from "react";
import { ClipboardCheck, Clock, FileText, Sparkles, Video } from "lucide-react";

export type RecentlyAddedCategory = "Recording" | "Materi" | "Latihan Soal";

export interface RecentlyAddedItem {
  id: string;
  category: RecentlyAddedCategory;
  title: string;
  meta: string;
}

// =============================================================================
// DATA UPDATE TERBARU — Edit array di bawah ini kapan saja untuk memperbarui
// daftar item di bagian "Recently Added" pada halaman Beranda.
// =============================================================================
const RECENTLY_ADDED_ITEMS: RecentlyAddedItem[] = [
  {
    id: "rec-1",
    category: "Recording",
    title: "Rekaman Sesi: Stoikiometri & Pereaksi Pembatas",
    meta: "Kimia • Kelas 11 • Baru ditambahkan",
  },
  {
    id: "rec-2",
    category: "Materi",
    title: "Rangkuman Materi: Turunan Fungsi Trigonometri",
    meta: "Matematika • Kelas 12 • 2 hari lalu",
  },
  {
    id: "rec-3",
    category: "Latihan Soal",
    title: "Latihan Soal UTBK: Penalaran Matematika - Pola Bilangan",
    meta: "UTBK PM • Terbaru",
  },
  {
    id: "rec-4",
    category: "Recording",
    title: "Rekaman Sesi: Hukum Newton & Gaya Gesek",
    meta: "Fisika • Kelas 10 • 3 hari lalu",
  },
  {
    id: "rec-5",
    category: "Materi",
    title: "Catatan Rumus: Persamaan Garis Lurus & Gradien",
    meta: "Matematika • Kelas 8 SMP • 4 hari lalu",
  },
  {
    id: "rec-6",
    category: "Latihan Soal",
    title: "Drilling Soal: Laju Reaksi & Orde Reaksi",
    meta: "Kimia • Kelas 11 • Minggu ini",
  },
];

type FilterTab = "Semua" | RecentlyAddedCategory;

const FILTER_TABS: FilterTab[] = ["Semua", "Recording", "Materi", "Latihan Soal"];

function getCategoryStyle(category: RecentlyAddedCategory) {
  switch (category) {
    case "Recording":
      return {
        badgeBg: "bg-[#FFE27A]",
        icon: Video,
      };
    case "Materi":
      return {
        badgeBg: "bg-[#DFC8FF]",
        icon: FileText,
      };
    case "Latihan Soal":
      return {
        badgeBg: "bg-[#C7EEFF]",
        icon: ClipboardCheck,
      };
  }
}

export function RecentlyAddedSection() {
  const [selectedCategory, setSelectedCategory] = useState<FilterTab>("Semua");

  const visibleItems =
    selectedCategory === "Semua"
      ? RECENTLY_ADDED_ITEMS
      : RECENTLY_ADDED_ITEMS.filter(
          (item) => item.category === selectedCategory
        );

  return (
    <section
      id="recently-added"
      aria-labelledby="heading-recently-added"
      className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6"
    >
      {/* Header Row + Filter Pills */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-bold text-[#1E1F23]">
            <Sparkles className="h-3 w-3 text-[#EA582C]" />
            <span>Feed Aktivitas</span>
          </span>
          <h2
            id="heading-recently-added"
            className="font-heading mt-2.5 text-2xl font-bold tracking-tight text-[#1E1F23]"
          >
            Recently Added
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Update terbaru rekaman sesi, materi, dan latihan soal @study.lah
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filter kategori recently added"
        >
          {FILTER_TABS.map((tab) => {
            const active = selectedCategory === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedCategory(tab)}
                aria-pressed={active}
                className={`btn-interactive cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold sm:text-sm ${
                  active
                    ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                    : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-[#FAF8F3]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Purely Informative Activity Cards (No Links / No Access Buttons) */}
      <div
        key={selectedCategory}
        className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {visibleItems.map((item, idx) => {
          const style = getCategoryStyle(item.category);
          const Icon = style.icon;

          return (
            <article
              key={item.id}
              style={{ animationDelay: `${idx * 45}ms` }}
              className="animate-filter-enter card-interactive flex flex-col justify-between rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] p-4 sm:p-5"
            >
              <div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] px-2.5 py-1 text-[11px] font-bold text-[#1E1F23] ${style.badgeBg}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.category}</span>
                </span>

                <h3 className="font-heading mt-3 text-base font-bold leading-snug text-[#1E1F23]">
                  {item.title}
                </h3>
              </div>

              <div className="mt-4 flex items-center gap-1.5 border-t border-[#1E1F23]/12 pt-3 text-xs font-medium text-slate-600">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#EA582C]" />
                <span>{item.meta}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
