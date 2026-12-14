"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { AdminQuizForm } from "@/components/AdminQuizForm";
import { TeacherLogoutButton } from "@/components/TeacherLogoutButton";
import { getSubjectBySlug } from "@/lib/subjects";
import { getSupabaseBrowserClient, getSupabaseEnv } from "@/lib/supabase/client";
import type {
  DbMaterial,
  DbQuizQuestion,
  DbSubject,
  DbTopic,
  QuizWithRelations,
} from "@/types/database";

interface AdminQuizWithStats extends QuizWithRelations {
  attempt_count: number;
}

interface AdminQuizPayload {
  subjects: DbSubject[];
  topics: DbTopic[];
  materials: Pick<DbMaterial, "id" | "subject_id" | "title">[];
  quizzes: AdminQuizWithStats[];
  error: string | null;
}

async function fetchAdminQuizData(): Promise<AdminQuizPayload> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return {
      subjects: [],
      topics: [],
      materials: [],
      quizzes: [],
      error: "Konfigurasi Supabase (.env.local) belum siap.",
    };
  }

  const supabase = getSupabaseBrowserClient();
  const [subjectsRes, topicsRes, materialsRes, quizzesRes, questionsRes, attemptsRes] =
    await Promise.all([
      supabase
        .from("subjects")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("topics")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase
        .from("materials")
        .select("id, subject_id, title")
        .order("title", { ascending: true }),
      supabase
        .from("quizzes")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("quiz_questions").select("quiz_id"),
      supabase.from("quiz_attempts").select("quiz_id"),
    ]);

  const firstError =
    subjectsRes.error ||
    topicsRes.error ||
    materialsRes.error ||
    quizzesRes.error ||
    questionsRes.error ||
    attemptsRes.error;

  if (firstError) {
    return {
      subjects: [],
      topics: [],
      materials: [],
      quizzes: [],
      error: firstError.message,
    };
  }

  const subjects = (subjectsRes.data ?? []) as DbSubject[];
  const topics = (topicsRes.data ?? []) as DbTopic[];
  const materials = (materialsRes.data ?? []) as Pick<
    DbMaterial,
    "id" | "subject_id" | "title"
  >[];

  const subjectsMap = new Map(subjects.map((s) => [s.id, s]));
  const topicsMap = new Map(topics.map((t) => [t.id, t]));
  const materialsMap = new Map(materials.map((m) => [m.id, m]));

  const questionCounts = new Map<string, number>();
  for (const row of (questionsRes.data ?? []) as { quiz_id: string }[]) {
    questionCounts.set(row.quiz_id, (questionCounts.get(row.quiz_id) ?? 0) + 1);
  }

  const attemptCounts = new Map<string, number>();
  for (const row of (attemptsRes.data ?? []) as { quiz_id: string }[]) {
    attemptCounts.set(row.quiz_id, (attemptCounts.get(row.quiz_id) ?? 0) + 1);
  }

  const quizzes: AdminQuizWithStats[] = (
    (quizzesRes.data ?? []) as Record<string, unknown>[]
  ).map((row) => {
    const id = String(row.id);
    const subjectId = String(row.subject_id ?? "");
    const topicId = row.topic_id ? String(row.topic_id) : null;
    const materialId = row.material_id ? String(row.material_id) : null;
    const subject = subjectsMap.get(subjectId) ?? null;
    const topic = topicId ? topicsMap.get(topicId) ?? null : null;
    const material = materialId ? materialsMap.get(materialId) ?? null : null;

    return {
      id,
      subject_id: subjectId,
      topic_id: topicId,
      material_id: materialId,
      title: String(row.title ?? ""),
      description: String(row.description ?? ""),
      is_published: Boolean(row.is_published ?? false),
      created_by: row.created_by ? String(row.created_by) : null,
      created_at: String(row.created_at ?? ""),
      updated_at: String(row.updated_at ?? ""),
      subject: subject
        ? { id: subject.id, slug: subject.slug, name: subject.name }
        : null,
      topic: topic ? { id: topic.id, slug: topic.slug, name: topic.name } : null,
      material: material
        ? { id: material.id, title: material.title }
        : null,
      question_count: questionCounts.get(id) ?? 0,
      attempt_count: attemptCounts.get(id) ?? 0,
    };
  });

  return { subjects, topics, materials, quizzes, error: null };
}

