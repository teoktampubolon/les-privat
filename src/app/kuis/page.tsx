import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { QuizBrowser } from "@/components/QuizBrowser";
import { getPublishedQuizzesData } from "@/lib/quizzes-data";

export const metadata: Metadata = {
  title: "Latihan Soal & Kuis — StudyLah",
  description:
    "Latihan soal interaktif Fisika, Matematika, dan Kimia dengan penilaian dan pembahasan otomatis.",
};

async function QuizzesPageContent() {
  const { subjects, quizzes, error } = await getPublishedQuizzesData();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#FFE27A] px-3 py-1 text-xs font-semibold text-[#1E1F23]">
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>Latihan Soal</span>
          </span>
          <h1 className="font-heading mt-2.5 text-2xl font-bold text-[#1E1F23] sm:text-3xl">
            Latihan Soal &amp; Kuis Otomatis
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pilih kuis, masukkan namamu, dan dapatkan skor beserta pembahasan
            langsung setelah selesai.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-4 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#FFE27A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Beranda</span>
        </Link>
      </div>

      {error ? (
        <div className="rounded-2xl border-[1.5px] border-rose-700 bg-rose-50 p-5 text-sm text-rose-800">
          Gagal memuat daftar kuis: {error}
        </div>
      ) : (
        <QuizBrowser subjects={subjects} quizzes={quizzes} />
      )}
    </div>
  );
}

export default function QuizzesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      }
    >
      <QuizzesPageContent />
    </Suspense>
  );
}
