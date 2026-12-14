"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  User,
  XCircle,
} from "lucide-react";
import { MarkdownMath } from "@/components/MarkdownMath";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { DbQuizQuestion, QuizWithRelations } from "@/types/database";

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

interface QuizRunnerProps {
  quiz: QuizWithRelations;
  questions: DbQuizQuestion[];
}

export function QuizRunner({ quiz, questions }: QuizRunnerProps) {
  const [phase, setPhase] = useState<"intro" | "taking" | "result">("intro");
  const [studentName, setStudentName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [resultStats, setResultStats] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    correctCount: number;
  } | null>(null);

  const totalPoints = questions.reduce((acc, q) => acc + q.points, 0);
  const answeredCount = questions.filter(
    (q) => typeof answers[q.id] === "number"
  ).length;
  const allAnswered =
    questions.length > 0 && answeredCount === questions.length;

  function handleStartQuiz(e: FormEvent) {
    e.preventDefault();
    if (!studentName.trim()) {
      setNameError("Masukkan nama kamu terlebih dahulu sebelum memulai.");
      return;
    }
    setNameError(null);
    setPhase("taking");
  }

  function handleSelectOption(questionId: string, optionIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  async function handleSubmitQuiz() {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    setSaveWarning(null);

    let score = 0;
    let maxScore = 0;
    let correctCount = 0;

    for (const q of questions) {
      maxScore += q.points;
      if (answers[q.id] === q.correct_option_index) {
        score += q.points;
        correctCount += 1;
      }
    }

    const percentage =
      maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;

    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.from("quiz_attempts").insert({
        quiz_id: quiz.id,
        student_name: studentName.trim(),
        score,
        max_score: maxScore,
        percentage,
        answers,
      });

      if (error) {
        setSaveWarning(
          `Nilai berhasil dihitung, namun riwayat belum tersimpan (${error.message}).`
        );
      }
    } catch {
      setSaveWarning(
        "Nilai berhasil dihitung, namun terjadi kendala saat menyimpan riwayat ke server."
      );
    } finally {
      setResultStats({ score, maxScore, percentage, correctCount });
      setPhase("result");
      setSubmitting(false);
    }
  }

  function handleRetry() {
    setAnswers({});
    setResultStats(null);
    setSaveWarning(null);
    setPhase("taking");
  }

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border-[1.5px] border-dashed border-[#1E1F23]/30 bg-white p-8 text-center">
        <p className="font-heading text-lg font-bold text-[#1E1F23]">
          Soal kuis ini belum tersedia
        </p>
        <p className="mt-1 text-sm text-slate-600">
          Pengajar belum menambahkan butir soal ke dalam kuis ini.
        </p>
      </div>
    );
  }

  // FASE 1: INTRO & INPUT NAMA MURID
  if (phase === "intro") {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6 sm:p-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">
              Jumlah Soal
            </p>
            <p className="font-heading mt-0.5 text-xl font-bold text-[#1E1F23]">
              {questions.length} soal
            </p>
          </div>
          <div className="rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-3.5">
            <p className="text-[11px] font-semibold text-slate-500">
              Total Poin
            </p>
            <p className="font-heading mt-0.5 text-xl font-bold text-[#1E1F23]">
              {totalPoints} poin
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-[#1E1F23]/20 bg-[#FFE27A]/60 p-3.5 sm:col-span-1">
            <p className="text-[11px] font-semibold text-[#1E1F23]/80">
              Penilaian
            </p>
            <p className="font-heading mt-0.5 text-base font-bold text-[#1E1F23]">
              Otomatis + Pembahasan
            </p>
          </div>
        </div>

        <form onSubmit={handleStartQuiz} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="student-name-input"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23] sm:text-sm"
            >
              Nama Lengkap / Panggilan Murid{" "}
              <span className="text-[#EA582C]">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="student-name-input"
                type="text"
                value={studentName}
                onChange={(e) => {
                  setStudentName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Masukkan nama kamu (misal: Nadia Putri)"
                className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] py-2.5 pr-4 pl-10 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
                required
              />
            </div>
            {nameError && (
              <p className="mt-1.5 text-xs font-medium text-rose-700">
                {nameError}
              </p>
            )}
            <p className="mt-1.5 text-xs text-slate-500">
              Tidak perlu membuat akun—nama ini digunakan agar guru dapat
              mencatat hasil latihanmu.
            </p>
          </div>

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D8491E]"
          >
            <span>Mulai Kerjakan Kuis</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </section>
    );
  }

  // FASE 2: MENGERJAKAN SOAL
  if (phase === "taking") {
    return (
      <div className="space-y-5">
        {/* Progress Sticky Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white px-5 py-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E1F23] sm:text-sm">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFE27A] px-2.5 py-1">
              <User className="h-3.5 w-3.5" />
              {studentName.trim()}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs font-bold text-[#1E1F23] sm:text-sm">
            <span>
              Terjawab:{" "}
              <span className="text-[#EA582C]">
                {answeredCount} / {questions.length}
              </span>
            </span>
          </div>
        </div>

        {/* Questions List */}
        <div className="space-y-5">
          {questions.map((q, idx) => {
            const selected = answers[q.id];
            return (
              <article
                key={q.id}
                className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1F23]/12 pb-3">
                  <span className="rounded-lg border border-[#1E1F23] bg-[#C7EEFF] px-2.5 py-0.5 text-xs font-bold text-[#1E1F23]">
                    Soal {idx + 1}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    Bobot: {q.points} poin
                  </span>
                </div>

                <div className="mt-4">
                  <MarkdownMath content={q.question_text} />
                </div>

                <div
                  className="mt-4 space-y-2.5"
                  role="radiogroup"
                  aria-label={`Pilihan jawaban soal ${idx + 1}`}
                >
                  {q.options.map((optText, optIdx) => {
                    const isSelected = selected === optIdx;
                    const letter = OPTION_LETTERS[optIdx] ?? String(optIdx + 1);
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border-[1.5px] px-4 py-3 text-left transition-colors ${
                          isSelected
                            ? "border-[#1E1F23] bg-[#FFE27A] text-[#1E1F23]"
                            : "border-[#1E1F23]/25 bg-[#FAF8F3] text-[#1E1F23] hover:border-[#1E1F23] hover:bg-white"
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#1E1F23] text-xs font-bold ${
                            isSelected
                              ? "bg-[#1E1F23] text-white"
                              : "bg-white text-[#1E1F23]"
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="min-w-0 flex-1 text-sm sm:text-base">
                          <MarkdownMath content={optText} inline />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>

        {/* Submit Bar */}
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:flex-row">
          <p className="text-xs font-medium text-slate-600 sm:text-sm">
            {allAnswered
              ? "Semua soal sudah terjawab. Siap dikumpulkan!"
              : `Masih ada ${questions.length - answeredCount} soal yang belum dijawab.`}
          </p>

          <button
            type="button"
            disabled={!allAnswered || submitting}
            onClick={() => void handleSubmitQuiz()}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D8491E] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Menilai Jawaban...</span>
              </>
            ) : (
              <>
                <ClipboardCheck className="h-4 w-4" />
                <span>Kumpulkan &amp; Lihat Nilai</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // FASE 3: HASIL PENILAIAN OTOMATIS & PEMBAHASAN
  return (
    <div className="space-y-6">
      {saveWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border-[1.5px] border-amber-700 bg-amber-50 p-4 text-xs font-medium text-amber-900 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{saveWarning}</span>
        </div>
      )}

      {/* Score Summary Card */}
      <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#25262A] p-6 text-white sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFE27A] px-3 py-1 text-xs font-bold text-[#1E1F23]">
              <Award className="h-3.5 w-3.5" />
              <span>Hasil Kuis • {studentName.trim()}</span>
            </span>
            <h2 className="font-heading mt-3 text-3xl font-bold sm:text-4xl">
              Nilai: {Math.round(resultStats?.percentage ?? 0)}%
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Benar{" "}
              <strong className="text-white">
                {resultStats?.correctCount ?? 0}
              </strong>{" "}
              dari{" "}
              <strong className="text-white">{questions.length}</strong> soal
              (Skor{" "}
              <strong className="text-[#FFE27A]">
                {resultStats?.score ?? 0} / {resultStats?.maxScore ?? 0}
              </strong>
              )
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/20 sm:text-sm"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Kerjakan Ulang</span>
            </button>
            <Link
              href="/kuis"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#EA582C] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#D8491E] sm:text-sm"
            >
              <span>Daftar Kuis Lainnya</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Per-Question Review & Explanations */}
      <div className="space-y-4">
        <h3 className="font-heading text-xl font-bold text-[#1E1F23]">
          Pembahasan Tiap Soal
        </h3>

        {questions.map((q, idx) => {
          const chosen = answers[q.id];
          const isCorrect = chosen === q.correct_option_index;
          return (
            <article
              key={q.id}
              className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1F23]/12 pb-3">
                <span className="text-xs font-bold text-[#1E1F23]">
                  Soal {idx + 1}
                </span>
                {isCorrect ? (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Benar (+{q.points} poin)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                    <XCircle className="h-3.5 w-3.5" />
                    Belum Tepat (0 poin)
                  </span>
                )}
              </div>

              <div className="mt-3">
                <MarkdownMath content={q.question_text} />
              </div>

              <div className="mt-4 space-y-2">
                {q.options.map((optText, optIdx) => {
                  const isCorrectOpt = optIdx === q.correct_option_index;
                  const isChosenOpt = optIdx === chosen;
                  const letter = OPTION_LETTERS[optIdx] ?? String(optIdx + 1);

                  let boxStyle =
                    "border-[#1E1F23]/15 bg-[#FAF8F3] text-slate-700";
                  if (isCorrectOpt) {
                    boxStyle =
                      "border-emerald-700 bg-emerald-50 text-emerald-950 font-semibold";
                  } else if (isChosenOpt && !isCorrectOpt) {
                    boxStyle =
                      "border-rose-700 bg-rose-50 text-rose-900 font-semibold";
                  }

                  return (
                    <div
                      key={optIdx}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${boxStyle}`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/25 bg-white text-xs font-bold">
                          {letter}
                        </span>
                        <span className="min-w-0 flex-1">
                          <MarkdownMath content={optText} inline />
                        </span>
                      </div>
                      {isCorrectOpt && (
                        <span className="shrink-0 text-[11px] font-bold text-emerald-700">
                          Kunci Jawaban
                        </span>
                      )}
                      {isChosenOpt && !isCorrectOpt && (
                        <span className="shrink-0 text-[11px] font-bold text-rose-700">
                          Jawabanmu
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {q.explanation.trim() && (
                <div className="mt-4 rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-4">
                  <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#EA582C]">
                    Pembahasan
                  </p>
                  <MarkdownMath content={q.explanation} />
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
