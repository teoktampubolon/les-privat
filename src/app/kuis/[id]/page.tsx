import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { QuizRunner } from "@/components/QuizRunner";
import { SubjectIcon } from "@/components/SubjectIcon";
import { getQuizDetailData } from "@/lib/quizzes-data";
import { getSubjectBySlug } from "@/lib/subjects";

async function QuizDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { quiz, questions, error } = await getQuizDetailData(id);

  if (error) {
    return (
      <div className="rounded-2xl border-[1.5px] border-rose-700 bg-rose-50 p-6 text-sm text-rose-800">
        Gagal memuat kuis: {error}
      </div>
    );
  }

  if (!quiz) {
    notFound();
  }

  const subjectSlug = quiz.subject?.slug ?? "fisika";
  const subjectName = quiz.subject?.name ?? "Mata Pelajaran";
  const subjectMeta = getSubjectBySlug(subjectSlug);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm"
      >
        <Link href="/" className="hover:text-[#1E1F23]">
          Beranda
        </Link>
        <span>/</span>
        <Link href="/kuis" className="hover:text-[#1E1F23]">
          Kuis
        </Link>
        <span>/</span>
        <span className="truncate font-semibold text-[#1E1F23]">
          {quiz.title}
        </span>
      </nav>

      {/* Quiz Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <Link
            href="/kuis"
            aria-label="Kembali ke daftar kuis"
            className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] transition-colors hover:bg-[#FFE27A]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#1E1F23] sm:text-3xl">
              {quiz.title}
            </h1>
            {quiz.description && (
              <p className="mt-1 text-sm text-slate-600">{quiz.description}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/mapel/${subjectSlug}`}
            className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1E1F23] px-3.5 py-1.5 text-xs font-bold text-[#1E1F23] ${
              subjectMeta?.cardBg ?? "bg-[#FFE27A]"
            }`}
          >
            {subjectMeta && (
              <SubjectIcon slug={subjectMeta.slug} className="h-3.5 w-3.5" />
            )}
            <span>{subjectName}</span>
          </Link>

          {quiz.topic && (
            <span className="rounded-full border-[1.5px] border-[#1E1F23] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1E1F23]">
              {quiz.topic.name}
            </span>
          )}

          {quiz.material && (
            <Link
              href={`/materi/${quiz.material.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1E1F23] bg-[#C7EEFF] px-3.5 py-1.5 text-xs font-semibold text-[#1E1F23] hover:bg-[#b2e5fd]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Buka Materi</span>
            </Link>
          )}
        </div>
      </div>

      <QuizRunner quiz={quiz} questions={questions} />
    </div>
  );
}

export default function QuizDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-6 w-52 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-72 animate-pulse rounded-2xl bg-white" />
        </div>
      }
    >
      <QuizDetailContent params={params} />
    </Suspense>
  );
}