export function AdminQuizDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<DbSubject[]>([]);
  const [topics, setTopics] = useState<DbTopic[]>([]);
  const [materials, setMaterials] = useState<
    Pick<DbMaterial, "id" | "subject_id" | "title">[]
  >([]);
  const [quizzes, setQuizzes] = useState<AdminQuizWithStats[]>([]);

  const [view, setView] = useState<"list" | "create" | "edit">("list");
  const [editingQuiz, setEditingQuiz] = useState<AdminQuizWithStats | null>(
    null
  );
  const [editingQuestions, setEditingQuestions] = useState<DbQuizQuestion[]>(
    []
  );
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminQuizWithStats | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchAdminQuizData().then((data) => {
      if (!active) return;
      setSubjects(data.subjects);
      setTopics(data.topics);
      setMaterials(data.materials);
      setQuizzes(data.quizzes);
      setLoadError(data.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const reloadData = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminQuizData();
    setSubjects(data.subjects);
    setTopics(data.topics);
    setMaterials(data.materials);
    setQuizzes(data.quizzes);
    setLoadError(data.error);
    setLoading(false);
  }, []);

  const filteredQuizzes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      if (
        selectedSubjectId !== "all" &&
        quiz.subject_id !== selectedSubjectId
      ) {
        return false;
      }
      if (!q) return true;
      return (
        quiz.title.toLowerCase().includes(q) ||
        quiz.description.toLowerCase().includes(q) ||
        (quiz.topic?.name.toLowerCase().includes(q) ?? false) ||
        (quiz.subject?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [quizzes, searchQuery, selectedSubjectId]);

  async function handleStartEdit(quiz: AdminQuizWithStats) {
    setFeedback(null);
    setLoadingEditId(quiz.id);

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("quiz_questions")
        .select("*")
        .eq("quiz_id", quiz.id)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) throw new Error(error.message);

      const normalized: DbQuizQuestion[] = (
        (data ?? []) as Record<string, unknown>[]
      ).map((row) => ({
        id: String(row.id),
        quiz_id: String(row.quiz_id),
        question_text: String(row.question_text ?? ""),
        options: Array.isArray(row.options)
          ? row.options.map((o) => String(o ?? ""))
          : [],
        correct_option_index: Number(row.correct_option_index ?? 0),
        explanation: String(row.explanation ?? ""),
        points: Number(row.points ?? 10),
        sort_order: Number(row.sort_order ?? 0),
        created_at: String(row.created_at ?? ""),
      }));

      setEditingQuiz(quiz);
      setEditingQuestions(normalized);
      setView("edit");
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar soal kuis.",
      });
    } finally {
      setLoadingEditId(null);
    }
  }

  async function handleFormSaved(message: string) {
    setView("list");
    setEditingQuiz(null);
    setEditingQuestions([]);
    setFeedback({ type: "success", message });
    await reloadData();
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase
        .from("quizzes")
        .delete()
        .eq("id", deleteTarget.id);

      if (error) throw new Error(error.message);

      const deletedTitle = deleteTarget.title;
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        message: `Kuis "${deletedTitle}" berhasil dihapus.`,
      });
      await reloadData();
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal menghapus kuis.",
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#DFC8FF] px-3 py-1 text-xs font-semibold text-[#1E1F23]">
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span>Latihan Soal &amp; Kuis</span>
          </span>
          <h1 className="font-heading mt-2.5 text-2xl font-bold text-[#1E1F23] sm:text-3xl">
            {view === "list"
              ? "Kelola Paket Kuis"
              : view === "create"
                ? "Buat Kuis Baru"
                : `Edit Kuis: ${editingQuiz?.title ?? ""}`}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {view === "list"
              ? "Buat soal pilihan ganda ber-rumus dengan penilaian otomatis untuk murid."
              : "Atur info kuis, butir soal, kunci jawaban, bobot poin, dan pembahasan."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {view === "list" ? (
            <button
              type="button"
              disabled={subjects.length === 0}
              onClick={() => {
                setFeedback(null);
                setEditingQuiz(null);
                setEditingQuestions([]);
                setView("create");
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EA582C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D8491E] disabled:opacity-50 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Buat Kuis Baru</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setView("list");
                setEditingQuiz(null);
                setEditingQuestions([]);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-4 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-slate-100 sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Daftar</span>
            </button>
          )}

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
          Gagal memuat data kuis: {loadError}
        </div>
      )}

      {view === "list" ? (
        <>
          {/* Filter Bar */}
          <div className="space-y-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul kuis atau topik..."
                aria-label="Cari kuis di admin"
                className="w-full rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] py-2.5 pr-3 pl-10 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedSubjectId("all")}
                className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedSubjectId === "all"
                    ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                    : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
                }`}
              >
                Semua Mapel ({quizzes.length})
              </button>
              {subjects.map((subject) => {
                const count = quizzes.filter(
                  (q) => q.subject_id === subject.id
                ).length;
                const active = selectedSubjectId === subject.id;
                return (
                  <button
                    key={subject.id}
                    type="button"
                    onClick={() => setSelectedSubjectId(subject.id)}
                    className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                        : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-slate-100"
                    }`}
                  >
                    {subject.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quiz List */}
          {loading ? (
            <div className="space-y-3">
              <div className="h-24 animate-pulse rounded-2xl bg-white" />
              <div className="h-24 animate-pulse rounded-2xl bg-white" />
            </div>
          ) : filteredQuizzes.length > 0 ? (
            <div className="space-y-3">
              {filteredQuizzes.map((quiz) => {
                const subjectMeta = quiz.subject
                  ? getSubjectBySlug(quiz.subject.slug)
                  : undefined;

                return (
                  <article
                    key={quiz.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {quiz.subject && (
                          <span
                            className={`rounded-lg border border-[#1E1F23] px-2.5 py-0.5 text-[11px] font-bold text-[#1E1F23] ${
                              subjectMeta?.cardBg ?? "bg-[#FFE27A]"
                            }`}
                          >
                            {quiz.subject.name}
                          </span>
                        )}
                        {quiz.topic && (
                          <span className="rounded-lg border border-[#1E1F23]/20 bg-[#FAF8F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E1F23]">
                            {quiz.topic.name}
                          </span>
                        )}
                        <span
                          className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                            quiz.is_published
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {quiz.is_published ? "Publik" : "Draf"}
                        </span>
                      </div>

                      <h2 className="font-heading text-base font-bold text-[#1E1F23] sm:text-lg">
                        {quiz.title}
                      </h2>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E1F23]">
                          <HelpCircle className="h-3.5 w-3.5 text-[#EA582C]" />
                          {quiz.question_count} soal
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#1E1F23]">
                          <Users className="h-3.5 w-3.5 text-indigo-700" />
                          {quiz.attempt_count} pengerjaan
                        </span>
                        {quiz.material && (
                          <span className="truncate">
                            • Terkait materi: {quiz.material.title}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/hasil?quiz=${quiz.id}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1E1F23]/25 bg-[#DFC8FF]/55 px-3 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#DFC8FF]"
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        <span>Hasil ({quiz.attempt_count})</span>
                      </Link>

                      {quiz.is_published && (
                        <Link
                          href={`/kuis/${quiz.id}`}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#C7EEFF]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Lihat</span>
                        </Link>
                      )}

                      <button
                        type="button"
                        disabled={loadingEditId === quiz.id}
                        onClick={() => void handleStartEdit(quiz)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] px-3 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#ffd647] disabled:opacity-60"
                      >
                        {loadingEditId === quiz.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Pencil className="h-3.5 w-3.5" />
                        )}
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(quiz)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border-[1.5px] border-dashed border-[#1E1F23]/30 bg-white p-10 text-center">
              <h3 className="font-heading text-lg font-bold text-[#1E1F23]">
                Belum ada kuis
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Klik tombol di bawah untuk membuat paket latihan soal baru.
              </p>
              <button
                type="button"
                disabled={subjects.length === 0}
                onClick={() => {
                  setEditingQuiz(null);
                  setEditingQuestions([]);
                  setView("create");
                }}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EA582C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D8491E]"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Kuis Baru</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <AdminQuizForm
          key={editingQuiz?.id ?? "new"}
          subjects={subjects}
          topics={topics}
          materials={materials}
          initialQuiz={view === "edit" ? editingQuiz : null}
          initialQuestions={view === "edit" ? editingQuestions : []}
          onSaved={handleFormSaved}
          onCancel={() => {
            setView("list");
            setEditingQuiz(null);
            setEditingQuestions([]);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-quiz-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6">
            <h2
              id="delete-quiz-title"
              className="font-heading text-lg font-bold text-[#1E1F23]"
            >
              Hapus Kuis Ini?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Anda yakin ingin menghapus{" "}
              <strong className="text-[#1E1F23]">
                &ldquo;{deleteTarget.title}&rdquo;
              </strong>
              ? Seluruh butir soal dan riwayat nilai pada kuis ini juga akan
              terhapus permanen.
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
                    <span>Ya, Hapus Permanen</span>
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
