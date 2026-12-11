import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FileText,
  Image as ImageIcon,
  PlayCircle,
} from "lucide-react";
import { getSubjectBySlug } from "@/lib/subjects";
import type { MaterialWithRelations } from "@/types/database";

function createPlainSnippet(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " [rumus] ")
    .replace(/\$[^$]+\$/g, " [rumus] ")
    .replace(/[#>*_`~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function MaterialCard({
  material,
  showSubjectBadge = false,
}: {
  material: MaterialWithRelations;
  showSubjectBadge?: boolean;
}) {
  const subjectMeta = material.subject
    ? getSubjectBySlug(material.subject.slug)
    : undefined;
  const snippet = createPlainSnippet(material.summary);
  const hasVideo = Boolean(material.youtube_id);
  const noteCount = material.note_images.length;
  const hasSummary = Boolean(material.summary.trim());

  return (
    <Link
      href={`/materi/${material.id}`}
      className="group flex cursor-pointer flex-col justify-between rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 transition-colors duration-150 hover:bg-[#FAF8F3]"
    >
      <div>
        {/* Top Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {showSubjectBadge && material.subject && (
              <span
                className={`rounded-lg border border-[#1E1F23] px-2.5 py-0.5 text-[11px] font-bold text-[#1E1F23] ${
                  subjectMeta?.cardBg ?? "bg-[#FFE27A]"
                }`}
              >
                {material.subject.name}
              </span>
            )}
            {material.topic && (
              <span className="rounded-lg border border-[#1E1F23]/20 bg-[#FAF8F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E1F23]">
                {material.topic.name}
              </span>
            )}
          </div>

          {material.duration_label && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <Clock className="h-3.5 w-3.5" />
              {material.duration_label}
            </span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-heading mt-3.5 text-lg font-bold leading-snug text-[#1E1F23] group-hover:text-[#EA582C]">
          {material.title}
        </h3>

        {/* Snippet */}
        {snippet && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
            {snippet}
          </p>
        )}
      </div>

      {/* Footer Format Pills + CTA */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#1E1F23]/12 pt-3.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#1E1F23]">
          {hasVideo && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#FFE27A] px-2 py-0.5">
              <PlayCircle className="h-3 w-3" />
              Video
            </span>
          )}
          {noteCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#DFC8FF] px-2 py-0.5">
              <ImageIcon className="h-3 w-3" />
              {noteCount} Foto
            </span>
          )}
          {hasSummary && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#C7EEFF] px-2 py-0.5">
              <FileText className="h-3 w-3" />
              Ringkasan
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#EA582C]">
          <span>Pelajari</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}
