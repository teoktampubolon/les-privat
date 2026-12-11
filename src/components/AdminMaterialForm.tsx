"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  FileEdit,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { MarkdownMath } from "@/components/MarkdownMath";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { deleteNoteImage, uploadNoteImage } from "@/lib/supabase/storage";
import { extractYoutubeId, getYoutubeEmbedUrl } from "@/lib/youtube";
import type {
  DbSubject,
  DbTopic,
  MaterialWithRelations,
  NoteImage,
} from "@/types/database";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const FORMULA_SNIPPETS = [
  { label: "Subjudul", insert: "\n### Judul Bagian\n" },
  { label: "Rumus Baris", insert: "$v_t = v_0 + a t$" },
  { label: "Rumus Blok", insert: "\n$$\nE = m c^2\n$$\n" },
  { label: "Pecahan", insert: "$\\frac{a}{b}$" },
  { label: "Reaksi Kimia", insert: "\n$$\n\\ce{2H2(g) + O2(g) -> 2H2O(l)}\n$$\n" },
  { label: "Poin Daftar", insert: "\n- Poin penting pertama\n- Poin penting kedua\n" },
];

interface AdminMaterialFormProps {
  subjects: DbSubject[];
  topics: DbTopic[];
  initialMaterial: MaterialWithRelations | null;
  onSaved: (message: string) => Promise<void> | void;
  onCancel: () => void;
  onTopicCreated: (topic: DbTopic) => void;
}

function makeSlug(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || `topik-${Date.now().toString(36).slice(-4)}`;
}

function makeUniqueSlug(name: string, existingSlugs: string[]): string {
  const slug = makeSlug(name);
  if (!existingSlugs.includes(slug)) {
    return slug;
  }
  return `${slug}-${Date.now().toString(36).slice(-4)}`;
}

