"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/admin";
  if (raw.startsWith("/admin") && !raw.startsWith("//")) {
    return raw;
  }
  return "/admin";
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Periksa kembali kredensial Anda.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email akun belum dikonfirmasi di Supabase Auth.";
  }
  if (lower.includes("too many requests")) {
    return "Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.";
  }
  return message;
}

export function TeacherLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeNextPath(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(mapAuthError(signInError.message));
        return;
      }

      router.push(safeNext);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat masuk. Coba lagi."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#FFE27A] px-3 py-1 text-xs font-semibold text-[#1E1F23]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Khusus Pengajar</span>
          </span>

          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] text-[#1E1F23]">
            <Lock className="h-4 w-4" />
          </span>
        </div>

        <h1 className="font-heading mt-4 text-2xl font-bold tracking-tight text-[#1E1F23]">
          Masuk ke Ruang Guru
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Gunakan akun guru Supabase Anda untuk menambah, mengubah, atau
          menghapus materi belajar.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-700 bg-rose-50 p-3 text-xs font-medium text-rose-800 sm:text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="teacher-email"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Email Guru
            </label>
            <input
              id="teacher-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
              required
            />
          </div>

          <div>
            <label
              htmlFor="teacher-password"
              className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="teacher-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] py-2.5 pr-11 pl-3.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-[#1E1F23]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#D8491E] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Memeriksa akun...</span>
              </>
            ) : (
              <span>Masuk ke Ruang Guru</span>
            )}
          </button>
        </form>

        <div className="mt-6 space-y-3 border-t border-[#1E1F23]/12 pt-4">
          <p className="text-xs leading-relaxed text-slate-600">
            Murid tidak perlu login — seluruh materi pelajaran dapat langsung
            diakses melalui Beranda.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1F23] hover:text-[#EA582C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
