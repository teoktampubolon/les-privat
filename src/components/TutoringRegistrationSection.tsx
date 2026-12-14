"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { siteConfig } from "@/lib/site-config";

const CLASS_OPTIONS = [
  "Kelas 7 SMP",
  "Kelas 8 SMP",
  "Kelas 9 SMP",
  "Kelas 10 SMA",
  "Kelas 11 SMA",
  "Kelas 12 SMA",
  "Gap Year / Alumni",
];

const MAPEL_OPTIONS = [
  "Matematika",
  "Fisika",
  "Kimia",
  "UTBK - Penalaran Kuantitatif",
  "UTBK - Penalaran Matematika",
];

const SESSION_NEED_CHIPS = [
  "bantu pr",
  "drilling",
  "paham konsep",
  "siap ulangan",
  "bedah soal",
  "bahas tugas",
  "review materi",
  "latihan utbk",
];

export function TutoringRegistrationSection() {
  const [nama, setNama] = useState("");
  const [kelas, setKelas] = useState("");
  const [selectedMapel, setSelectedMapel] = useState<string[]>([]);
  const [topik, setTopik] = useState("");
  const [kebutuhanSesi, setKebutuhanSesi] = useState("");
  const [error, setError] = useState<string | null>(null);

  function toggleMapel(subject: string) {
    setSelectedMapel((prev) =>
      prev.includes(subject)
        ? prev.filter((item) => item !== subject)
        : [...prev, subject]
    );
    if (error) setError(null);
  }

  function handleChipClick(chip: string) {
    const parts = kebutuhanSesi
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const existingIndex = parts.findIndex(
      (item) => item.toLowerCase() === chip.toLowerCase()
    );

    if (existingIndex !== -1) {
      parts.splice(existingIndex, 1);
    } else {
      parts.push(chip);
    }

    setKebutuhanSesi(parts.join(", "));
  }

  function isChipActive(chip: string): boolean {
    return kebutuhanSesi
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
      .includes(chip.toLowerCase());
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanNama = nama.trim();
    if (!cleanNama) {
      setError("Nama wajib diisi terlebih dahulu.");
      return;
    }

    if (!kelas) {
      setError("Silakan pilih kelas Anda.");
      return;
    }

    if (selectedMapel.length === 0) {
      setError("Pilih minimal 1 mata pelajaran.");
      return;
    }

    const cleanTopik = topik.trim() || "-";
    const cleanKebutuhan = kebutuhanSesi.trim() || "-";
    const mapelText = selectedMapel.join(", ");

    const message = [
      `Halo Kak Teo! Saya mau daftar les di ${siteConfig.instagramHandle} (Rp45.000 / 60 menit).`,
      "",
      `• Nama: ${cleanNama}`,
      `• Kelas: ${kelas}`,
      `• Mapel: ${mapelText}`,
      `• Topik: ${cleanTopik}`,
      `• Kebutuhan Sesi: (bantu pr / drilling / paham konsep / siap ulangan / bedah soal / bahas tugas / review materi / latihan utbk / ...) ${cleanKebutuhan}`,
      "",
      "Kak, kira-kira slot jadwal yang tersedia kapan ya?",
    ].join("\n");

    const whatsappUrl = `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(
      message
    )}`;

    const opened = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    if (!opened) {
      window.location.href = whatsappUrl;
    }
  }

  return (
    <section
      id="daftar-les"
      aria-labelledby="heading-daftar-les"
      className="scroll-mt-6"
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Info Panel */}
        <div className="flex flex-col justify-between rounded-2xl border-[1.5px] border-[#1E1F23] bg-[#FFE27A] p-5 sm:p-7 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E1F23] bg-white px-3 py-1 text-xs font-bold text-[#1E1F23]">
              <Sparkles className="h-3.5 w-3.5 text-[#EA582C]" />
              <span>{siteConfig.instagramHandle} • Privat 1-on-1</span>
            </span>

            <h2
              id="heading-daftar-les"
              className="font-heading mt-4 text-2xl font-bold tracking-tight text-[#1E1F23] sm:text-3xl"
            >
              Daftar Les Privat
            </h2>

            <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#1E1F23] px-3 py-1.5 text-xs font-semibold text-white sm:text-sm">
              <Clock className="h-3.5 w-3.5 text-[#FFE27A]" />
              <span>Rp45.000 / 60 menit • Diskusi jadwal langsung via WhatsApp</span>
            </p>

            <ul className="mt-5 space-y-3 text-sm text-[#1E1F23]/90">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1E1F23]" />
                <span>
                  Sesi privat 60 menit fokus sesuai kebutuhanmu, dari paham
                  konsep dasar hingga drilling soal ujian.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1E1F23]" />
                <span>
                  Mencakup Matematika, Fisika, Kimia SMP–SMA (Kelas 7–12) serta
                  persiapan UTBK Penalaran Kuantitatif &amp; Matematika.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1E1F23]" />
                <span>
                  Bonus akses rekaman sesi, foto coretan catatan, dan ringkasan
                  rumus langsung di platform ini.
                </span>
              </li>
            </ul>
          </div>

          <div className="mt-6 rounded-xl border border-[#1E1F23]/25 bg-white/75 p-3.5 text-xs leading-relaxed text-[#1E1F23]">
            Isi formulir di samping, lalu klik tombol WhatsApp untuk cek slot
            jadwal yang masih tersedia bersama Kak Teo.
          </div>
        </div>

        {/* Right Interactive Registration Form */}
        <div className="rounded-2xl border-[1.5px] border-[#1E1F23] bg-white p-5 sm:p-7 lg:col-span-7">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border-[1.5px] border-rose-700 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 sm:text-sm"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Nama & Kelas */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-nama"
                  className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
                >
                  Nama <span className="text-[#EA582C]">*</span>
                </label>
                <input
                  id="reg-nama"
                  type="text"
                  value={nama}
                  onChange={(e) => {
                    setNama(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Nama lengkap / panggilan"
                  className="input-interactive w-full rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="reg-kelas"
                  className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
                >
                  Kelas <span className="text-[#EA582C]">*</span>
                </label>
                <select
                  id="reg-kelas"
                  value={kelas}
                  onChange={(e) => {
                    setKelas(e.target.value);
                    if (error) setError(null);
                  }}
                  className="input-interactive w-full cursor-pointer rounded-xl border-[1.5px] border-[#1E1F23] bg-[#FAF8F3] px-3.5 py-2.5 text-sm font-medium text-[#1E1F23] focus:bg-white focus:outline-none"
                  required
                >
                  <option value="">Pilih kelas...</option>
                  {CLASS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mapel Multi-Checkbox */}
            <fieldset>
              <legend className="mb-2 block text-xs font-bold text-[#1E1F23]">
                Mapel (boleh pilih lebih dari satu){" "}
                <span className="text-[#EA582C]">*</span>
              </legend>

              <div className="flex flex-wrap gap-2">
                {MAPEL_OPTIONS.map((subject) => {
                  const checked = selectedMapel.includes(subject);
                  return (
                    <label
                      key={subject}
                      className={`btn-interactive inline-flex cursor-pointer items-center gap-2 rounded-xl border-[1.5px] px-3.5 py-2 text-xs font-semibold sm:text-sm ${
                        checked
                          ? "border-[#1E1F23] bg-[#DFC8FF] text-[#1E1F23] shadow-xs"
                          : "border-[#1E1F23]/30 bg-[#FAF8F3] text-[#1E1F23] hover:border-[#1E1F23] hover:bg-white"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMapel(subject)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 items-center justify-center rounded border border-[#1E1F23] ${
                          checked
                            ? "bg-[#1E1F23] text-white"
                            : "bg-white text-transparent"
                        }`}
                      >
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{subject}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Topik Opsional */}
            <div>
              <label
                htmlFor="reg-topik"
                className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
              >
                Topik{" "}
                <span className="font-normal text-slate-500">(opsional)</span>
              </label>
              <input
                id="reg-topik"
                type="text"
                value={topik}
                onChange={(e) => setTopik(e.target.value)}
                placeholder="contoh Stoikiometri / Trigonometri / Barisan Deret"
                className="input-interactive w-full rounded-xl border border-[#1E1F23]/30 bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Kebutuhan Sesi Opsional + Quick Chips */}
            <div>
              <label
                htmlFor="reg-kebutuhan"
                className="mb-1.5 block text-xs font-bold text-[#1E1F23]"
              >
                Kebutuhan Sesi{" "}
                <span className="font-normal text-slate-500">(opsional)</span>
              </label>
              <input
                id="reg-kebutuhan"
                type="text"
                value={kebutuhanSesi}
                onChange={(e) => setKebutuhanSesi(e.target.value)}
                placeholder="Tulis kebutuhanmu atau klik pilihan cepat di bawah..."
                className="input-interactive w-full rounded-xl border border-[#1E1F23]/30 bg-[#FAF8F3] px-3.5 py-2.5 text-sm text-[#1E1F23] placeholder:text-slate-400 focus:border-[#1E1F23] focus:bg-white focus:outline-none"
              />

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-slate-500">
                  Pilih cepat:
                </span>
                {SESSION_NEED_CHIPS.map((chip) => {
                  const active = isChipActive(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleChipClick(chip)}
                      aria-pressed={active}
                      className={`btn-interactive cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        active
                          ? "border-[#1E1F23] bg-[#1E1F23] text-white"
                          : "border-[#1E1F23]/25 bg-[#FAF8F3] text-[#1E1F23] hover:border-[#1E1F23] hover:bg-[#C7EEFF]"
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                className="btn-interactive inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#EA582C] px-5 py-3 text-sm font-semibold text-white hover:bg-[#D8491E]"
              >
                <MessageCircle className="h-4.5 w-4.5" />
                <span>Lanjut Diskusi Jadwal di WhatsApp</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
