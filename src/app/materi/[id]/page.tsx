import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ClipboardCheck, Clock, FileText, Image as ImageIcon, PlayCircle } from "lucide-react";
import { MaterialDetailClient } from "@/components/MaterialDetailClient";
import { SubjectIcon } from "@/components/SubjectIcon";
import { TopicAccordionSidebar } from "@/components/TopicAccordionSidebar";
import { getMaterialDetailData } from "@/lib/materials-data";
import { getQuizzesForMaterial } from "@/lib/quizzes-data";
import { getSubjectBySlug } from "@/lib/subjects";

async function MaterialDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { material, siblingTopics, siblingMaterials, error } =
    await getMaterialDetailData(id);

  if (error) {
    return (
      <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6 text-sm text-rose-700">
        Gagal memuat materi: {error}
      </div>
    );
  }

  if (!material) {
    notFound();
  }

  const subjectSlug = material.subject?.slug ?? "fisika";
  const subjectName = material.subject?.name ?? "Mata Pelajaran";
  const subjectMeta = getSubjectBySlug(subjectSlug);
  const relatedQuizzes = await getQuizzesForMaterial(
    material.id,
    material.topic_id
  );

  return (
    <div className="space-y-6">
      {/* Breadcrumb (Reference Screenshot 2 Style) */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm"
      >
        <Link href="/" className="hover:text-[#1E1F23]">
          Beranda
        </Link>
        <span>/</span>
        <Link href={`/mapel/${subjectSlug}`} className="hover:text-[#1E1F23]">
          {subjectName}
        </Link>
        <span>/</span>
        <span className="truncate font-semibold text-[#1E1F23]">
          {material.title}
        </span>
      </nav>

      {/* Title + Pastel Stat Pills Row */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="flex items-start gap-3">
          <Link
            href={`/mapel/${subjectSlug}`}
            aria-label={`Kembali ke ${subjectName}`}
            className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] transition-colors hover:bg-[#FFE27A]"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="font-heading text-2xl font-bold tracking-tight text-[#1E1F23] sm:text-3xl">
              {material.title}
            </h1>
            {material.topic && (
              <p className="mt-1 text-sm font-medium text-slate-600">
                Topik: <span className="text-[#1E1F23]">{material.topic.name}</span>
              </p>
            )}
          </div>
        </div>

        {/* Pastel Pills on Right */}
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

          {material.duration_label && (
            <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1E1F23] bg-[#FFE27A] px-3.5 py-1.5 text-xs font-bold text-[#1E1F23]">
              <Clock className="h-3.5 w-3.5" />
              <span>{material.duration_label}</span>
            </span>
          )}

          {material.youtube_id && (
            <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1E1F23] bg-white px-3 py-1.5 text-xs font-semibold text-[#1E1F23]">
              <PlayCircle className="h-3.5 w-3.5 text-[#EA582C]" />
              <span>Video</span>
            </span>
          )}

          {material.note_images.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1E1F23] bg-[#DFC8FF] px-3 py-1.5 text-xs font-semibold text-[#1E1F23]">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{material.note_images.length} Catatan</span>
            </span>
          )}

          {material.summary.trim() && (
            <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#1E1F23] bg-[#C7EEFF] px-3 py-1.5 text-xs font-semibold text-[#1E1F23]">
              <FileText className="h-3.5 w-3.5" />
              <span>Ringkasan</span>
            </span>
          )}
        </div>
      </div>

      {/* 2-Column Layout: Video & Tabs (Left) + Collapsible Topic List (Right) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <MaterialDetailClient material={material} />
        </div>

        <div className="space-y-5 lg:col-span-4">
          <TopicAccordionSidebar
            subjectName={subjectName}
            currentMaterialId={material.id}
            currentTopicId={material.topic_id}
            topics={siblingTopics}
            materials={siblingMaterials}
          />

          {relatedQuizzes.length > 0 && (
            <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] p-5">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4.5 w-4.5 text-[#1E1F23]" />
                <h2 className="font-heading text-base font-bold text-[#1E1F23]">
                  Latihan Soal Terkait
                </h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {relatedQuizzes.map((quiz) => (
                  <Link
                    key={quiz.id}
                    href={`/kuis/${quiz.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-3.5 py-2.5 text-xs font-bold text-[#1E1F23] transition-colors hover:bg-[#FAF8F3] sm:text-sm"
                  >
                    <span className="truncate">{quiz.title}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#EA582C]" />
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MaterialDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-5 w-64 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-12 w-3/4 animate-pulse rounded-xl bg-slate-200" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-96 animate-pulse rounded-2xl bg-white lg:col-span-8" />
            <div className="h-96 animate-pulse rounded-2xl bg-white lg:col-span-4" />
          </div>
        </div>
      }
    >
      <MaterialDetailContent params={params} />
    </Suspense>
  );
}
