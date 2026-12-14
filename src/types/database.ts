import type { SubjectSlug } from "@/lib/subjects";

export interface NoteImage {
  path: string;
  url: string;
  caption?: string;
}

export interface DbSubject {
  id: string;
  slug: SubjectSlug;
  name: string;
  description: string;
  sort_order: number;
  created_at: string;
}

export interface DbTopic {
  id: string;
  subject_id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  created_at: string;
}

export interface DbMaterial {
  id: string;
  subject_id: string;
  topic_id: string | null;
  title: string;
  summary: string;
  youtube_url: string | null;
  youtube_id: string | null;
  note_images: NoteImage[];
  duration_label: string | null;
  is_published: boolean;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MaterialWithRelations extends DbMaterial {
  subject: Pick<DbSubject, "id" | "slug" | "name"> | null;
  topic: Pick<DbTopic, "id" | "slug" | "name"> | null;
}

// =============================================================================
// Fondasi Tipe Data Versi 2 (Siap digunakan saat fitur login & kuis aktif)
// =============================================================================
export type UserRole = "teacher" | "student";

export interface DbProfile {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbQuiz {
  id: string;
  subject_id: string;
  topic_id: string | null;
  material_id: string | null;
  title: string;
  description: string;
  is_published: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbQuizQuestion {
  id: string;
  quiz_id: string;
  question_text: string;
  options: string[];
  correct_option_index: number;
  explanation: string;
  points: number;
  sort_order: number;
  created_at: string;
}

export interface QuizWithRelations extends DbQuiz {
  subject: Pick<DbSubject, "id" | "slug" | "name"> | null;
  topic: Pick<DbTopic, "id" | "slug" | "name"> | null;
  material: Pick<DbMaterial, "id" | "title"> | null;
  question_count: number;
}

export interface DbQuizAttempt {
  id: string;
  quiz_id: string;
  student_id: string | null;
  student_name: string;
  score: number;
  max_score: number;
  percentage: number;
  answers: Record<string, number>;
  completed_at: string;
}
