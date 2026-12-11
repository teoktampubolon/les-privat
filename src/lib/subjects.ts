export type SubjectSlug = "fisika" | "matematika" | "kimia";

export interface SubjectMeta {
  slug: SubjectSlug;
  name: string;
  subtitle: string;
  shortDesc: string;
  sampleTopics: string[];
  cardBg: string;
  pillBg: string;
  pillText: string;
  barFill: string;
}

export const SUBJECTS: SubjectMeta[] = [
  {
    slug: "fisika",
    name: "Fisika",
    subtitle: "Mekanika, Gelombang & Listrik",
    shortDesc:
      "Pahami fenomena alam dari kinematika, dinamika, termodinamika, hingga listrik magnet dengan penurunan rumus yang runtut.",
    sampleTopics: ["Kinematika", "Hukum Newton", "Listrik Dinamis", "Gelombang"],
    cardBg: "bg-[#FFE27A]",
    pillBg: "bg-[#1E1F23]",
    pillText: "text-white",
    barFill: "w-4/5 bg-[#1E1F23]",
  },
  {
    slug: "matematika",
    name: "Matematika",
    subtitle: "Aljabar, Trigonometri & Kalkulus",
    shortDesc:
      "Bangun intuisi aljabar, fungsi, trigonometri, dan kalkulus melalui langkah penyelesaian bertahap yang rapi dan sistematis.",
    sampleTopics: ["Aljabar", "Trigonometri", "Limit & Turunan", "Integral"],
    cardBg: "bg-[#DFC8FF]",
    pillBg: "bg-[#FFE27A] border border-[#1E1F23]",
    pillText: "text-[#1E1F23]",
    barFill: "w-3/4 bg-[#1E1F23]",
  },
  {
    slug: "kimia",
    name: "Kimia",
    subtitle: "Stoikiometri, Reaksi & Kesetimbangan",
    shortDesc:
      "Kuasai stoikiometri, struktur atom, termokimia, dan kesetimbangan lengkap dengan persamaan reaksi yang jelas.",
    sampleTopics: ["Stoikiometri", "Termokimia", "Laju Reaksi", "Asam Basa"],
    cardBg: "bg-[#C7EEFF]",
    pillBg: "bg-[#DFC8FF] border border-[#1E1F23]",
    pillText: "text-[#1E1F23]",
    barFill: "w-2/3 bg-[#1E1F23]",
  },
];

export function getSubjectBySlug(slug: string): SubjectMeta | undefined {
  return SUBJECTS.find((subject) => subject.slug === slug);
}
