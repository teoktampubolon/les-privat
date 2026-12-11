import { Suspense } from "react";
import type { Metadata } from "next";
import { TeacherLoginForm } from "@/components/TeacherLoginForm";

export const metadata: Metadata = {
  title: "Masuk Ruang Guru — StudyLah",
  description: "Halaman login khusus pengajar untuk mengelola materi StudyLah.",
};

export default function TeacherLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-10">
          <div className="h-96 animate-pulse rounded-2xl border-[1.5px] border-[#1E1F23]/20 bg-white" />
        </div>
      }
    >
      <TeacherLoginForm />
    </Suspense>
  );
}
