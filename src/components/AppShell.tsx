"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Atom,
  BookOpen,
  ClipboardCheck,
  Compass,
  FlaskConical,
  LayoutGrid,
  Search,
  Sigma,
  Sparkles,
} from "lucide-react";
import { SmoothAnchorLink } from "@/components/SmoothAnchorLink";
import { siteConfig } from "@/lib/site-config";
import { smoothScrollToId } from "@/lib/smooth-scroll";
import { SUBJECTS } from "@/lib/subjects";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutGrid;
  matchExact?: boolean;
}

const SIDEBAR_ITEMS: NavItem[] = [
  { href: "/", label: "Beranda", icon: LayoutGrid, matchExact: true },
  { href: "/mapel/fisika", label: "Fisika", icon: Atom },
  { href: "/mapel/matematika", label: "Matematika", icon: Sigma },
  { href: "/mapel/kimia", label: "Kimia", icon: FlaskConical },
  { href: "/kuis", label: "Latihan Kuis", icon: ClipboardCheck },
  { href: "/cari", label: "Cari Materi", icon: Compass },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const tapCountRef = useRef(0);
  const lastTapTimeRef = useRef(0);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "l"
      ) {
        e.preventDefault();
        router.push("/admin");
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  useEffect(() => {
    if (pathname !== "/") return;
    const hash = window.location.hash.replace(/^#/, "").trim();
    if (!hash) return;

    const timer = window.setTimeout(() => {
      smoothScrollToId(hash, { offset: 80, duration: 900 });
    }, 80);

    return () => window.clearTimeout(timer);
  }, [pathname]);

  function handleSecretBrandTap() {
    const now = Date.now();
    if (now - lastTapTimeRef.current > 2000) {
      tapCountRef.current = 1;
    } else {
      tapCountRef.current += 1;
    }
    lastTapTimeRef.current = now;

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      router.push("/admin");
    }
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/cari?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/cari");
    }
  }

  function isActive(item: NavItem) {
    if (item.matchExact) return pathname === item.href;
    return pathname.startsWith(item.href);
  }

  return (
    <div className="min-h-dvh bg-[#1E1F23] text-[#1E1F23] md:p-3 lg:p-4">
      <div className="mx-auto flex min-h-[calc(100dvh-0px)] max-w-[1400px] flex-col md:min-h-[calc(100dvh-2rem)] md:flex-row">
        {/* Desktop Slim Left Sidebar */}
        <aside
          aria-label="Navigasi samping"
          className="hidden w-16 shrink-0 flex-col items-center justify-between py-4 pr-2 md:flex lg:w-18 lg:pr-3"
        >
          <div className="flex flex-col items-center gap-5">
            <Link
              href="/"
              aria-label={siteConfig.brandName}
              title={siteConfig.brandName}
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <BookOpen className="h-5 w-5" />
            </Link>

            <nav className="flex flex-col items-center gap-2" aria-label="Menu utama">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors duration-150 ${
                      active
                        ? "bg-[#FFE27A] text-[#1E1F23] shadow-xs"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </Link>
                );
              })}
            </nav>
          </div>

          <div aria-hidden="true" className="h-4" />
        </aside>

        {/* Main Warm Ivory Canvas */}
        <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden bg-[#FAF8F3] pb-20 md:rounded-[24px] md:pb-0">
          {/* Top Header Bar */}
          <header className="border-b border-[#1E1F23]/12 bg-[#FAF8F3]/95 px-4 py-3.5 backdrop-blur-xs sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Brand Greeting */}
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] text-[#1E1F23] md:hidden"
                  aria-label={siteConfig.brandName}
                >
                  <BookOpen className="h-4.5 w-4.5" />
                </Link>
                <div className="text-sm sm:text-base">
                  <span className="text-slate-600">Selamat datang di </span>
                  <Link
                    href="/"
                    className="font-heading font-bold text-[#EA582C] transition-opacity hover:opacity-85"
                  >
                    {siteConfig.brandName}
                  </Link>
                </div>
              </div>

              {/* Search + Action Area */}
              <div className="flex w-full items-center gap-2.5 sm:w-auto">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex flex-1 items-center rounded-xl border-[1.5px] border-[#1E1F23] bg-white p-1 sm:w-64 lg:w-72"
                >
                  <label htmlFor="global-search" className="sr-only">
                    Cari materi atau topik
                  </label>
                  <input
                    id="global-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari materi atau topik..."
                    className="w-full bg-transparent px-2.5 py-1 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Cari"
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#EA582C] text-white transition-colors hover:bg-[#D8491E]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>

                <SmoothAnchorLink
                  href="/#daftar-les"
                  className="btn-interactive hidden cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-white px-3 py-2 text-xs font-semibold text-[#1E1F23] hover:bg-[#FFE27A] sm:inline-flex"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#EA582C]" />
                  <span>Daftar Les</span>
                </SmoothAnchorLink>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
            {children}
          </main>

          {/* Minimal Canvas Footer */}
          <footer className="border-t border-[#1E1F23]/12 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
              <p>
                <span
                  onClick={handleSecretBrandTap}
                  className="select-none font-semibold text-[#1E1F23]"
                >
                  {siteConfig.brandName}
                </span>{" "}
                — {siteConfig.tagline}
              </p>
              <div className="flex flex-wrap items-center gap-4 font-medium">
                {SUBJECTS.map((subject) => (
                  <Link
                    key={subject.slug}
                    href={`/mapel/${subject.slug}`}
                    className="transition-colors hover:text-[#1E1F23]"
                  >
                    {subject.name}
                  </Link>
                ))}
                <Link
                  href="/kuis"
                  className="transition-colors hover:text-[#1E1F23]"
                >
                  Kuis
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-white/10 bg-[#1E1F23] px-1 py-2 md:hidden"
      >
        {[
          { href: "/", label: "Beranda", icon: LayoutGrid, matchExact: true },
          { href: "/mapel/fisika", label: "Fisika", icon: Atom },
          { href: "/mapel/matematika", label: "Mat", icon: Sigma },
          { href: "/mapel/kimia", label: "Kimia", icon: FlaskConical },
          { href: "/kuis", label: "Kuis", icon: ClipboardCheck },
        ].map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[44px] min-w-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 py-1 text-[10px] font-medium transition-colors ${
                active
                  ? "bg-[#FFE27A] text-[#1E1F23]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
