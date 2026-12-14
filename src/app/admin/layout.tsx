import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { AdminNavTabs } from "@/components/AdminNavTabs";
import { TeacherLogoutButton } from "@/components/TeacherLogoutButton";
import { createSupabaseAuthServerClient } from "@/lib/supabase/auth-server";

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createSupabaseAuthServerClient();

  if (!supabase) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <div className="rounded-2xl border-[1.5px] border-rose-700 bg-rose-50 p-6 text-sm text-rose-800">
          Konfigurasi Supabase (<code>.env.local</code>) belum tersedia.
        </div>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/masuk?next=/admin");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "teacher") {
    const emailDisplay = user.email ?? "akun-anda@email.com";
    return (
      <div className="mx-auto max-w-xl py-8 sm:py-12">
        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] text-[#1E1F23]">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#EA582C]">
                Akses Terbatas
              </p>
              <h1 className="font-heading text-xl font-bold text-[#1E1F23]">
                Akun Ini Belum Berperan sebagai Guru
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            Anda saat ini masuk sebagai{" "}
            <strong className="text-[#1E1F23]">{emailDisplay}</strong>, namun
            akun ini belum ditetapkan sebagai{" "}
            <code className="rounded bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-xs text-[#1E1F23]">
              teacher
            </code>{" "}
            di tabel{" "}
            <code className="rounded bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-xs text-[#1E1F23]">
              public.profiles
            </code>
            .
          </p>

          <div className="mt-4 rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-4">
            <p className="text-xs font-bold text-[#1E1F23]">
              Jalankan SQL ini di Supabase SQL Editor untuk mengaktifkan akses
              guru:
            </p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-[#1E1F23] p-3 font-mono text-xs text-slate-100">
{`insert into public.profiles (id, full_name, role)
select id, coalesce(raw_user_meta_data ->> 'full_name', 'Guru StudyLah'), 'teacher'
from auth.users
where email = '${emailDisplay}'
on conflict (id) do update set role = 'teacher';`}
            </pre>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1F23] hover:text-[#EA582C] sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Beranda</span>
            </Link>

            <TeacherLogoutButton />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <AdminNavTabs />
      {children}
    </>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
