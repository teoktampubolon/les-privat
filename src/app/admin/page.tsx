import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Ruang Guru (Admin) — StudyLah",
  description:
    "Kelola materi belajar, video YouTube, foto catatan tulis tangan, dan ringkasan rumus.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
