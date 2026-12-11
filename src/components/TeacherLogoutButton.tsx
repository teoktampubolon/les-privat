"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function TeacherLogoutButton({
  className = "",
}: {
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/masuk");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={() => void handleLogout()}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E1F23] transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${className}`}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4" />
      )}
      <span>{loading ? "Keluar..." : "Keluar"}</span>
    </button>
  );
}
