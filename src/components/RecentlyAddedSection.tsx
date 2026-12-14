"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowUpRight,
  Atom,
  ClipboardCheck,
  Clock,
  FileText,
  FlaskConical,
  Hand,
  Play,
  Sigma,
  Sparkles,
  Video,
} from "lucide-react";
import { getSupabaseBrowserClient, getSupabaseEnv } from "@/lib/supabase/client";
import type { SubjectSlug } from "@/lib/subjects";

export type RecentlyAddedCategory = "Recording" | "Materi" | "Latihan Soal";

export interface RecentlyAddedItem {
  id: string;
  href: string;
  primaryCategory: RecentlyAddedCategory;
  categories: RecentlyAddedCategory[];
  title: string;
  meta: string;
  createdAt: string;
  thumbnailUrl: string | null;
  isVideoThumb: boolean;
  subjectSlug: SubjectSlug | null;
  subjectName: string;
}

const DRAG_THRESHOLD_PX = 6;

const FALLBACK_ITEMS: RecentlyAddedItem[] = [
  {
    id: "fallback-1",
    href: "/mapel/kimia",
    primaryCategory: "Recording",
    categories: ["Recording"],
    title: "Rekaman Sesi: Stoikiometri & Pereaksi Pembatas",
    meta: "Kimia • Baru ditambahkan",
    createdAt: "2026-12-14T00:00:00Z",
    thumbnailUrl: null,
    isVideoThumb: true,
    subjectSlug: "kimia",
    subjectName: "Kimia",
  },
  {
    id: "fallback-2",
    href: "/mapel/matematika",
    primaryCategory: "Materi",
    categories: ["Materi"],
    title: "Rangkuman Materi: Turunan Fungsi Trigonometri",
    meta: "Matematika • Terbaru",
    createdAt: "2026-12-13T00:00:00Z",
    thumbnailUrl: null,
    isVideoThumb: false,
    subjectSlug: "matematika",
    subjectName: "Matematika",
  },
  {
    id: "fallback-3",
    href: "/mapel/fisika",
    primaryCategory: "Latihan Soal",
    categories: ["Latihan Soal"],
    title: "Latihan Soal: Kinematika & Grafik GLBB",
    meta: "Fisika • Terbaru",
    createdAt: "2026-12-12T00:00:00Z",
    thumbnailUrl: null,
    isVideoThumb: false,
    subjectSlug: "fisika",
    subjectName: "Fisika",
  },
];

type FilterTab = "Semua" | RecentlyAddedCategory;
const FILTER_TABS: FilterTab[] = [
  "Semua",
  "Recording",
  "Materi",
  "Latihan Soal",
];

function formatRelativeTimeId(isoString: string, nowMs: number): string {
  const parsed = Date.parse(isoString);
  if (Number.isNaN(parsed)) return "Terbaru";

  const diffMs = Math.max(0, nowMs - parsed);
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMinutes < 60) return "Baru ditambahkan";
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays === 1) return "Kemarin";
  if (diffDays < 7) return `${diffDays} hari lalu`;

  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(parsed));
  } catch {
    return "Terbaru";
  }
}

function extractFirstNoteImageUrl(raw: unknown): string | null {
  if (!Array.isArray(raw)) return null;
  for (const entry of raw) {
    if (
      typeof entry === "object" &&
      entry !== null &&
      typeof (entry as Record<string, unknown>).url === "string"
    ) {
      const url = String((entry as Record<string, unknown>).url).trim();
      if (url) return url;
    }
  }
  return null;
}

