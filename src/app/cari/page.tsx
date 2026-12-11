import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { SearchBrowser } from "@/components/SearchBrowser";
import { getSearchPageData } from "@/lib/materials-data";

async function SearchPageContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const initialQuery = typeof q === "string" ? q : "";
  const { subjects, topics, materials, error } = await getSearchPageData();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#FFE27A] px-3 py-1 text-xs font-semibold text-[#1E1F23]">
            <Compass className="h-3.5 w-3.5" />
            <span>Pencarian Global</span>
          </span>
          <h1 className="font-heading mt-2.5 text-2xl font-bold text-[#1E1F23] sm:text-3xl">
            Cari &amp; Filter Materi
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Temukan materi lintas mata pelajaran Fisika, Matematika, dan Kimia.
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
        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6 text-sm text-rose-700">
          Gagal memuat materi: {error}
        </div>
      ) : (
        <SearchBrowser
          initialQuery={initialQuery}
          subjects={subjects}
          topics={topics}
          materials={materials}
        />
      )}
    </div>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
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
      <SearchPageContent searchParams={searchParams} />
    </Suspense>
  );
}
