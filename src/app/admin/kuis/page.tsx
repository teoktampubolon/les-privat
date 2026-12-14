import type { Metadata } from "next";
import { AdminQuizDashboard } from "@/components/AdminQuizDashboard";

export const metadata: Metadata = {
  title: "Kelola Kuis — Ruang Guru StudyLah",
  description:
    "Buat, ubah, dan kelola paket latihan soal kuis pilihan ganda untuk murid.",
};

export default function AdminQuizzesPage() {
  return <AdminQuizDashboard />;
}
