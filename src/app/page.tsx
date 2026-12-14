import Link from "next/link";
import {
  ArrowRight,
  Atom,
  FileText,
  FlaskConical,
  GraduationCap,
  Image as ImageIcon,
  PlayCircle,
  Search,
  Sigma,
  Sparkles,
} from "lucide-react";
import { RecentlyAddedSection } from "@/components/RecentlyAddedSection";
import { ScrollReveal } from "@/components/ScrollReveal";
import { SmoothAnchorLink } from "@/components/SmoothAnchorLink";
import { SubjectBentoSection } from "@/components/SubjectBentoSection";
import { TutoringRegistrationSection } from "@/components/TutoringRegistrationSection";
import { siteConfig } from "@/lib/site-config";

const FORMAT_ITEMS = [
  {
    number: "01",
    icon: PlayCircle,
    title: "Video Rekaman Kelas",
    subtitle: "Tonton ulang penjelasan sesi privat lewat embed YouTube yang nyaman di HP & desktop.",
    tag: "YouTube Embed",
    badgeBg: "bg-[#FFE27A]",
  },
  {
    number: "02",
    icon: ImageIcon,
    title: "Foto Coretan & Catatan",
    subtitle: "Foto papan tulis, coretan penurunan rumus, dan sketsa diagram bisa diperbesar dengan jelas.",
    tag: "Catatan Visual",
    badgeBg: "bg-[#DFC8FF]",
  },
  {
    number: "03",
    icon: FileText,
    title: "Ringkasan Teks & Rumus",
    subtitle: "Rangkuman konsep inti mendukung penulisan rumus Matematika, Fisika, dan reaksi Kimia.",
    tag: "LaTeX & Kimia",
    badgeBg: "bg-[#C7EEFF]",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-7">
      {/* Compact Intro Hero with Subtle Ambient Floating Shapes */}
      <section className="relative overflow-hidden rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-7">
        {/* Decorative Ambient Floating Shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none overflow-hidden"
        >
          <span className="animate-float-slow absolute -top-3 right-28 hidden h-11 w-11 items-center justify-center rounded-2xl border border-[#1E1F23]/20 bg-[#FFE27A]/60 text-[#1E1F23]/70 sm:flex">
            <Atom className="h-5 w-5" />
          </span>
          <span className="animate-float-delayed absolute right-8 bottom-3 hidden h-10 w-10 items-center justify-center rounded-xl border border-[#1E1F23]/20 bg-[#DFC8FF]/60 text-[#1E1F23]/70 lg:flex">
            <Sigma className="h-4.5 w-4.5" />
          </span>
          <span className="animate-float-slow absolute top-5 right-6 hidden h-9 w-9 items-center justify-center rounded-xl border border-[#1E1F23]/20 bg-[#C7EEFF]/70 text-[#1E1F23]/70 md:flex">
            <FlaskConical className="h-4 w-4" />
          </span>
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-[#FFE27A] px-3 py-1 text-xs font-semibold text-[#1E1F23]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{siteConfig.heroBadge}</span>
            </span>

            <h1 className="font-heading mt-4 text-2xl font-bold tracking-tight text-[#1E1F23] sm:text-4xl sm:leading-[1.15]">
              {siteConfig.heroTitle}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {siteConfig.heroDescription}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <SmoothAnchorLink
              href="#daftar-les"
              className="btn-interactive inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#D8491E]"
            >
              <span>Daftar Les Privat</span>
              <ArrowRight className="h-4 w-4" />
            </SmoothAnchorLink>
            <SmoothAnchorLink
              href="#mata-pelajaran"
              className="btn-interactive inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] px-5 py-2.5 text-sm font-semibold text-[#1E1F23] hover:bg-[#ffd647]"
            >
              <span>Mulai Belajar</span>
              <ArrowRight className="h-4 w-4" />
            </SmoothAnchorLink>
            <Link
              href="/cari"
              className="btn-interactive inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-5 py-2.5 text-sm font-semibold text-[#1E1F23] hover:bg-[#C7EEFF]"
            >
              <Search className="h-4 w-4" />
              <span>Jelajahi Semua Materi</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 3 Pastel Subject Cards with Interactive Filter Pills */}
      <ScrollReveal>
        <SubjectBentoSection />
      </ScrollReveal>

      {/* Recently Added Activity Feed (Purely Informative) */}
      <ScrollReveal delayMs={60}>
        <RecentlyAddedSection />
      </ScrollReveal>

      {/* Bottom Split Bento: Formats List (Left) + Dark Teacher Spotlight (Right) */}
      <ScrollReveal delayMs={80}>
        <section
          aria-label="Format materi dan profil pengajar"
          className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        >
        {/* Left: Structured Format List Card */}
        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-xl font-bold text-[#1E1F23]">
                Format Materi Belajar
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Tiga format utama yang saling melengkapi untuk review mandiri.
              </p>
            </div>
            <Link
              href="/cari"
              className="text-xs font-semibold text-[#EA582C] transition-colors hover:text-[#D8491E] sm:text-sm"
            >
              Cari materi →
            </Link>
          </div>

          {/* Table-like Header on desktop */}
          <div className="mt-5 hidden grid-cols-12 border-b border-[#1E1F23]/12 pb-2 text-xs font-medium text-slate-500 sm:grid">
            <div className="col-span-8">Format</div>
            <div className="col-span-4 text-right">Dukungan</div>
          </div>

          <div className="divide-y divide-[#1E1F23]/10">
            {FORMAT_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <ScrollReveal key={item.number} delayMs={idx * 90}>
                  <div className="grid grid-cols-1 items-center gap-3 py-4 sm:grid-cols-12">
                    <div className="flex items-start gap-3.5 sm:col-span-8">
                      <span
                        className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#1E1F23] text-[#1E1F23] ${item.badgeBg}`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-[#1E1F23] sm:text-base">
                          {item.number}. {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="sm:col-span-4 sm:text-right">
                      <span className="inline-flex rounded-lg border border-[#1E1F23]/20 bg-[#FAF8F3] px-2.5 py-1 text-xs font-semibold text-[#1E1F23]">
                        {item.tag}
                      </span>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E1F23]/20 bg-[#FAF8F3] px-4 py-3 text-xs text-slate-600">
            <span>
              <strong className="text-[#1E1F23]">Latihan Soal &amp; Kuis Otomatis:</strong>{" "}
              Uji pemahaman konsep dengan soal ber-rumus dan pembahasan langsung.
            </span>
            <Link
              href="/kuis"
              className="font-bold text-[#EA582C] transition-colors hover:text-[#D8491E]"
            >
              Coba Kuis →
            </Link>
          </div>
        </div>

        {/* Right: Dark Charcoal Teacher Spotlight Card */}
        <aside className="card-interactive flex flex-col justify-between rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#25262A] p-6 text-white lg:col-span-4">
          <div>
            <p className="text-xs font-medium text-slate-300">
              Platform pribadi dari guru les Anda
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#FFE27A] px-3 py-1 text-xs font-bold text-[#1E1F23]">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>{siteConfig.teacher.role}</span>
            </div>

            <h2 className="font-heading mt-4 text-2xl font-bold leading-snug text-white">
              {siteConfig.teacher.name}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {siteConfig.teacher.bio}
            </p>

            <div className="mt-4 rounded-xl border border-white/15 bg-white/5 p-3.5 text-xs leading-relaxed text-[#FFE27A]">
              {siteConfig.teacher.note}
            </div>
          </div>

          <div className="mt-6">
            <SmoothAnchorLink
              href="#daftar-les"
              className="btn-interactive inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#D8491E]"
            >
              <span>Daftar Les Privat</span>
              <ArrowRight className="h-4 w-4" />
            </SmoothAnchorLink>
          </div>
        </aside>
        </section>
      </ScrollReveal>

      {/* Daftar Les Privat Registration Section */}
      <ScrollReveal delayMs={100}>
        <TutoringRegistrationSection />
      </ScrollReveal>
    </div>
  );
}
