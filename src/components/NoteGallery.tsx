"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import type { NoteImage } from "@/types/database";

export function NoteGallery({
  images,
  title,
}: {
  images: NoteImage[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % images.length
        );
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, images.length]);

  if (images.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#1E1F23]/25 bg-[#FAF8F3] p-6 text-center text-sm text-slate-600">
        Belum ada foto coretan atau catatan tulis tangan pada materi ini.
      </div>
    );
  }

  const activeImage = activeIndex !== null ? images[activeIndex] : null;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {images.map((img, idx) => (
          <button
            key={`${img.url}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="group relative cursor-pointer overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] text-left transition-colors hover:bg-white"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={img.caption || `Catatan ${title} #${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg border border-[#1E1F23] bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1E1F23]">
                <Expand className="h-3.5 w-3.5" />
                <span>Perbesar</span>
              </span>
            </div>
            <div className="border-t border-[#1E1F23]/12 px-4 py-2.5">
              <p className="text-xs font-semibold text-[#1E1F23]">
                {img.caption || `Catatan Coretan #${idx + 1}`}
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {activeImage && activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto catatan"
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-white"
          >
            <div className="flex items-center justify-between border-b border-[#1E1F23]/12 px-4 py-3">
              <p className="text-sm font-bold text-[#1E1F23]">
                {activeImage.caption || `Catatan Coretan #${activeIndex + 1}`}
                <span className="ml-2 text-xs font-medium text-slate-500">
                  ({activeIndex + 1} / {images.length})
                </span>
              </p>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                aria-label="Tutup pratinjau"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#1E1F23]/20 text-[#1E1F23] hover:bg-slate-100"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[#1E1F23] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeImage.url}
                alt={activeImage.caption || `Catatan ${title}`}
                className="max-h-[72dvh] max-w-full rounded-lg object-contain"
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex(
                        (activeIndex - 1 + images.length) % images.length
                      )
                    }
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#1E1F23] bg-white/95 text-[#1E1F23] shadow-sm hover:bg-[#FFE27A]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((activeIndex + 1) % images.length)
                    }
                    aria-label="Foto berikutnya"
                    className="absolute right-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#1E1F23] bg-white/95 text-[#1E1F23] shadow-sm hover:bg-[#FFE27A]"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
