"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AdminMaterialForm } from "@/components/AdminMaterialForm";
import { SupabaseStatusCard } from "@/components/SupabaseStatusCard";
import { TeacherLogoutButton } from "@/components/TeacherLogoutButton";
import { getSubjectBySlug } from "@/lib/subjects";
import { getSupabaseBrowserClient, getSupabaseEnv } from "@/lib/supabase/client";
import { deleteNoteImage } from "@/lib/supabase/storage";
import type {
  DbSubject,
  DbTopic,
  MaterialWithRelations,
  NoteImage,
} from "@/types/database";

function normalizeImages(raw: unknown): NoteImage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as Record<string, unknown>).url === "string"
    )
    .map((item) => ({
      path: typeof item.path === "string" ? item.path : "",
      url: String(item.url),
      caption: typeof item.caption === "string" ? item.caption : undefined,
    }));
}

interface AdminDataPayload {
  subjects: DbSubject[];
  topics: DbTopic[];
  materials: MaterialWithRelations[];
  teacherEmail: string | null;
  error: string | null;
}

async function fetchAdminData(): Promise<AdminDataPayload> {
  const { isConfigured } = getSupabaseEnv();
  if (!isConfigured) {
    return {
      subjects: [],
      topics: [],
      materials: [],
      teacherEmail: null,
      error: "Konfigurasi Supabase (.env.local) belum siap.",
    };
  }

  const supabase = getSupabaseBrowserClient();
  const [userRes, subjectsRes, topicsRes, materialsRes] = await Promise.all([
    supabase.auth.getUser(),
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
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  const firstError =
    subjectsRes.error || topicsRes.error || materialsRes.error;
  if (firstError) {
    return {
      subjects: [],
      topics: [],
      materials: [],
      teacherEmail: userRes.data.user?.email ?? null,
      error: firstError.message,
    };
  }

  const subjects = (subjectsRes.data ?? []) as DbSubject[];
  const topics = (topicsRes.data ?? []) as DbTopic[];
  const subjectsMap = new Map(subjects.map((s) => [s.id, s]));
  const topicsMap = new Map(topics.map((t) => [t.id, t]));

  const materials: MaterialWithRelations[] = (
    (materialsRes.data ?? []) as Record<string, unknown>[]
  ).map((row) => {
    const subjectId = String(row.subject_id ?? "");
    const topicId = row.topic_id ? String(row.topic_id) : null;
    const subject = subjectsMap.get(subjectId) ?? null;
    const topic = topicId ? topicsMap.get(topicId) ?? null : null;

    return {
      id: String(row.id),
      subject_id: subjectId,
      topic_id: topicId,
      title: String(row.title ?? ""),
      summary: String(row.summary ?? ""),
      youtube_url: row.youtube_url ? String(row.youtube_url) : null,
      youtube_id: row.youtube_id ? String(row.youtube_id) : null,
      note_images: normalizeImages(row.note_images),
      duration_label: row.duration_label ? String(row.duration_label) : null,
      is_published: Boolean(row.is_published ?? true),
      sort_order: Number(row.sort_order ?? 0),
      created_by: row.created_by ? String(row.created_by) : null,
      created_at: String(row.created_at ?? ""),
      updated_at: String(row.updated_at ?? ""),
      subject: subject
        ? { id: subject.id, slug: subject.slug, name: subject.name }
        : null,
      topic: topic ? { id: topic.id, slug: topic.slug, name: topic.name } : null,
    };
  });

  return {
    subjects,
    topics,
    materials,
    teacherEmail: userRes.data.user?.email ?? null,
    error: null,
  };
}

export function AdminDashboard() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [teacherEmail, setTeacherEmail] = useState<string | null>(null);
  const [subjects, setSubjects] = useState<DbSubject[]>([]);
  const [topics, setTopics] = useState<DbTopic[]>([]);
  const [materials, setMaterials] = useState<MaterialWithRelations[]>([]);

  const [view, setView] = useState<"list" | "create" | "edit">("list");
  const [editingMaterial, setEditingMaterial] =
    useState<MaterialWithRelations | null>(null);
  const [showStatusCard, setShowStatusCard] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "published" | "draft"
  >("all");

  // Feedback & Delete Modal
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<MaterialWithRelations | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchAdminData().then((data) => {
      if (!active) return;
      setSubjects(data.subjects);
      setTopics(data.topics);
      setMaterials(data.materials);
      setTeacherEmail(data.teacherEmail);
      setLoadError(data.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const reloadData = useCallback(async () => {
    setLoading(true);
    const data = await fetchAdminData();
    setSubjects(data.subjects);
    setTopics(data.topics);
    setMaterials(data.materials);
    setTeacherEmail(data.teacherEmail);
    setLoadError(data.error);
    setLoading(false);
  }, []);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((item) => {
      if (
        selectedSubjectId !== "all" &&
        item.subject_id !== selectedSubjectId
      ) {
        return false;
      }
      if (statusFilter === "published" && !item.is_published) return false;
      if (statusFilter === "draft" && item.is_published) return false;
      if (!q) return true;

      return (
        item.title.toLowerCase().includes(q) ||
        (item.topic?.name.toLowerCase().includes(q) ?? false) ||
        (item.subject?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [materials, searchQuery, selectedSubjectId, statusFilter]);

  async function handleFormSaved(message: string) {
    setView("list");
    setEditingMaterial(null);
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
        .from("materials")
        .delete()
        .eq("id", deleteTarget.id);

      if (error) throw new Error(error.message);

      const paths = deleteTarget.note_images
        .map((img) => img.path)
        .filter(Boolean);
      if (paths.length > 0) {
        await Promise.allSettled(paths.map((p) => deleteNoteImage(p)));
      }

      const deletedTitle = deleteTarget.title;
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        message: `Materi "${deletedTitle}" berhasil dihapus.`,
      });
      await reloadData();
      router.refresh();
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Gagal menghapus materi.",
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
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#FFE27A] px-3 py-1 text-xs font-semibold text-[#1E1F23]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ruang Guru • V1</span>
          </span>
          <h1 className="font-heading mt-2.5 text-2xl font-bold text-[#1E1F23] sm:text-3xl">
            {view === "list"
              ? "Kelola Materi Belajar"
              : view === "create"
                ? "Tambah Materi Baru"
                : `Edit: ${editingMaterial?.title ?? "Materi"}`}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {view === "list"
              ? "Tambah, perbarui, atau hapus materi video, catatan tulis tangan, dan ringkasan rumus."
              : "Lengkapi detail materi, link video YouTube, foto coretan, dan ringkasan rumus."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {teacherEmail && (
            <span className="hidden rounded-xl border border-[#1E1F23]/20 bg-white px-3 py-2 text-xs font-medium text-slate-700 lg:inline-flex">
              {teacherEmail}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowStatusCard((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#C7EEFF] sm:text-sm"
          >
            <Database className="h-4 w-4" />
            <span>{showStatusCard ? "Tutup Status DB" : "Status Supabase"}</span>
          </button>

          {view === "list" ? (
            <button
              type="button"
              disabled={subjects.length === 0}
              onClick={() => {
                setFeedback(null);
                setEditingMaterial(null);
                setView("create");
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EA582C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#D8491E] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Materi</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setView("list");
                setEditingMaterial(null);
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

      {/* Collapsible Supabase Status */}
      {showStatusCard && <SupabaseStatusCard />}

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

      {/* Load Error */}
      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border-[1.5px] border-rose-700 bg-rose-50 p-5 text-sm text-rose-800"
        >
          Gagal memuat data dari Supabase: {loadError}
        </div>
      )}

      {/* Main View */}
      {view === "list" ? (
        <>
          {/* Stat Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4">
              <p className="text-xs font-medium text-slate-600">Total Materi</p>
              <p className="font-heading mt-1 text-2xl font-bold text-[#1E1F23]">
                {materials.length}
              </p>
            </div>
            {subjects.map((subject) => {
              const meta = getSubjectBySlug(subject.slug);
              const count = materials.filter(
                (m) => m.subject_id === subject.id
              ).length;
              return (
                <div
                  key={subject.id}
                  className={`rounded-2xl border-[1.5px] border-[#1E1F23] p-4 ${
                    meta?.cardBg ?? "bg-white"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#1E1F23]/80">
                    {subject.name}
                  </p>
                  <p className="font-heading mt-1 text-2xl font-bold text-[#1E1F23]">
                    {count}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col gap-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul materi atau topik di admin..."
                  aria-label="Cari materi di admin"
                  className="w-full rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] py-2.5 pr-3 pl-10 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { value: "all" as const, label: "Semua Status" },
                  { value: "published" as const, label: "Publik" },
                  { value: "draft" as const, label: "Draf" },
                ].map((opt) => {
                  const active = statusFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatusFilter(opt.value)}
                      className={`cursor-pointer rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#EA582C] text-white"
                          : "border border-[#1E1F23]/20 bg-[#FAF8F3] text-[#1E1F23] hover:bg-[#FFE27A]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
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
                Semua Mapel
              </button>
              {subjects.map((subject) => {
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
                    {subject.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Materials List */}
          {loading ? (
            <div className="space-y-3">
              <div className="h-24 animate-pulse rounded-2xl bg-white" />
              <div className="h-24 animate-pulse rounded-2xl bg-white" />
              <div className="h-24 animate-pulse rounded-2xl bg-white" />
            </div>
          ) : filteredMaterials.length > 0 ? (
            <div className="space-y-3">
              {filteredMaterials.map((item) => {
                const subjectMeta = item.subject
                  ? getSubjectBySlug(item.subject.slug)
                  : undefined;

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.subject && (
                          <span
                            className={`rounded-lg border border-[#1E1F23] px-2.5 py-0.5 text-[11px] font-bold text-[#1E1F23] ${
                              subjectMeta?.cardBg ?? "bg-[#FFE27A]"
                            }`}
                          >
                            {item.subject.name}
                          </span>
                        )}
                        {item.topic && (
                          <span className="rounded-lg border border-[#1E1F23]/20 bg-[#FAF8F3] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E1F23]">
                            {item.topic.name}
                          </span>
                        )}
                        <span
                          className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                            item.is_published
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {item.is_published ? "Publik" : "Draf"}
                        </span>
                      </div>

                      <h2 className="font-heading text-base font-bold text-[#1E1F23] sm:text-lg">
                        {item.title}
                      </h2>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        {item.youtube_id && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#1E1F23]">
                            <PlayCircle className="h-3.5 w-3.5 text-[#EA582C]" />
                            Video
                          </span>
                        )}
                        {item.note_images.length > 0 && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#1E1F23]">
                            <ImageIcon className="h-3.5 w-3.5 text-violet-700" />
                            {item.note_images.length} Foto
                          </span>
                        )}
                        {item.summary.trim() && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#1E1F23]">
                            <FileText className="h-3.5 w-3.5 text-sky-700" />
                            Ringkasan
                          </span>
                        )}
                        {item.duration_label && (
                          <span>• {item.duration_label}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Link
                        href={`/materi/${item.id}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#C7EEFF]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Lihat</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setEditingMaterial(item);
                          setView("edit");
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] px-3 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#ffd647]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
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
                Belum ada materi yang sesuai
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Tambahkan materi baru atau ubah filter pencarian di atas.
              </p>
              <button
                type="button"
                disabled={subjects.length === 0}
                onClick={() => {
                  setEditingMaterial(null);
                  setView("create");
                }}
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EA582C] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#D8491E]"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Materi Baru</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <AdminMaterialForm
          key={editingMaterial?.id ?? "new"}
          subjects={subjects}
          topics={topics}
          initialMaterial={view === "edit" ? editingMaterial : null}
          onSaved={handleFormSaved}
          onCancel={() => {
            setView("list");
            setEditingMaterial(null);
          }}
          onTopicCreated={(created) =>
            setTopics((prev) => [...prev, created])
          }
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6">
            <h2
              id="delete-modal-title"
              className="font-heading text-lg font-bold text-[#1E1F23]"
            >
              Hapus Materi Ini?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Anda yakin ingin menghapus{" "}
              <strong className="text-[#1E1F23]">
                &ldquo;{deleteTarget.title}&rdquo;
              </strong>
              ?
              {deleteTarget.note_images.length > 0 && (
                <span>
                  {" "}
                  Sebanyak{" "}
                  <strong>{deleteTarget.note_images.length} foto catatan</strong>{" "}
                  yang terhubung juga akan dihapus permanen dari Storage.
                </span>
              )}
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
