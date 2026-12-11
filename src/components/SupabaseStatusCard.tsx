"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Database,
  FolderArchive,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { getSupabaseBrowserClient, getSupabaseEnv } from "@/lib/supabase/client";
import { MATERIAL_NOTES_BUCKET } from "@/lib/supabase/storage";

interface CheckState {
  loading: boolean;
  envReady: boolean;
  supabaseHost: string | null;
  dbConnected: boolean;
  dbError: string | null;
  counts: {
    subjects: number;
    topics: number;
    materials: number;
  };
  storageConnected: boolean;
  storageError: string | null;
}

async function fetchSupabaseStatus(): Promise<CheckState> {
  const { url, isConfigured } = getSupabaseEnv();

  if (!isConfigured || !url) {
    return {
      loading: false,
      envReady: false,
      supabaseHost: null,
      dbConnected: false,
      dbError: "Environment variable .env.local belum terisi.",
      counts: { subjects: 0, topics: 0, materials: 0 },
      storageConnected: false,
      storageError: null,
    };
  }

  let host: string | null = null;
  try {
    host = new URL(url).hostname;
  } catch {
    host = url;
  }

  const supabase = getSupabaseBrowserClient();

  const [subjectsRes, topicsRes, materialsRes, storageRes] = await Promise.all([
    supabase.from("subjects").select("id", { count: "exact" }).limit(1),
    supabase.from("topics").select("id", { count: "exact" }).limit(1),
    supabase.from("materials").select("id", { count: "exact" }).limit(1),
    supabase.storage.from(MATERIAL_NOTES_BUCKET).list("", { limit: 1 }),
  ]);

  const firstDbError =
    subjectsRes.error || topicsRes.error || materialsRes.error;

  return {
    loading: false,
    envReady: true,
    supabaseHost: host,
    dbConnected: !firstDbError,
    dbError: firstDbError ? firstDbError.message : null,
    counts: {
      subjects: subjectsRes.count ?? 0,
      topics: topicsRes.count ?? 0,
      materials: materialsRes.count ?? 0,
    },
    storageConnected: !storageRes.error,
    storageError: storageRes.error ? storageRes.error.message : null,
  };
}

export function SupabaseStatusCard() {
  const [state, setState] = useState<CheckState>({
    loading: true,
    envReady: false,
    supabaseHost: null,
    dbConnected: false,
    dbError: null,
    counts: { subjects: 0, topics: 0, materials: 0 },
    storageConnected: false,
    storageError: null,
  });

  useEffect(() => {
    let active = true;
    void fetchSupabaseStatus().then((result) => {
      if (active) setState(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    const result = await fetchSupabaseStatus();
    setState(result);
  }, []);

  return (
    <section className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1E1F23] bg-[#C7EEFF] text-[#1E1F23]">
            <Database className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-[#1E1F23]">
              Status Koneksi Supabase
            </h2>
            <p className="text-xs text-slate-600">
              {state.supabaseHost
                ? `Terhubung ke ${state.supabaseHost}`
                : "Memeriksa konfigurasi .env.local"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={state.loading}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-[#FFE27A] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${state.loading ? "animate-spin" : ""}`}
          />
          <span>Uji Ulang</span>
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Database Status */}
        <div className="rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1E1F23]">
              Database &amp; RLS
            </span>
            {state.loading ? (
              <span className="text-xs text-slate-500">Memeriksa...</span>
            ) : state.dbConnected ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Terhubung
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                <XCircle className="h-4 w-4" />
                Belum siap
              </span>
            )}
          </div>

          {state.dbConnected ? (
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-md border border-[#1E1F23]/15 bg-white px-2.5 py-1 font-medium text-[#1E1F23]">
                Mapel: <strong>{state.counts.subjects}</strong>
              </span>
              <span className="rounded-md border border-[#1E1F23]/15 bg-white px-2.5 py-1 font-medium text-[#1E1F23]">
                Topik: <strong>{state.counts.topics}</strong>
              </span>
              <span className="rounded-md border border-[#1E1F23]/15 bg-white px-2.5 py-1 font-medium text-[#1E1F23]">
                Materi: <strong>{state.counts.materials}</strong>
              </span>
            </div>
          ) : (
            state.dbError && (
              <p className="mt-2 text-xs text-rose-700">
                {state.dbError} — Pastikan file{" "}
                <code className="font-mono">supabase/schema.sql</code> sudah
                dijalankan di SQL Editor Supabase.
              </p>
            )
          )}
        </div>

        {/* Storage Status */}
        <div className="rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E1F23]">
              <FolderArchive className="h-3.5 w-3.5" />
              Storage ({MATERIAL_NOTES_BUCKET})
            </span>
            {state.loading ? (
              <span className="text-xs text-slate-500">Memeriksa...</span>
            ) : state.storageConnected ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Siap
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700">
                <XCircle className="h-4 w-4" />
                Belum siap
              </span>
            )}
          </div>

          {state.storageConnected ? (
            <p className="mt-3 text-xs text-slate-600">
              Bucket publik untuk foto coretan &amp; catatan tulis tangan siap
              menerima unggahan gambar.
            </p>
          ) : (
            state.storageError && (
              <p className="mt-2 text-xs text-rose-700">
                {state.storageError} — Jalankan{" "}
                <code className="font-mono">supabase/schema.sql</code> untuk
                membuat bucket.
              </p>
            )
          )}
        </div>
      </div>
    </section>
  );
}
