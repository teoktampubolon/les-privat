"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Eye,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  TrendingUp,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { MarkdownMath } from "@/components/MarkdownMath";
import { TeacherLogoutButton } from "@/components/TeacherLogoutButton";
import { getSubjectBySlug } from "@/lib/subjects";
import { getSupabaseBrowserClient, getSupabaseEnv } from "@/lib/supabase/client";
import type {
  DbQuiz,
  DbQuizAttempt,
  DbQuizQuestion,
  DbSubject,
} from "@/types/database";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

interface AttemptWithRelations extends DbQuizAttempt {
  quiz: Pick<DbQuiz, "id" | "title" | "subject_id"> | null;
  subject: Pick<DbSubject, "id" | "slug" | "name"> | null;
}

interface AdminResultsPayload {
  subjects: DbSubject[];
  quizzes: DbQuiz[];
  questionsByQuizId: Record<string, DbQuizQuestion[]>;
  attempts: AttemptWithRelations[];
  error: string | null;
}

function normalizeAnswers(raw: unknown): Record<string, number> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return {};
  }
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "number" && Number.isFinite(v)) {
      out[k] = v;
    }
  }
  return out;
}

function formatDateTimeId(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

function formatShortDateId(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

function getSubjectDotColor(slug: string | undefined): string {
  switch (slug) {
    case "fisika":
      return "#D97706";
    case "matematika":
      return "#7C3AED";
    case "kimia":
      return "#0284C7";
    default:
      return "#EA582C";
  }
}

function getPercentageBadgeClass(pct: number): string {
  if (pct >= 80) return "bg-emerald-100 text-emerald-900 border-emerald-700";
  if (pct >= 60) return "bg-[#FFE27A] text-[#1E1F23] border-[#1E1F23]";
  return "bg-rose-100 text-rose-900 border-rose-700";
}

async function fetchAdminResultsData(): Promise<AdminResultsPayload> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return {
      subjects: [],
      quizzes: [],
      questionsByQuizId: {},
      attempts: [],
      error: "Konfigurasi Supabase (.env.local) belum siap.",
    };
  }

  const supabase = getSupabaseBrowserClient();
  const [subjectsRes, quizzesRes, questionsRes, attemptsRes] =
    await Promise.all([
      supabase
        .from("subjects")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("quizzes")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("quiz_questions")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      supabase
        .from("quiz_attempts")
        .select("*")
        .order("completed_at", { ascending: false }),
    ]);

  const firstError =
    subjectsRes.error ||
    quizzesRes.error ||
    questionsRes.error ||
    attemptsRes.error;

  if (firstError) {
    return {
      subjects: [],
      quizzes: [],
      questionsByQuizId: {},
      attempts: [],
      error: firstError.message,
    };
  }

  const subjects = (subjectsRes.data ?? []) as DbSubject[];
  const quizzes = (quizzesRes.data ?? []) as DbQuiz[];
  const subjectsMap = new Map(subjects.map((s) => [s.id, s]));
  const quizzesMap = new Map(quizzes.map((q) => [q.id, q]));

  const questionsByQuizId: Record<string, DbQuizQuestion[]> = {};
  for (const row of (questionsRes.data ?? []) as Record<string, unknown>[]) {
    const qId = String(row.quiz_id ?? "");
    if (!questionsByQuizId[qId]) questionsByQuizId[qId] = [];
    questionsByQuizId[qId].push({
      id: String(row.id),
      quiz_id: qId,
      question_text: String(row.question_text ?? ""),
      options: Array.isArray(row.options)
        ? row.options.map((o) => String(o ?? ""))
        : [],
      correct_option_index: Number(row.correct_option_index ?? 0),
      explanation: String(row.explanation ?? ""),
      points: Number(row.points ?? 10),
      sort_order: Number(row.sort_order ?? 0),
      created_at: String(row.created_at ?? ""),
    });
  }

  const attempts: AttemptWithRelations[] = (
    (attemptsRes.data ?? []) as Record<string, unknown>[]
  ).map((row) => {
    const quizId = String(row.quiz_id ?? "");
    const quiz = quizzesMap.get(quizId) ?? null;
    const subject = quiz ? subjectsMap.get(quiz.subject_id) ?? null : null;

    return {
      id: String(row.id),
      quiz_id: quizId,
      student_id: row.student_id ? String(row.student_id) : null,
      student_name: String(row.student_name ?? "Anonim"),
      score: Number(row.score ?? 0),
      max_score: Number(row.max_score ?? 0),
      percentage: Number(row.percentage ?? 0),
      answers: normalizeAnswers(row.answers),
      completed_at: String(row.completed_at ?? ""),
      quiz: quiz
        ? { id: quiz.id, title: quiz.title, subject_id: quiz.subject_id }
        : null,
      subject: subject
        ? { id: subject.id, slug: subject.slug, name: subject.name }
        : null,
    };
  });

  return { subjects, quizzes, questionsByQuizId, attempts, error: null };
}

