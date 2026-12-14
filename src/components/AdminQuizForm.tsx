"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { MarkdownMath } from "@/components/MarkdownMath";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  DbMaterial,
  DbQuizQuestion,
  DbSubject,
  DbTopic,
  QuizWithRelations,
} from "@/types/database";

const OPTION_LETTERS = ["A", "B", "C", "D"];

let clientKeyCounter = 0;
function nextClientKey(): string {
  clientKeyCounter += 1;
  return `q-key-${clientKeyCounter}`;
}

interface EditableQuestion {
  clientKey: string;
  id?: string;
  question_text: string;
  options: string[];
  correct_option_index: number;
  explanation: string;
  points: number;
}

function toEditableQuestions(
  initialQuestions: DbQuizQuestion[]
): EditableQuestion[] {
  if (initialQuestions.length === 0) {
    return [
      {
        clientKey: nextClientKey(),
        question_text: "",
        options: ["", "", "", ""],
        correct_option_index: 0,
        explanation: "",
        points: 10,
      },
    ];
  }

  return initialQuestions.map((q) => {
    const padded = [...q.options];
    while (padded.length < 4) padded.push("");
    return {
      clientKey: q.id,
      id: q.id,
      question_text: q.question_text,
      options: padded.slice(0, 4),
      correct_option_index: q.correct_option_index,
      explanation: q.explanation,
      points: q.points,
    };
  });
}

interface AdminQuizFormProps {
  subjects: DbSubject[];
  topics: DbTopic[];
  materials: Pick<DbMaterial, "id" | "subject_id" | "title">[];
  initialQuiz: QuizWithRelations | null;
  initialQuestions: DbQuizQuestion[];
  onSaved: (message: string) => Promise<void> | void;
  onCancel: () => void;
}