export function AdminMaterialForm({
  subjects,
  topics,
  initialMaterial,
  onSaved,
  onCancel,
  onTopicCreated,
}: AdminMaterialFormProps) {
  const isEditing = Boolean(initialMaterial);

  const [subjectId, setSubjectId] = useState<string>(
    initialMaterial?.subject_id ?? subjects[0]?.id ?? ""
  );
  const [topicId, setTopicId] = useState<string>(
    initialMaterial?.topic_id ?? ""
  );
  const [title, setTitle] = useState<string>(initialMaterial?.title ?? "");
  const [durationLabel, setDurationLabel] = useState<string>(
    initialMaterial?.duration_label ?? ""
  );
  const [sortOrder, setSortOrder] = useState<number>(
    initialMaterial?.sort_order ?? 0
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    initialMaterial?.is_published ?? true
  );
  const [youtubeUrl, setYoutubeUrl] = useState<string>(
    initialMaterial?.youtube_url ?? ""
  );
  const [summary, setSummary] = useState<string>(
    initialMaterial?.summary ?? ""
  );
  const [noteImages, setNoteImages] = useState<NoteImage[]>(
    initialMaterial?.note_images ?? []
  );

  const [newlyUploadedPaths, setNewlyUploadedPaths] = useState<string[]>([]);
  const [removedExistingPaths, setRemovedExistingPaths] = useState<string[]>(
    []
  );

  // Inline new topic state
  const [showNewTopic, setShowNewTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [creatingTopic, setCreatingTopic] = useState(false);
  const [topicError, setTopicError] = useState<string | null>(null);

  // Editor mode on mobile/tablet
  const [editorView, setEditorView] = useState<"edit" | "preview">("edit");

  // Upload & Save state
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const summaryRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentSubject = subjects.find((s) => s.id === subjectId);
  const filteredTopics = topics.filter((t) => t.subject_id === subjectId);

  const trimmedYoutube = youtubeUrl.trim();
  const parsedYoutubeId = trimmedYoutube
    ? extractYoutubeId(trimmedYoutube)
    : null;
  const youtubeInvalid = Boolean(trimmedYoutube && !parsedYoutubeId);

  function handleSubjectChange(nextSubjectId: string) {
    setSubjectId(nextSubjectId);
    const topicBelongsToNext = topics.some(
      (t) => t.id === topicId && t.subject_id === nextSubjectId
    );
    if (!topicBelongsToNext) {
      setTopicId("");
    }
    setShowNewTopic(false);
    setTopicError(null);
  }

  async function handleCreateTopic() {
    const cleanName = newTopicName.trim();
    if (!cleanName || !subjectId) {
      setTopicError("Nama topik wajib diisi.");
      return;
    }

    setCreatingTopic(true);
    setTopicError(null);

    try {
      const supabase = getSupabaseBrowserClient();
      const slug = makeUniqueSlug(
        cleanName,
        filteredTopics.map((t) => t.slug)
      );

      const { data, error } = await supabase
        .from("topics")
        .insert({
          subject_id: subjectId,
          name: cleanName,
          slug,
          sort_order: filteredTopics.length + 1,
        })
        .select("*")
        .single();

      if (error) {
        throw new Error(error.message);
      }

      const created = data as DbTopic;
      onTopicCreated(created);
      setTopicId(created.id);
      setNewTopicName("");
      setShowNewTopic(false);
    } catch (err) {
      setTopicError(
        err instanceof Error ? err.message : "Gagal membuat topik baru."
      );
    } finally {
      setCreatingTopic(false);
    }
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    setFormError(null);
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setFormError(
          `File "${file.name}" bukan gambar. Gunakan format JPG, PNG, atau WEBP.`
        );
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        setFormError(
          `Ukuran "${file.name}" melebihi 10 MB. Perkecil gambar terlebih dahulu.`
        );
        return;
      }
    }

    setUploadingImages(true);
    try {
      const slug = currentSubject?.slug ?? "umum";
      const uploaded: NoteImage[] = [];
      for (const file of files) {
        const result = await uploadNoteImage(file, slug);
        uploaded.push(result);
      }
      setNoteImages((prev) => [...prev, ...uploaded]);
      setNewlyUploadedPaths((prev) => [
        ...prev,
        ...uploaded.map((img) => img.path).filter(Boolean),
      ]);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal mengunggah foto catatan."
      );
    } finally {
      setUploadingImages(false);
    }
  }

  function handleCaptionChange(index: number, caption: string) {
    setNoteImages((prev) =>
      prev.map((img, i) =>
        i === index ? { ...img, caption: caption || undefined } : img
      )
    );
  }

  function handleMoveImage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= noteImages.length) return;
    setNoteImages((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  }

  async function handleRemoveImage(index: number) {
    const target = noteImages[index];
    if (!target) return;

    setNoteImages((prev) => prev.filter((_, i) => i !== index));

    if (target.path && newlyUploadedPaths.includes(target.path)) {
      setNewlyUploadedPaths((prev) => prev.filter((p) => p !== target.path));
      try {
        await deleteNoteImage(target.path);
      } catch {
        // Ignore transient storage cleanup error for unsaved upload
      }
    } else if (target.path) {
      setRemovedExistingPaths((prev) => [...prev, target.path]);
    }
  }

  function handleInsertSnippet(snippet: string) {
    const el = summaryRef.current;
    if (!el) {
      setSummary((prev) => prev + snippet);
      return;
    }

    const start = el.selectionStart ?? summary.length;
    const end = el.selectionEnd ?? summary.length;
    const next =
      summary.slice(0, start) + snippet + summary.slice(end);
    setSummary(next);

    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + snippet.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  }

  async function handleCancelClick() {
    if (newlyUploadedPaths.length > 0) {
      setCanceling(true);
      await Promise.allSettled(
        newlyUploadedPaths.map((path) => deleteNoteImage(path))
      );
      setCanceling(false);
    }
    onCancel();
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!subjectId) {
      setFormError("Pilih mata pelajaran terlebih dahulu.");
      return;
    }
    if (!title.trim()) {
      setFormError("Judul materi wajib diisi.");
      return;
    }
    if (youtubeInvalid) {
      setFormError(
        "Link YouTube tidak dikenali. Tempel URL YouTube yang valid (misal: https://youtu.be/... atau https://www.youtube.com/watch?v=...) atau kosongkan kolom ini."
      );
      return;
    }

    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const cleanedImages = noteImages.map((img) => ({
        path: img.path,
        url: img.url,
        ...(img.caption?.trim() ? { caption: img.caption.trim() } : {}),
      }));

      const payload = {
        subject_id: subjectId,
        topic_id: topicId || null,
        title: title.trim(),
        summary,
        youtube_url: trimmedYoutube || null,
        youtube_id: parsedYoutubeId,
        note_images: cleanedImages,
        duration_label: durationLabel.trim() || null,
        sort_order: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0,
        is_published: isPublished,
      };

      if (isEditing && initialMaterial) {
        const { error } = await supabase
          .from("materials")
          .update(payload)
          .eq("id", initialMaterial.id);

        if (error) throw new Error(error.message);

        if (removedExistingPaths.length > 0) {
          await Promise.allSettled(
            removedExistingPaths.map((path) => deleteNoteImage(path))
          );
        }

        await onSaved(`Materi "${payload.title}" berhasil diperbarui.`);
      } else {
        const { error } = await supabase.from("materials").insert(payload);
        if (error) throw new Error(error.message);
        await onSaved(`Materi "${payload.title}" berhasil ditambahkan.`);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan materi."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border-[1.5px] border-rose-700 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Bagian 1: Identitas Materi */}
      <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
          1. Informasi Materi
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="material-subject"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Mata Pelajaran <span className="text-[#EA582C]">*</span>
            </label>
            <select
              id="material-subject"
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full cursor-pointer rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-medium text-[#1E1F23] focus:outline-none"
              required
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="material-topic"
                className="block text-xs font-bold text-[#1E1F23]"
              >
                Topik
              </label>
              <button
                type="button"
                onClick={() => {
                  setShowNewTopic((prev) => !prev);
                  setTopicError(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#EA582C] hover:text-[#D8491E]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{showNewTopic ? "Tutup" : "Topik Baru"}</span>
              </button>
            </div>

            <select
              id="material-topic"
              value={topicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="w-full cursor-pointer rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-medium text-[#1E1F23] focus:outline-none"
            >
              <option value="">Tanpa Topik Khusus</option>
              {filteredTopics.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  {topic.name}
                </option>
              ))}
            </select>

            {showNewTopic && (
              <div className="mt-2.5 rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] p-3">
                <label
                  htmlFor="new-topic-input"
                  className="mb-1.5 block text-[11px] font-semibold text-[#1E1F23]"
                >
                  Tambah Topik untuk {currentSubject?.name}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="new-topic-input"
                    type="text"
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                    placeholder="Contoh: Optika Geometri"
                    className="flex-1 rounded-lg border border-[#1E1F23]/30 bg-white px-3 py-1.5 text-sm text-[#1E1F23] focus:border-[#1E1F23] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={creatingTopic}
                    onClick={() => void handleCreateTopic()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#1E1F23] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {creatingTopic ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Check className="h-3.5 w-3.5" />
                    )}
                    <span>Simpan</span>
                  </button>
                </div>
                {topicError && (
                  <p className="mt-1.5 text-xs text-rose-700">{topicError}</p>
                )}
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="material-title"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Judul Materi <span className="text-[#EA582C]">*</span>
            </label>
            <input
              id="material-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Pembahasan Soal Hukum Newton & Gaya Gesek"
              className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label
              htmlFor="material-duration"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Label Durasi (opsional)
            </label>
            <input
              id="material-duration"
              type="text"
              value={durationLabel}
              onChange={(e) => setDurationLabel(e.target.value)}
              placeholder="Contoh: 25 mnt"
              className="w-full rounded-xl border border-[#1E1F23]/30 bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="material-order"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Urutan Tampil
            </label>
            <input
              id="material-order"
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="w-full rounded-xl border border-[#1E1F23]/30 bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] focus:border-[#1E1F23] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] px-4 py-2.5 text-sm font-medium text-[#1E1F23]">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-[#EA582C]"
              />
              <span>
                Publikasikan materi (tampil di halaman mata pelajaran untuk
                murid)
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* Bagian 2: Video YouTube */}
      <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E1F23] bg-[#FFE27A] text-[#1E1F23]">
            <Video className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
              2. Video Rekaman Kelas (YouTube)
            </h2>
            <p className="text-xs text-slate-600">
              Tempel link YouTube (reguler, youtu.be, atau Shorts). Kosongkan
              jika tidak ada video.
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="material-youtube" className="sr-only">
              Link YouTube
            </label>
            <input
              id="material-youtube"
              type="text"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... atau https://youtu.be/..."
              className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
            />
          </div>

          {youtubeInvalid && (
            <p className="text-xs font-medium text-rose-700">
              Format link YouTube belum dikenali. Pastikan link mengarah ke
              video YouTube yang valid.
            </p>
          )}

          {parsedYoutubeId && (
            <div className="max-w-xl overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-black">
              <div className="aspect-video w-full">
                <iframe
                  src={getYoutubeEmbedUrl(parsedYoutubeId)}
                  title="Pratinjau Video YouTube"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bagian 3: Upload Foto Coretan / Catatan Tulis Tangan */}
      <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E1F23] bg-[#DFC8FF] text-[#1E1F23]">
              <ImagePlus className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
                3. Foto Coretan &amp; Catatan Tulis Tangan
              </h2>
              <p className="text-xs text-slate-600">
                Unggah satu atau beberapa foto catatan (maks. 10 MB per foto).
              </p>
            </div>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => void handleFileSelect(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingImages}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] px-4 py-2 text-xs font-bold text-[#1E1F23] transition-colors hover:bg-[#ffd647] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
            >
              {uploadingImages ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Mengunggah...</span>
                </>
              ) : (
                <>
                  <ImagePlus className="h-4 w-4" />
                  <span>Pilih &amp; Upload Foto</span>
                </>
              )}
            </button>
          </div>
        </div>

        {noteImages.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {noteImages.map((img, idx) => (
              <div
                key={`${img.url}-${idx}`}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.caption || `Foto catatan ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="space-y-2.5 p-3">
                  <div>
                    <label
                      htmlFor={`caption-${idx}`}
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Keterangan Foto #{idx + 1}
                    </label>
                    <input
                      id={`caption-${idx}`}
                      type="text"
                      value={img.caption ?? ""}
                      onChange={(e) => handleCaptionChange(idx, e.target.value)}
                      placeholder="Misal: Penurunan rumus halaman 1"
                      className="w-full rounded-lg border border-[#1E1F23]/25 bg-white px-2.5 py-1.5 text-xs text-[#1E1F23] focus:border-[#1E1F23] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveImage(idx, -1)}
                        aria-label="Geser foto ke kiri"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#1E1F23]/25 bg-white text-[#1E1F23] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === noteImages.length - 1}
                        onClick={() => handleMoveImage(idx, 1)}
                        aria-label="Geser foto ke kanan"
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#1E1F23]/25 bg-white text-[#1E1F23] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRemoveImage(idx)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-[#1E1F23]/25 bg-[#FAF8F3] p-6 text-center text-xs text-slate-600 sm:text-sm">
            Belum ada foto catatan diunggah. Klik tombol{" "}
            <strong className="text-[#1E1F23]">Pilih &amp; Upload Foto</strong>{" "}
            untuk menambahkan gambar coretan papan tulis atau buku catatan.
          </div>
        )}
      </section>

      {/* Bagian 4: Ringkasan Teks & Rumus dengan Live Preview */}
      <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
              4. Ringkasan Teks &amp; Rumus (Markdown + LaTeX)
            </h2>
            <p className="text-xs text-slate-600">
              Gunakan <code className="font-mono">$...$</code> untuk rumus
              sebaris, <code className="font-mono">$$...$$</code> untuk rumus
              blok, dan <code className="font-mono">\ce&#123;...&#125;</code>{" "}
              untuk reaksi kimia.
            </p>
          </div>

          {/* Toggle Editor/Preview pada layar kecil */}
          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={() => setEditorView("edit")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                editorView === "edit"
                  ? "bg-[#1E1F23] text-white"
                  : "border border-[#1E1F23] bg-white text-[#1E1F23]"
              }`}
            >
              <FileEdit className="h-3.5 w-3.5" />
              <span>Tulis</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorView("preview")}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                editorView === "preview"
                  ? "bg-[#1E1F23] text-white"
                  : "border border-[#1E1F23] bg-white text-[#1E1F23]"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Pratinjau</span>
            </button>
          </div>
        </div>

        {/* Toolbar Sisipkan Cepat */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-semibold text-slate-500">
            Sisipkan cepat:
          </span>
          {FORMULA_SNIPPETS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleInsertSnippet(item.insert)}
              className="cursor-pointer rounded-lg border border-[#1E1F23]/25 bg-[#FAF8F3] px-2.5 py-1 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#C7EEFF]"
            >
              + {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Textarea Editor */}
          <div className={editorView === "preview" ? "hidden lg:block" : ""}>
            <label htmlFor="material-summary" className="sr-only">
              Isi Ringkasan Materi
            </label>
            <textarea
              ref={summaryRef}
              id="material-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={14}
              placeholder={
                "### Konsep Inti\n\nTulis ringkasan materi di sini...\n\n$$v_t = v_0 + a t$$"
              }
              className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] p-4 font-mono text-xs leading-relaxed text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          {/* Live KaTeX Preview */}
          <div
            className={`rounded-xl border-[1.5px] border-[#1E1F23]/25 bg-[#FAF8F3] p-4 ${
              editorView === "edit" ? "hidden lg:block" : ""
            }`}
          >
            <div className="mb-3 flex items-center gap-1.5 border-b border-[#1E1F23]/12 pb-2 text-xs font-bold text-slate-600">
              <Eye className="h-3.5 w-3.5 text-[#EA582C]" />
              <span>Pratinjau Tampilan Murid</span>
            </div>
            <div className="max-h-[340px] overflow-y-auto pr-1">
              <MarkdownMath content={summary} />
            </div>
          </div>
        </div>
      </section>

      {/* Action Buttons */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          disabled={saving || canceling}
          onClick={() => void handleCancelClick()}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-5 py-2.5 text-sm font-semibold text-[#1E1F23] transition-colors hover:bg-slate-100 disabled:opacity-50"
        >
          <X className="h-4 w-4" />
          <span>{canceling ? "Membatalkan..." : "Batal"}</span>
        </button>

        <button
          type="submit"
          disabled={saving || uploadingImages || canceling}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D8491E] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menyimpan...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>
                {isEditing ? "Simpan Perubahan" : "Simpan Materi Baru"}
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
