"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, ClipboardCheck } from "lucide-react";

const ADMIN_TABS = [
  {
    href: "/admin",
    label: "Kelola Materi",
    icon: BookOpen,
    exact: true,
  },
  {
    href: "/admin/kuis",
    label: "Kelola Kuis",
    icon: ClipboardCheck,
    exact: false,
  },
  {
    href: "/admin/hasil",
    label: "Hasil & Grafik Murid",
    icon: BarChart3,
    exact: false,
  },
];

export function AdminNavTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi Ruang Guru"
      className="mb-6 flex flex-wrap items-center gap-2 border-b border-[#1E1F23]/12 pb-4"
    >
      {ADMIN_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              active
                ? "border-[1.5px] border-[#1E1F23] bg-[#1E1F23] text-white"
                : "border-[1.5px] border-[#1E1F23] bg-white text-[#1E1F23] hover:bg-[#FFE27A]"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