export function AdminResultsDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuizFilter = searchParams.get("quiz") ?? "all";

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<DbSubject[]>([]);
  const [quizzes, setQuizzes] = useState<DbQuiz[]>([]);
  const [questionsByQuizId, setQuestionsByQuizId] = useState<
    Record<string, DbQuizQuestion[]>
  >({});
  const [attempts, setAttempts] = useState<AttemptWithRelations[]>([]);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudentKey, setSelectedStudentKey] = useState<string>("all");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [selectedQuizId, setSelectedQuizId] =
    useState<string>(initialQuizFilter);

  // Chart interaction
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  // Modals & feedback
  const [detailTarget, setDetailTarget] = useState<AttemptWithRelations | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<AttemptWithRelations | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAdminResultsData().then((data) => {
      if (!active) return;
      setSubjects(data.subjects);
      setQuizzes(data.quizzes);
      setQuestionsByQuizId(data.questionsByQuizId);
      setAttempts(data.attempts);
      setLoadError(data.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const reloadData = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminResultsData();
    setSubjects(data.subjects);
    setQuizzes(data.quizzes);
    setQuestionsByQuizId(data.questionsByQuizId);
    setAttempts(data.attempts);
    setLoadError(data.error);
    setLoading(false);
  }, []);

  // Unique student list
  const uniqueStudents = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of attempts) {
      const clean = a.student_name.trim() || "Anonim";
      const key = clean.toLowerCase();
      if (!map.has(key)) {
        map.set(key, clean);
      }
    }
    return Array.from(map.entries())
      .map(([key, label]) => ({ key, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "id"));
  }, [attempts]);

  const availableQuizzes = useMemo(() => {
    if (selectedSubjectId === "all") return quizzes;
    return quizzes.filter((q) => q.subject_id === selectedSubjectId);
  }, [quizzes, selectedSubjectId]);

  const filteredAttempts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attempts.filter((item) => {
      if (selectedSubjectId !== "all") {
        if (item.subject?.id !== selectedSubjectId) return false;
      }
      if (selectedQuizId !== "all" && item.quiz_id !== selectedQuizId) {
        return false;
      }
      if (selectedStudentKey !== "all") {
        const key = (item.student_name.trim() || "Anonim").toLowerCase();
        if (key !== selectedStudentKey) return false;
      }
      if (!q) return true;
      return (
        item.student_name.toLowerCase().includes(q) ||
        (item.quiz?.title.toLowerCase().includes(q) ?? false) ||
        (item.subject?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [
    attempts,
    searchQuery,
    selectedSubjectId,
    selectedQuizId,
    selectedStudentKey,
  ]);

  // Summary Stats
  const stats = useMemo(() => {
    const total = filteredAttempts.length;
    const uniqueSet = new Set(
      filteredAttempts.map((a) =>
        (a.student_name.trim() || "Anonim").toLowerCase()
      )
    );
    const avg =
      total > 0
        ? Math.round(
            (filteredAttempts.reduce((sum, a) => sum + a.percentage, 0) /
              total) *
              10
          ) / 10
        : 0;
    const best =
      total > 0
        ? Math.round(
            Math.max(...filteredAttempts.map((a) => a.percentage)) * 10
          ) / 10
        : 0;
    return {
      total,
      uniqueStudents: uniqueSet.size,
      avgPercentage: avg,
      bestPercentage: best,
    };
  }, [filteredAttempts]);

  // Per-student summary
  const studentSummaries = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        name: string;
        count: number;
        totalPct: number;
        bestPct: number;
        lastAt: string;
      }
    >();

    for (const a of filteredAttempts) {
      const cleanName = a.student_name.trim() || "Anonim";
      const key = cleanName.toLowerCase();
      const existing = groups.get(key);
      if (!existing) {
        groups.set(key, {
          key,
          name: cleanName,
          count: 1,
          totalPct: a.percentage,
          bestPct: a.percentage,
          lastAt: a.completed_at,
        });
      } else {
        existing.count += 1;
        existing.totalPct += a.percentage;
        if (a.percentage > existing.bestPct) existing.bestPct = a.percentage;
        if (a.completed_at > existing.lastAt) existing.lastAt = a.completed_at;
      }
    }

    return Array.from(groups.values())
      .map((g) => ({
        ...g,
        avgPct: Math.round((g.totalPct / g.count) * 10) / 10,
        bestPct: Math.round(g.bestPct * 10) / 10,
      }))
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }, [filteredAttempts]);

  // Chart data (chronological oldest -> newest, capped at latest 20)
  const chartPoints = useMemo(() => {
    const chronological = [...filteredAttempts].reverse();
    const sliced =
      chronological.length > 20
        ? chronological.slice(chronological.length - 20)
        : chronological;
    return sliced;
  }, [filteredAttempts]);

  const activeChartPoint = useMemo(() => {
    if (chartPoints.length === 0) return null;
    if (selectedPointId) {
      const found = chartPoints.find((p) => p.id === selectedPointId);
      if (found) return found;
    }
    return chartPoints[chartPoints.length - 1];
  }, [chartPoints, selectedPointId]);

  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    selectedStudentKey !== "all" ||
    selectedSubjectId !== "all" ||
    selectedQuizId !== "all";

  function handleResetFilters() {
    setSearchQuery("");
    setSelectedStudentKey("all");
    setSelectedSubjectId("all");
    setSelectedQuizId("all");
  }

  function handleSelectSubject(subjectId: string) {
    setSelectedSubjectId(subjectId);
    if (
      selectedQuizId !== "all" &&
      subjectId !== "all" &&
      !quizzes.some(
        (q) => q.id === selectedQuizId && q.subject_id === subjectId
      )
    ) {
      setSelectedQuizId("all");
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("quiz_attempts")
        .delete()
        .eq("id", deleteTarget.id);

      if (error) throw new Error(error.message);

      const deletedName = deleteTarget.student_name;
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        message: `Riwayat pengerjaan milik "${deletedName}" berhasil dihapus.`,
      });
      await reloadData();
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal menghapus riwayat pengerjaan.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  // SVG chart geometry
  const svgWidth = 680;
  const svgHeight = 220;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 18;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  const plottedCoords = chartPoints.map((pt, idx) => {
    const x =
      chartPoints.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (chartPoints.length - 1)) * plotW;
    const clampedPct = Math.max(0, Math.min(100, pt.percentage));
    const y = padTop + ((100 - clampedPct) / 100) * plotH;
    return { pt, x, y };
  });

  const polylinePoints = plottedCoords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#C7EEFF] px-3 py-1 text-xs font-semibold text-[#1E1F23]">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Pantau Murid</span>
          </span>
          <h1 className="font-heading mt-2.5 text-2xl font-bold text-[#1E1F23] sm:text-3xl">
            Hasil Kuis &amp; Grafik Perkembangan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Lihat seluruh riwayat pengerjaan kuis murid, analisis jawaban, dan
            tren nilai dari waktu ke waktu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void reloadData()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#FFE27A] disabled:opacity-60 sm:text-sm"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            <span>Muat Ulang</span>
          </button>

          <TeacherLogoutButton />
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-2xl border-[1.5px] px-4 py-3 text-sm font-medium ${
            feedback.type === "success"
              ? "border-emerald-700 bg-emerald-50 text-emerald-900"
              : "border-rose-700 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-700" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup notifikasi"
            className="cursor-pointer rounded-md p-1 hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border-[1.5px] border-rose-700 bg-rose-50 p-5 text-sm text-rose-800"
        >
          Gagal memuat hasil kuis: {loadError}
        </div>
      )}

      {/* 4 Summary Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Total Pengerjaan</span>
            <ClipboardList className="h-4 w-4 text-[#EA582C]" />
          </div>
          <p className="font-heading mt-1.5 text-2xl font-bold text-[#1E1F23]">
            {stats.total}
          </p>
        </div>

        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1E1F23]/80">
            <span>Murid Unik</span>
            <Users className="h-4 w-4 text-[#1E1F23]" />
          </div>
          <p className="font-heading mt-1.5 text-2xl font-bold text-[#1E1F23]">
            {stats.uniqueStudents}
          </p>
        </div>

        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#DFC8FF] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1E1F23]/80">
            <span>Rata-rata Nilai</span>
            <TrendingUp className="h-4 w-4 text-[#1E1F23]" />
          </div>
          <p className="font-heading mt-1.5 text-2xl font-bold text-[#1E1F23]">
            {stats.avgPercentage}%
          </p>
        </div>

        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#C7EEFF] p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#1E1F23]/80">
            <span>Nilai Tertinggi</span>
            <Award className="h-4 w-4 text-[#1E1F23]" />
          </div>
          <p className="font-heading mt-1.5 text-2xl font-bold text-[#1E1F23]">
            {stats.bestPercentage}%
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama murid atau judul kuis..."
              aria-label="Cari hasil kuis"
              className="w-full rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] py-2.5 pr-3 pl-10 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="filter-student" className="sr-only">
              Filter Murid
            </label>
            <select
              id="filter-student"
              value={selectedStudentKey}
              onChange={(e) => setSelectedStudentKey(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] px-3 py-2.5 text-sm font-medium text-[#1E1F23] focus:border-[#1E1F23] focus:outline-none"
            >
              <option value="all">Semua Murid ({uniqueStudents.length})</option>
              {uniqueStudents.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label htmlFor="filter-quiz" className="sr-only">
              Filter Kuis
            </label>
            <select
              id="filter-quiz"
              value={selectedQuizId}
              onChange={(e) => setSelectedQuizId(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] px-3 py-2.5 text-sm font-medium text-[#1E1F23] focus:border-[#1E1F23] focus:outline-none"
            >
              <option value="all">Semua Paket Kuis</option>
              {availableQuizzes.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectSubject("all")}
              className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedSubjectId === "all"
                  ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                  : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
              }`}
            >
              Semua Mapel
            </button>
            {subjects.map((s) => {
              const active = selectedSubjectId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleSelectSubject(s.id)}
                  className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                      : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] px-3 py-1.5 text-xs font-semibold text-[#1E1F23] hover:bg-[#FFE27A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Grafik Perkembangan Nilai */}
      <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
              Grafik Perkembangan Nilai
            </h2>
            <p className="text-xs text-slate-600">
              {filteredAttempts.length > 20
                ? "Menampilkan 20 pengerjaan terbaru secara kronologis (klik titik untuk detail)."
                : "Urutan kronologis dari pengerjaan paling awal hingga terbaru (klik titik untuk detail)."}
            </p>
          </div>

          {/* Subject Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#1E1F23]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" />
              Fisika
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" />
              Matematika
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
              Kimia
            </span>
          </div>
        </div>

        {loading ? (
          <div className="mt-4 h-56 animate-pulse rounded-xl bg-[#FAF8F3]" />
        ) : chartPoints.length > 0 ? (
          <div className="mt-4 space-y-3">
            <div className="overflow-x-auto rounded-xl border border-[#1E1F23]/15 bg-[#FAF8F3] p-3">
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="h-52 w-full min-w-[460px]"
                role="img"
                aria-label="Grafik perkembangan nilai kuis murid"
              >
                {[0, 25, 50, 75, 100].map((pct) => {
                  const y = padTop + ((100 - pct) / 100) * plotH;
                  return (
                    <g key={pct}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={svgWidth - padRight}
                        y2={y}
                        stroke="#1E1F23"
                        strokeOpacity={pct === 0 ? 0.25 : 0.1}
                        strokeDasharray={pct === 0 ? undefined : "4 4"}
                      />
                      <text
                        x={padLeft - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-500 text-[10px] font-medium"
                      >
                        {pct}%
                      </text>
                    </g>
                  );
                })}

                {plottedCoords.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#1E1F23"
                    strokeWidth={2.5}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={polylinePoints}
                  />
                )}

                {plottedCoords.map(({ pt, x, y }) => {
                  const isActive = activeChartPoint?.id === pt.id;
                  const fill = getSubjectDotColor(pt.subject?.slug);
                  return (
                    <g
                      key={pt.id}
                      onClick={() => setSelectedPointId(pt.id)}
                      className="cursor-pointer"
                    >
                      {isActive && (
                        <circle
                          cx={x}
                          cy={y}
                          r={10}
                          fill={fill}
                          fillOpacity={0.22}
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={isActive ? 6 : 4.5}
                        fill={fill}
                        stroke="#1E1F23"
                        strokeWidth={1.5}
                      />
                      <text
                        x={x}
                        y={svgHeight - 10}
                        textAnchor="middle"
                        className="fill-slate-600 text-[9px] font-medium"
                      >
                        {formatShortDateId(pt.completed_at)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {activeChartPoint && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#1E1F23]">
                    {activeChartPoint.student_name}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="font-medium text-slate-700">
                    {activeChartPoint.quiz?.title ?? "Kuis"}
                  </span>
                  {activeChartPoint.subject && (
                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-[#1E1F23]">
                      {activeChartPoint.subject.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#EA582C]">
                    Nilai {Math.round(activeChartPoint.percentage)}% (
                    {activeChartPoint.score}/{activeChartPoint.max_score})
                  </span>
                  <span className="text-slate-500">
                    {formatDateTimeId(activeChartPoint.completed_at)}
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-[#1E1F23]/25 bg-[#FAF8F3] p-8 text-center text-sm text-slate-600">
            Belum ada data pengerjaan kuis untuk ditampilkan di grafik.
          </div>
        )}
      </section>

      {/* Rekap Per Murid */}
      {studentSummaries.length > 0 && (
        <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
          <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
            Rekap Per Murid ({studentSummaries.length})
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Klik &ldquo;Lihat Progres&rdquo; untuk menyaring grafik dan riwayat
            khusus murid tersebut.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {studentSummaries.map((student) => {
              const isSelected = selectedStudentKey === student.key;
              return (
                <div
                  key={student.key}
                  className={`flex flex-col justify-between rounded-xl border-[1.5px] p-4 ${
                    isSelected
                      ? "border-[#1E1F23] bg-[#FFE27A]/45"
                      : "border-[#1E1F23]/20 bg-[#FAF8F3]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading truncate text-base font-bold text-[#1E1F23]">
                        {student.name}
                      </h3>
                      <span className="shrink-0 rounded-md border border-[#1E1F23]/20 bg-white px-2 py-0.5 text-[11px] font-bold text-[#1E1F23]">
                        {student.count} kuis
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-slate-700">
                      <span>
                        Rata-rata:{" "}
                        <strong className="text-[#1E1F23]">
                          {student.avgPct}%
                        </strong>
                      </span>
                      <span>
                        Tertinggi:{" "}
                        <strong className="text-emerald-700">
                          {student.bestPct}%
                        </strong>
                      </span>
                    </div>

                    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="h-3 w-3" />
                      Terakhir: {formatDateTimeId(student.lastAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStudentKey(isSelected ? "all" : student.key)
                    }
                    className={`mt-3 w-full cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isSelected
                        ? "border-[#1E1F23] bg-[#1E1F23] text-white"
                        : "border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-[#FFE27A]"
                    }`}
                  >
                    {isSelected ? "Tampilkan Semua Murid" : "Lihat Progres"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tabel Semua Riwayat Pengerjaan */}
      <section className="overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-white">
        <div className="border-b border-[#1E1F23]/12 bg-[#FAF8F3] px-5 py-4">
          <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
            Semua Riwayat Pengerjaan ({filteredAttempts.length})
          </h2>
          <p className="text-xs text-slate-600">
            Menampilkan seluruh data pengerjaan murid dari yang paling baru.
          </p>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <div className="h-14 animate-pulse rounded-xl bg-[#FAF8F3]" />
            <div className="h-14 animate-pulse rounded-xl bg-[#FAF8F3]" />
            <div className="h-14 animate-pulse rounded-xl bg-[#FAF8F3]" />
          </div>
        ) : filteredAttempts.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#1E1F23]/15 bg-white text-xs font-bold text-slate-600">
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Nama Murid</th>
                  <th className="px-4 py-3">Mapel &amp; Kuis</th>
                  <th className="px-4 py-3">Skor</th>
                  <th className="px-4 py-3">Nilai</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E1F23]/10">
                {filteredAttempts.map((item) => {
                  const subjectMeta = item.subject
                    ? getSubjectBySlug(item.subject.slug)
                    : undefined;
                  const pctRounded = Math.round(item.percentage);

                  return (
                    <tr key={item.id} className="hover:bg-[#FAF8F3]/70">
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-600">
                        {formatDateTimeId(item.completed_at)}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#1E1F23]">
                        {item.student_name}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-1">
                          {item.subject && (
                            <span
                              className={`inline-block w-fit rounded-md border border-[#1E1F23] px-2 py-0.5 text-[10px] font-bold text-[#1E1F23] ${
                                subjectMeta?.cardBg ?? "bg-[#FFE27A]"
                              }`}
                            >
                              {item.subject.name}
                            </span>
                          )}
                          <span className="text-xs font-semibold text-[#1E1F23] sm:text-sm">
                            {item.quiz?.title ?? "Kuis dihapus"}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold whitespace-nowrap text-slate-700">
                        {item.score} / {item.max_score}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-bold ${getPercentageBadgeClass(
                            pctRounded
                          )}`}
                        >
                          {pctRounded}%
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(item)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#1E1F23]/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1E1F23] hover:bg-[#C7EEFF]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Hapus hasil ${item.student_name}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Hapus</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center text-sm text-slate-600">
            Belum ada data pengerjaan kuis yang cocok dengan filter saat ini.
          </div>
        )}
      </section>

      {/* Modal Detail Jawaban Murid */}
      {detailTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-attempt-title"
          onClick={() => setDetailTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-white"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#1E1F23]/12 bg-[#FAF8F3] px-5 py-4">
              <div>
                <p className="text-xs font-bold text-[#EA582C]">
                  {detailTarget.student_name} •{" "}
                  {formatDateTimeId(detailTarget.completed_at)}
                </p>
                <h2
                  id="detail-attempt-title"
                  className="font-heading mt-0.5 text-lg font-bold text-[#1E1F23]"
                >
                  {detailTarget.quiz?.title ?? "Detail Jawaban Kuis"}
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-slate-600">
                  Skor: {detailTarget.score} / {detailTarget.max_score} (
                  {Math.round(detailTarget.percentage)}%)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                aria-label="Tutup detail jawaban"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#1E1F23]/20 bg-white text-[#1E1F23] hover:bg-slate-100"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {(questionsByQuizId[detailTarget.quiz_id] ?? []).length > 0 ? (
                (questionsByQuizId[detailTarget.quiz_id] ?? []).map(
                  (q, idx) => {
                    const chosen = detailTarget.answers[q.id];
                    const isCorrect = chosen === q.correct_option_index;
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#1E1F23]">
                            Soal {idx + 1}
                          </span>
                          {isCorrect ? (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Benar (+{q.points})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
                              <XCircle className="h-3.5 w-3.5" />
                              Salah (0)
                            </span>
                          )}
                        </div>

                        <div className="mt-2">
                          <MarkdownMath content={q.question_text} />
                        </div>

                        <div className="mt-3 space-y-1.5">
                          {q.options.map((optText, optIdx) => {
                            const isKey = optIdx === q.correct_option_index;
                            const isPicked = optIdx === chosen;
                            const letter =
                              OPTION_LETTERS[optIdx] ?? String(optIdx + 1);

                            let cls =
                              "border-[#1E1F23]/15 bg-white text-slate-700";
                            if (isKey) {
                              cls =
                                "border-emerald-700 bg-emerald-50 font-semibold text-emerald-950";
                            } else if (isPicked && !isKey) {
                              cls =
                                "border-rose-700 bg-rose-50 font-semibold text-rose-900";
                            }

                            return (
                              <div
                                key={optIdx}
                                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs sm:text-sm ${cls}`}
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="font-bold">{letter}.</span>
                                  <span className="min-w-0 flex-1">
                                    <MarkdownMath content={optText} inline />
                                  </span>
                                </div>
                                {isKey && (
                                  <span className="shrink-0 text-[11px] font-bold text-emerald-700">
                                    Kunci
                                  </span>
                                )}
                                {isPicked && !isKey && (
                                  <span className="shrink-0 text-[11px] font-bold text-rose-700">
                                    Dipilih Murid
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }
                )
              ) : (
                <p className="text-sm text-slate-600">
                  Butir soal untuk kuis ini tidak ditemukan (kemungkinan kuis
                  atau soalnya telah diubah/dihapus).
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-attempt-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6">
            <h2
              id="delete-attempt-title"
              className="font-heading text-lg font-bold text-[#1E1F23]"
            >
              Hapus Riwayat Nilai Ini?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Anda yakin ingin menghapus hasil kuis milik{" "}
              <strong className="text-[#1E1F23]">
                {deleteTarget.student_name}
              </strong>{" "}
              pada kuis{" "}
              <strong className="text-[#1E1F23]">
                &ldquo;{deleteTarget.quiz?.title ?? "Kuis"}&rdquo;
              </strong>
              ?
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-4 py-2 text-xs font-semibold text-[#1E1F23] hover:bg-slate-100 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Menghapus...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Ya, Hapus</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
