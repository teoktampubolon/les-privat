import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, PlusCircle } from "lucide-react";
import { SubjectBrowser } from "@/components/SubjectBrowser";
import { SubjectIcon } from "@/components/SubjectIcon";
import { getSubjectPageData } from "@/lib/materials-data";
import { getSubjectBySlug, SUBJECTS } from "@/lib/subjects";

export function generateStaticParams() {
  return SUBJECTS.map((subject) => ({ slug: subject.slug }));
}

async function SubjectPageContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const staticMeta = getSubjectBySlug(slug);

  if (!staticMeta) {
    notFound();
  }

  const { subject, topics, materials, error } = await getSubjectPageData(slug);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm">
          <Link href="/" className="hover:text-[#1E1F23]">
            Beranda
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#1E1F23]">
            {staticMeta.name}
          </span>
        </div>

        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1F23] hover:text-[#EA582C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>

      {/* Subject Hero Banner */}
      <section
        className={`rounded-2xl border-[1.5px] border-[#1E1F23] p-5 sm:p-7 ${staticMeta.cardBg}`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${staticMeta.pillBg} ${staticMeta.pillText}`}
            >
              <SubjectIcon slug={staticMeta.slug} className="h-3.5 w-3.5" />
              <span>Mata Pelajaran</span>
            </span>

            <h1 className="font-heading mt-3 text-2xl font-bold text-[#1E1F23] sm:text-3xl">
              {subject?.name ?? staticMeta.name}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[#1E1F23]/80 sm:text-base">
              {subject?.description || staticMeta.shortDesc}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
            <div className="inline-flex items-center gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-4 py-2 text-xs font-bold text-[#1E1F23]">
              <BookOpen className="h-4 w-4 text-[#EA582C]" />
              <span>{materials.length} Materi</span>
              <span className="text-slate-300">•</span>
              <span>{topics.length} Topik</span>
            </div>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1F23] underline decoration-[#1E1F23]/40 underline-offset-4 hover:text-[#EA582C]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>Kelola Materi di Admin</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Error State or Subject Browser */}
      {error ? (
        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6 text-sm text-rose-700">
          Gagal memuat data materi: {error}
        </div>
      ) : (
        <SubjectBrowser
          subjectName={staticMeta.name}
          topics={topics}
          materials={materials}
        />
      )}
    </div>
  );
}

export default function SubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-6 w-40 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-40 animate-pulse rounded-2xl border-[1.5px] border-[#1E1F23]/20 bg-white" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
            <div className="h-52 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      }
    >
      <SubjectPageContent params={params} />
    </Suspense>
  );
}
