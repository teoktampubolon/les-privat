import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminResultsDashboard } from "@/components/AdminResultsDashboard";

export const metadata: Metadata = {
  title: "Hasil & Grafik Murid — Ruang Guru StudyLah",
  description:
    "Pantau seluruh riwayat nilai kuis murid, analisis jawaban, dan grafik perkembangan.",
};

export default function AdminResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <div className="h-24 animate-pulse rounded-2xl bg-white" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
            <div className="h-20 animate-pulse rounded-2xl bg-white" />
          </div>
          <div className="h-64 animate-pulse rounded-2xl bg-white" />
        </div>
      }
    >
      <AdminResultsDashboard />
    </Suspense>
  );
}