async function fetchLiveRecentlyAdded(): Promise<RecentlyAddedItem[]> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) return FALLBACK_ITEMS;

  const supabase = getSupabaseBrowserClient();
  const [subjectsRes, topicsRes, materialsRes, quizzesRes] = await Promise.all([
    supabase.from("subjects").select("id, slug, name"),
    supabase.from("topics").select("id, name"),
    supabase
      .from("materials")
      .select(
        "id, subject_id, topic_id, title, summary, youtube_id, note_images, created_at, updated_at"
      )
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("quizzes")
      .select("id, subject_id, topic_id, title, created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  if (materialsRes.error && quizzesRes.error) {
    return FALLBACK_ITEMS;
  }

  const nowMs = Date.now();

  const subjectsMap = new Map<
    string,
    { slug: SubjectSlug; name: string }
  >();
  for (const s of (subjectsRes.data ?? []) as Record<string, unknown>[]) {
    subjectsMap.set(String(s.id), {
      slug: String(s.slug) as SubjectSlug,
      name: String(s.name),
    });
  }

  const topicsMap = new Map<string, string>();
  for (const t of (topicsRes.data ?? []) as Record<string, unknown>[]) {
    topicsMap.set(String(t.id), String(t.name));
  }

  const combined: RecentlyAddedItem[] = [];

  for (const row of (materialsRes.data ?? []) as Record<string, unknown>[]) {
    const subject = subjectsMap.get(String(row.subject_id ?? ""));
    const topicName = row.topic_id ? topicsMap.get(String(row.topic_id)) : null;
    const youtubeId = row.youtube_id ? String(row.youtube_id).trim() : "";
    const firstNoteUrl = extractFirstNoteImageUrl(row.note_images);
    const hasSummaryOrNotes =
      Boolean(String(row.summary ?? "").trim()) || Boolean(firstNoteUrl);

    const hasVideo = Boolean(youtubeId);
    const primaryCategory: RecentlyAddedCategory =
      hasVideo && !hasSummaryOrNotes ? "Recording" : hasSummaryOrNotes ? "Materi" : "Recording";

    const categories: RecentlyAddedCategory[] = [];
    if (hasVideo) categories.push("Recording");
    if (hasSummaryOrNotes || !hasVideo) categories.push("Materi");

    const timestamp = String(row.created_at ?? "");
    const timeLabel = formatRelativeTimeId(timestamp, nowMs);
    const subjectName = subject?.name ?? "Materi";
    const metaParts = [subjectName, topicName, timeLabel].filter(Boolean);

    const thumbnailUrl = youtubeId
      ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
      : firstNoteUrl;

    combined.push({
      id: `mat-${String(row.id)}`,
      href: `/materi/${String(row.id)}`,
      primaryCategory,
      categories,
      title: String(row.title ?? ""),
      meta: metaParts.join(" • "),
      createdAt: timestamp,
      thumbnailUrl,
      isVideoThumb: hasVideo,
      subjectSlug: subject?.slug ?? null,
      subjectName,
    });
  }

  for (const row of (quizzesRes.data ?? []) as Record<string, unknown>[]) {
    const subject = subjectsMap.get(String(row.subject_id ?? ""));
    const topicName = row.topic_id ? topicsMap.get(String(row.topic_id)) : null;
    const timestamp = String(row.created_at ?? "");
    const timeLabel = formatRelativeTimeId(timestamp, nowMs);
    const subjectName = subject?.name ?? "Latihan";
    const metaParts = [subjectName, topicName, timeLabel].filter(Boolean);

    combined.push({
      id: `quiz-${String(row.id)}`,
      href: `/kuis/${String(row.id)}`,
      primaryCategory: "Latihan Soal",
      categories: ["Latihan Soal"],
      title: String(row.title ?? ""),
      meta: metaParts.join(" • "),
      createdAt: timestamp,
      thumbnailUrl: null,
      isVideoThumb: false,
      subjectSlug: subject?.slug ?? null,
      subjectName,
    });
  }

  combined.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return combined.length > 0 ? combined.slice(0, 12) : FALLBACK_ITEMS;
}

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

function IllustratedThumbnail({ item }: { item: RecentlyAddedItem }) {
  const slug = item.subjectSlug;
  const bgClass =
    slug === "fisika"
      ? "from-[#FFE27A] via-[#FFF1B8] to-[#FAF8F3]"
      : slug === "matematika"
        ? "from-[#DFC8FF] via-[#EFE3FF] to-[#FAF8F3]"
        : slug === "kimia"
          ? "from-[#C7EEFF] via-[#E3F7FF] to-[#FAF8F3]"
          : "from-[#FFE27A] via-[#FAF8F3] to-[#C7EEFF]";

  const SubjectGraphic =
    slug === "fisika" ? Atom : slug === "matematika" ? Sigma : FlaskConical;

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br ${bgClass}`}
    >
      {/* Subtle Graph Paper Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(30, 31, 35, 0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 31, 35, 0.1) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      />

      {/* Center Emblem */}
      <div className="relative z-10 flex flex-col items-center gap-1.5">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] shadow-xs">
          {item.primaryCategory === "Latihan Soal" ? (
            <ClipboardCheck className="h-6 w-6 text-[#EA582C]" />
          ) : (
            <SubjectGraphic className="h-6 w-6 text-[#1E1F23]" />
          )}
        </span>
        <span className="rounded-md border border-[#1E1F23]/25 bg-white/85 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#1E1F23]">
          {item.subjectName}
        </span>
      </div>
    </div>
  );
}

function CardThumbnail({ item }: { item: RecentlyAddedItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#1E1F23] bg-[#1E1F23]">
      {item.thumbnailUrl && !imgFailed ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            draggable={false}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="pointer-events-none h-full w-full select-none object-cover"
          />
          {item.isVideoThumb && (
            <span
              aria-hidden="true"
              className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#1E1F23] bg-[#EA582C] text-white shadow-xs"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
          )}
        </>
      ) : (
        <IllustratedThumbnail item={item} />
      )}
    </div>
  );
}

export function RecentlyAddedSection() {
  const [items, setItems] = useState<RecentlyAddedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<FilterTab>("Semua");
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const velocityRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isPointerDownRef = useRef(false);
  const hasDraggedRef = useRef(false);
  const isDraggingRef = useRef(false);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const dragStartXRef = useRef(0);
  const dragStartOffsetRef = useRef(0);
  const lastPointerXRef = useRef(0);
  const lastPointerTimeRef = useRef(0);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchLiveRecentlyAdded().then((liveItems) => {
      if (!active) return;
      setItems(liveItems);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const visibleItems = useMemo(() => {
    if (selectedCategory === "Semua") return items;
    return items.filter((item) => item.categories.includes(selectedCategory));
  }, [items, selectedCategory]);

  // Pastikan 1 set dasar selalu lebih lebar dari layar desktop agar loop tak pernah putus
  const doubledTrackItems = useMemo(() => {
    if (visibleItems.length === 0) return [];
    const repeatCount =
      visibleItems.length <= 2 ? 4 : visibleItems.length <= 4 ? 2 : 1;
    const baseSet = Array.from({ length: repeatCount }, (_, rIdx) =>
      visibleItems.map((item) => ({
        ...item,
        setKey: `${item.id}-r${rIdx}`,
      }))
    ).flat();

    return [
      ...baseSet.map((item) => ({
        ...item,
        trackKey: `first-${item.setKey}`,
        isClone: false,
      })),
      ...baseSet.map((item) => ({
        ...item,
        trackKey: `second-${item.setKey}`,
        isClone: true,
      })),
    ];
  }, [visibleItems]);

  // Reset posisi saat berganti tab filter
  useEffect(() => {
    offsetRef.current = 0;
    velocityRef.current = 0;
    if (trackRef.current) {
      trackRef.current.style.transform = "translate3d(0px, 0, 0)";
    }
  }, [selectedCategory, doubledTrackItems.length]);

  // Engine Auto-Scroll + Momentum Drag 60fps berbasis requestAnimationFrame
  useEffect(() => {
    if (loading || doubledTrackItems.length === 0) return;

    let rafId = 0;
    let prevTime = performance.now();
    const AUTO_SPEED_PX_PER_SEC = 42;

    const wrapOffset = (val: number, halfWidth: number) => {
      if (halfWidth <= 0) return 0;
      return ((val % halfWidth) + halfWidth) % halfWidth;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const trackEl = trackRef.current;
      if (trackEl) {
        const halfWidth = trackEl.scrollWidth / 2;

        if (halfWidth > 0) {
          if (!isPointerDownRef.current && !isDraggingRef.current) {
            if (Math.abs(velocityRef.current) > 2) {
              offsetRef.current = wrapOffset(
                offsetRef.current + velocityRef.current * dt,
                halfWidth
              );
              velocityRef.current *= Math.pow(0.92, dt * 60);
            } else {
              velocityRef.current = 0;
              if (!isHoveredRef.current) {
                offsetRef.current = wrapOffset(
                  offsetRef.current + AUTO_SPEED_PX_PER_SEC * dt,
                  halfWidth
                );
              }
            }
          }

          trackEl.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [loading, doubledTrackItems.length]);

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const trackEl = trackRef.current;
    if (!trackEl) return;

    isPointerDownRef.current = true;
    hasDraggedRef.current = false;
    suppressClickRef.current = false;
    velocityRef.current = 0;
    dragStartXRef.current = e.clientX;
    dragStartOffsetRef.current = offsetRef.current;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = performance.now();
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!isPointerDownRef.current) return;
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const rawDeltaX = e.clientX - dragStartXRef.current;
    if (!hasDraggedRef.current) {
      if (Math.abs(rawDeltaX) < DRAG_THRESHOLD_PX) return;

      hasDraggedRef.current = true;
      isDraggingRef.current = true;
      setIsDraggingUI(true);
      dragStartXRef.current = e.clientX;
      dragStartOffsetRef.current = offsetRef.current;
      lastPointerXRef.current = e.clientX;
      lastPointerTimeRef.current = performance.now();

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture unsupported
      }
      return;
    }

    const halfWidth = trackEl.scrollWidth / 2;
    if (halfWidth <= 0) return;

    const deltaX = e.clientX - dragStartXRef.current;
    const nextOffset =
      (((dragStartOffsetRef.current - deltaX) % halfWidth) + halfWidth) %
      halfWidth;

    offsetRef.current = nextOffset;
    trackEl.style.transform = `translate3d(${-nextOffset}px, 0, 0)`;

    const now = performance.now();
    const dtMs = now - lastPointerTimeRef.current;
    if (dtMs > 0) {
      const dx = lastPointerXRef.current - e.clientX;
      velocityRef.current = (dx / dtMs) * 1000;
      lastPointerXRef.current = e.clientX;
      lastPointerTimeRef.current = now;
    }
  }

  function endPointerDrag(e: ReactPointerEvent<HTMLDivElement>) {
    if (!isPointerDownRef.current) return;
    const wasDragging = hasDraggedRef.current;

    isPointerDownRef.current = false;
    hasDraggedRef.current = false;
    isDraggingRef.current = false;
    setIsDraggingUI(false);
    if (e.pointerType !== "mouse") {
      isHoveredRef.current = false;
    }

    if (wasDragging) {
      suppressClickRef.current = true;
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
        suppressTimerRef.current = null;
      }, 120);

      if (performance.now() - lastPointerTimeRef.current > 80) {
        velocityRef.current = 0;
      }

      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    }
  }

  function handleContainerClickCapture(e: ReactMouseEvent<HTMLDivElement>) {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      suppressClickRef.current = false;
    }
  }

  return (
    <section
      id="recently-added"
      aria-labelledby="heading-recently-added"
      className="min-w-0 overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6"
    >
      {/* Header Row + Filter Pills */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#FAF8F3] px-2.5 py-1 text-[11px] font-bold text-[#1E1F23]">
              <Sparkles className="h-3 w-3 text-[#EA582C]" />
              <span>Feed Aktivitas Live</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Hand className="h-3 w-3 text-[#EA582C]" />
              <span>Klik untuk buka • Tahan &amp; geser untuk scroll</span>
            </span>
          </div>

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

      {/* Carousel Body */}
      {loading ? (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="h-60 animate-pulse rounded-2xl border border-[#1E1F23]/15 bg-[#FAF8F3]" />
          <div className="hidden h-60 animate-pulse rounded-2xl border border-[#1E1F23]/15 bg-[#FAF8F3] sm:block" />
          <div className="hidden h-60 animate-pulse rounded-2xl border border-[#1E1F23]/15 bg-[#FAF8F3] sm:block" />
        </div>
      ) : doubledTrackItems.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#1E1F23]/25 bg-[#FAF8F3] p-6 text-center text-sm text-slate-600">
          Belum ada item terbaru pada kategori{" "}
          <strong className="text-[#1E1F23]">{selectedCategory}</strong>.
        </div>
      ) : (
        <div
          key={selectedCategory}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") {
              isHoveredRef.current = true;
            }
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") {
              isHoveredRef.current = false;
            }
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endPointerDrag}
          onPointerCancel={endPointerDrag}
          onClickCapture={handleContainerClickCapture}
          className={`marquee-container animate-filter-enter mt-5 select-none py-1.5 ${
            isDraggingUI ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          {/* Subtle Left & Right Fade Gradients */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-7 bg-gradient-to-r from-white to-transparent sm:w-12"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-7 bg-gradient-to-l from-white to-transparent sm:w-12"
          />

          <div ref={trackRef} className="marquee-track">
            {doubledTrackItems.map((item) => {
              const style = getCategoryStyle(item.primaryCategory);
              const Icon = style.icon;

              return (
                <article
                  key={item.trackKey}
                  aria-hidden={item.isClone ? "true" : undefined}
                  className="card-interactive mr-4 flex w-[265px] shrink-0 flex-col rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] p-3.5 sm:w-[295px] sm:p-4"
                >
                  <Link
                    href={item.href}
                    draggable={false}
                    tabIndex={item.isClone ? -1 : undefined}
                    className="group flex h-full flex-col justify-between focus:outline-none"
                  >
                    <div>
                      {/* Visual Thumbnail */}
                      <CardThumbnail item={item} />

                      {/* Category Badge */}
                      <div className="mt-3 flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] px-2.5 py-0.5 text-[11px] font-bold text-[#1E1F23] ${style.badgeBg}`}
                        >
                          <Icon className="h-3 w-3" />
                          <span>{item.primaryCategory}</span>
                        </span>
                      </div>

                      {/* Item Title */}
                      <h3 className="font-heading mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-[#1E1F23] transition-colors group-hover:text-[#EA582C] sm:text-base">
                        {item.title}
                      </h3>
                    </div>

                    {/* Metadata Footer */}
                    <div className="mt-3.5 flex items-center gap-1.5 border-t border-[#1E1F23]/12 pt-2.5 text-xs font-medium text-slate-600">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#EA582C]" />
                      <span className="truncate">{item.meta}</span>
                      <ArrowUpRight className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#EA582C]" />
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