export function AdminQuizForm({
  subjects,
  topics,
  materials,
  initialQuiz,
  initialQuestions,
  onSaved,
  onCancel,
}: AdminQuizFormProps) {
  const isEditing = Boolean(initialQuiz);

  const [subjectId, setSubjectId] = useState<string>(
    initialQuiz?.subject_id ?? subjects[0]?.id ?? ""
  );
  const [topicId, setTopicId] = useState<string>(initialQuiz?.topic_id ?? "");
  const [materialId, setMaterialId] = useState<string>(
    initialQuiz?.material_id ?? ""
  );
  const [title, setTitle] = useState<string>(initialQuiz?.title ?? "");
  const [description, setDescription] = useState<string>(
    initialQuiz?.description ?? ""
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    initialQuiz?.is_published ?? true
  );

  const [questions, setQuestions] = useState<EditableQuestion[]>(() =>
    toEditableQuestions(initialQuestions)
  );
  const [previewKeys, setPreviewKeys] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredTopics = topics.filter((t) => t.subject_id === subjectId);
  const filteredMaterials = materials.filter((m) => m.subject_id === subjectId);

  function handleSubjectChange(nextSubjectId: string) {
    setSubjectId(nextSubjectId);
    if (!topics.some((t) => t.id === topicId && t.subject_id === nextSubjectId)) {
      setTopicId("");
    }
    if (
      !materials.some(
        (m) => m.id === materialId && m.subject_id === nextSubjectId
      )
    ) {
      setMaterialId("");
    }
  }

  function handleAddQuestion() {
    setQuestions((prev) => [
      ...prev,
      {
        clientKey: nextClientKey(),
        question_text: "",
        options: ["", "", "", ""],
        correct_option_index: 0,
        explanation: "",
        points: 10,
      },
    ]);
  }

  function handleRemoveQuestion(index: number) {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  }

  function handleMoveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  }

  function updateQuestion(
    index: number,
    updater: (q: EditableQuestion) => EditableQuestion
  ) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? updater(q) : q)));
  }

  function togglePreview(clientKey: string) {
    setPreviewKeys((prev) => ({ ...prev, [clientKey]: !prev[clientKey] }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!subjectId) {
      setFormError("Pilih mata pelajaran terlebih dahulu.");
      return;
    }
    if (!title.trim()) {
      setFormError("Judul kuis wajib diisi.");
      return;
    }
    if (questions.length === 0) {
      setFormError("Tambahkan minimal 1 butir soal.");
      return;
    }

    const preparedQuestions: {
      id?: string;
      question_text: string;
      options: string[];
      correct_option_index: number;
      explanation: string;
      points: number;
      sort_order: number;
    }[] = [];

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.question_text.trim()) {
        setFormError(`Teks soal nomor ${i + 1} wajib diisi.`);
        return;
      }

      const trimmedOpts = q.options.map((o) => o.trim());
      const nonEmptyIndices = trimmedOpts
        .map((val, idx) => (val ? idx : -1))
        .filter((idx) => idx !== -1);

      if (nonEmptyIndices.length < 2) {
        setFormError(
          `Soal nomor ${i + 1} harus memiliki minimal 2 pilihan jawaban yang terisi.`
        );
        return;
      }

      if (!trimmedOpts[q.correct_option_index]) {
        setFormError(
          `Kunci jawaban soal nomor ${i + 1} mengarah ke pilihan yang kosong. Pilih opsi yang terisi.`
        );
        return;
      }

      const compactOptions = nonEmptyIndices.map((idx) => trimmedOpts[idx]);
      const remappedCorrectIndex = nonEmptyIndices.indexOf(
        q.correct_option_index
      );

      preparedQuestions.push({
        id: q.id,
        question_text: q.question_text.trim(),
        options: compactOptions,
        correct_option_index: remappedCorrectIndex,
        explanation: q.explanation.trim(),
        points: Number(q.points) > 0 ? Number(q.points) : 10,
        sort_order: i + 1,
      });
    }

    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const quizPayload = {
        subject_id: subjectId,
        topic_id: topicId || null,
        material_id: materialId || null,
        title: title.trim(),
        description: description.trim(),
        is_published: isPublished,
      };

      if (isEditing && initialQuiz) {
        const { error: updateErr } = await supabase
          .from("quizzes")
          .update(quizPayload)
          .eq("id", initialQuiz.id);

        if (updateErr) throw new Error(updateErr.message);

        const keptIds = new Set(
          preparedQuestions.map((q) => q.id).filter((id): id is string => Boolean(id))
        );
        const removedIds = initialQuestions
          .map((q) => q.id)
          .filter((id) => !keptIds.has(id));

        if (removedIds.length > 0) {
          const { error: delErr } = await supabase
            .from("quiz_questions")
            .delete()
            .in("id", removedIds);
          if (delErr) throw new Error(delErr.message);
        }

        const existingUpdates = preparedQuestions.filter((q) => Boolean(q.id));
        const newInserts = preparedQuestions.filter((q) => !q.id);

        for (const q of existingUpdates) {
          const { error: qUpdErr } = await supabase
            .from("quiz_questions")
            .update({
              question_text: q.question_text,
              options: q.options,
              correct_option_index: q.correct_option_index,
              explanation: q.explanation,
              points: q.points,
              sort_order: q.sort_order,
            })
            .eq("id", q.id!);
          if (qUpdErr) throw new Error(qUpdErr.message);
        }

        if (newInserts.length > 0) {
          const { error: qInsErr } = await supabase
            .from("quiz_questions")
            .insert(
              newInserts.map((q) => ({
                quiz_id: initialQuiz.id,
                question_text: q.question_text,
                options: q.options,
                correct_option_index: q.correct_option_index,
                explanation: q.explanation,
                points: q.points,
                sort_order: q.sort_order,
              }))
            );
          if (qInsErr) throw new Error(qInsErr.message);
        }

        await onSaved(`Kuis "${quizPayload.title}" berhasil diperbarui.`);
      } else {
        const { data: createdQuiz, error: createErr } = await supabase
          .from("quizzes")
          .insert(quizPayload)
          .select("id")
          .single();

        if (createErr || !createdQuiz) {
          throw new Error(createErr?.message || "Gagal membuat kuis.");
        }

        const { error: insertQErr } = await supabase
          .from("quiz_questions")
          .insert(
            preparedQuestions.map((q) => ({
              quiz_id: createdQuiz.id,
              question_text: q.question_text,
              options: q.options,
              correct_option_index: q.correct_option_index,
              explanation: q.explanation,
              points: q.points,
              sort_order: q.sort_order,
            }))
          );

        if (insertQErr) throw new Error(insertQErr.message);

        await onSaved(`Kuis "${quizPayload.title}" berhasil ditambahkan.`);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Gagal menyimpan kuis."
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

      {/* Bagian 1: Info Kuis */}
      <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
        <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
          1. Pengaturan Paket Kuis
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="quiz-subject"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Mata Pelajaran <span className="text-[#EA582C]">*</span>
            </label>
            <select
              id="quiz-subject"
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
            <label
              htmlFor="quiz-topic"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Topik (opsional)
            </label>
            <select
              id="quiz-topic"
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
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="quiz-material"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Tautkan ke Materi (opsional)
            </label>
            <select
              id="quiz-material"
              value={materialId}
              onChange={(e) => setMaterialId(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-[#1E1F23]/30 bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-medium text-[#1E1F23] focus:border-[#1E1F23] focus:outline-none"
            >
              <option value="">Tidak ditautkan ke materi tertentu</option>
              {filteredMaterials.map((mat) => (
                <option key={mat.id} value={mat.id}>
                  {mat.title}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="quiz-title"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Judul Kuis <span className="text-[#EA582C]">*</span>
            </label>
            <input
              id="quiz-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Latihan Soal Hukum Newton & Gaya Gesek"
              className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="quiz-description"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Deskripsi Singkat (opsional)
            </label>
            <textarea
              id="quiz-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Petunjuk singkat atau cakupan soal dalam kuis ini..."
              className="w-full rounded-xl border border-[#1E1F23]/30 bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:bg-white focus:outline-none"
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
                Publikasikan kuis (murid dapat langsung mengerjakannya di /kuis)
              </span>
            </label>
          </div>
        </div>
      </section>

      {/* Bagian 2: Daftar Soal */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
              2. Daftar Butir Soal ({questions.length})
            </h2>
            <p className="text-xs text-slate-600">
              Mendukung rumus LaTeX (<code className="font-mono">$...$</code>)
              dan reaksi kimia (<code className="font-mono">\ce&#123;...&#125;</code>).
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddQuestion}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] px-4 py-2 text-xs font-bold text-[#1E1F23] transition-colors hover:bg-[#ffd647] sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Soal</span>
          </button>
        </div>

        {questions.map((q, qIdx) => {
          const isPreview = Boolean(previewKeys[q.clientKey]);
          return (
            <article
              key={q.clientKey}
              className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1F23]/12 pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg border border-[#1E1F23] bg-[#C7EEFF] px-3 py-1 text-xs font-bold text-[#1E1F23]">
                    Soal #{qIdx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePreview(q.clientKey)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#1E1F23]/25 bg-[#FAF8F3] px-2.5 py-1 text-xs font-semibold text-[#1E1F23] hover:bg-[#DFC8FF]/50"
                  >
                    {isPreview ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Tutup Pratinjau</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Pratinjau Rumus</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor={`points-${q.clientKey}`}
                    className="text-xs font-semibold text-slate-600"
                  >
                    Poin:
                  </label>
                  <input
                    id={`points-${q.clientKey}`}
                    type="number"
                    min={1}
                    value={q.points}
                    onChange={(e) =>
                      updateQuestion(qIdx, (cur) => ({
                        ...cur,
                        points: Number(e.target.value),
                      }))
                    }
                    className="w-16 rounded-lg border border-[#1E1F23]/25 bg-[#FAF8F3] px-2 py-1 text-xs font-bold text-[#1E1F23] focus:outline-none"
                  />

                  <button
                    type="button"
                    disabled={qIdx === 0}
                    onClick={() => handleMoveQuestion(qIdx, -1)}
                    aria-label="Naikkan urutan soal"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#1E1F23]/20 bg-white text-[#1E1F23] hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={qIdx === questions.length - 1}
                    onClick={() => handleMoveQuestion(qIdx, 1)}
                    aria-label="Turunkan urutan soal"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#1E1F23]/20 bg-white text-[#1E1F23] hover:bg-slate-100 disabled:opacity-40"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={questions.length <= 1}
                    onClick={() => handleRemoveQuestion(qIdx)}
                    aria-label="Hapus soal ini"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Question Text */}
              <div className="mt-4">
                <label
                  htmlFor={`qtext-${q.clientKey}`}
                  className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
                >
                  Pertanyaan <span className="text-[#EA582C]">*</span>
                </label>
                <textarea
                  id={`qtext-${q.clientKey}`}
                  rows={3}
                  value={q.question_text}
                  onChange={(e) =>
                    updateQuestion(qIdx, (cur) => ({
                      ...cur,
                      question_text: e.target.value,
                    }))
                  }
                  placeholder="Tulis pertanyaan di sini... (misal: Berapa kecepatan akhir jika $v_0 = 4\\text{ m/s}$?)"
                  className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] p-3 font-mono text-xs text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none sm:text-sm"
                />
                {isPreview && (
                  <div className="mt-2 rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-3">
                    <p className="mb-1 text-[11px] font-bold text-slate-500">
                      Pratinjau Soal:
                    </p>
                    <MarkdownMath content={q.question_text} />
                  </div>
                )}
              </div>

              {/* 4 Options */}
              <div className="mt-4 space-y-2.5">
                <p className="text-xs font-bold text-[#1E1F23]">
                  Pilihan Jawaban &amp; Kunci (klik lingkaran untuk menandai
                  jawaban benar)
                </p>

                {q.options.map((optVal, optIdx) => {
                  const isCorrect = q.correct_option_index === optIdx;
                  return (
                    <div
                      key={optIdx}
                      className={`flex flex-col gap-2 rounded-xl border p-2.5 sm:flex-row sm:items-center ${
                        isCorrect
                          ? "border-emerald-700 bg-emerald-50/70"
                          : "border-[#1E1F23]/20 bg-[#FAF8F3]"
                      }`}
                    >
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 text-xs font-bold text-[#1E1F23]">
                        <input
                          type="radio"
                          name={`correct-${q.clientKey}`}
                          checked={isCorrect}
                          onChange={() =>
                            updateQuestion(qIdx, (cur) => ({
                              ...cur,
                              correct_option_index: optIdx,
                            }))
                          }
                          className="h-4 w-4 cursor-pointer accent-emerald-700"
                        />
                        <span className="flex h-6 w-6 items-center justify-center rounded-md border border-[#1E1F23] bg-white text-xs">
                          {OPTION_LETTERS[optIdx]}
                        </span>
                        {isCorrect && (
                          <span className="text-[11px] text-emerald-700 sm:hidden">
                            Benar
                          </span>
                        )}
                      </label>

                      <input
                        type="text"
                        value={optVal}
                        onChange={(e) =>
                          updateQuestion(qIdx, (cur) => {
                            const nextOpts = [...cur.options];
                            nextOpts[optIdx] = e.target.value;
                            return { ...cur, options: nextOpts };
                          })
                        }
                        placeholder={`Pilihan ${OPTION_LETTERS[optIdx]}${
                          optIdx < 2 ? " (wajib)" : " (opsional)"
                        }`}
                        aria-label={`Pilihan ${OPTION_LETTERS[optIdx]} soal ${qIdx + 1}`}
                        className="flex-1 rounded-lg border border-[#1E1F23]/20 bg-white px-3 py-1.5 font-mono text-xs text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:outline-none sm:text-sm"
                      />

                      {isPreview && optVal.trim() && (
                        <div className="rounded-lg bg-white px-2.5 py-1 text-xs">
                          <MarkdownMath content={optVal} inline />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Explanation */}
              <div className="mt-4">
                <label
                  htmlFor={`exp-${q.clientKey}`}
                  className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
                >
                  Pembahasan (tampil setelah murid selesai mengerjakan)
                </label>
                <textarea
                  id={`exp-${q.clientKey}`}
                  rows={2}
                  value={q.explanation}
                  onChange={(e) =>
                    updateQuestion(qIdx, (cur) => ({
                      ...cur,
                      explanation: e.target.value,
                    }))
                  }
                  placeholder="Langkah penyelesaian singkat atau rumus yang digunakan..."
                  className="w-full rounded-xl border border-[#1E1F23]/25 bg-[#FAF8F3] p-3 font-mono text-xs text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:bg-white focus:outline-none sm:text-sm"
                />
                {isPreview && q.explanation.trim() && (
                  <div className="mt-2 rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-3">
                    <p className="mb-1 text-[11px] font-bold text-[#EA582C]">
                      Pratinjau Pembahasan:
                    </p>
                    <MarkdownMath content={q.explanation} />
                  </div>
                )}
              </div>
            </article>
          );
        })}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleAddQuestion}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-[#1E1F23] bg-white px-5 py-2.5 text-xs font-bold text-[#1E1F23] hover:bg-[#FFE27A] sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Butir Soal Lagi</span>
          </button>
        </div>
      </section>

      {/* Form Actions */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-5 py-2.5 text-sm font-semibold text-[#1E1F23] transition-colors hover:bg-slate-100 disabled:opacity-50"
        >
          <X className="h-4 w-4" />
          <span>Batal</span>
        </button>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D8491E] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menyimpan Kuis...</span>
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              <span>
                {isEditing ? "Simpan Perubahan Kuis" : "Simpan Kuis Baru"}
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
