import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  DbMaterial,
  DbQuiz,
  DbQuizQuestion,
  DbSubject,
  DbTopic,
  QuizWithRelations,
} from "@/types/database";

function normalizeOptions(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => String(item ?? ""));
}

function mapQuizRow(
  row: Record<string, unknown>,
  subjectsById: Map<string, DbSubject>,
  topicsById: Map<string, DbTopic>,
  materialsById: Map<string, Pick<DbMaterial, "id" | "title">>,
  questionCounts: Map<string, number>
): QuizWithRelations {
  const id = String(row.id);
  const subjectId = String(row.subject_id ?? "");
  const topicId = row.topic_id ? String(row.topic_id) : null;
  const materialId = row.material_id ? String(row.material_id) : null;

  const subject = subjectsById.get(subjectId) ?? null;
  const topic = topicId ? topicsById.get(topicId) ?? null : null;
  const material = materialId ? materialsById.get(materialId) ?? null : null;

  return {
    id,
    subject_id: subjectId,
    topic_id: topicId,
    material_id: materialId,
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    is_published: Boolean(row.is_published ?? false),
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    subject: subject
      ? { id: subject.id, slug: subject.slug, name: subject.name }
      : null,
    topic: topic ? { id: topic.id, slug: topic.slug, name: topic.name } : null,
    material: material
      ? { id: material.id, title: material.title }
      : null,
    question_count: questionCounts.get(id) ?? 0,
  };
}

export async function getPublishedQuizzesData(): Promise<{
  subjects: DbSubject[];
  topics: DbTopic[];
  quizzes: QuizWithRelations[];
  error: string | null;
}> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      subjects: [],
      topics: [],
      quizzes: [],
      error: "Konfigurasi Supabase belum tersedia.",
    };
  }

  const [subjectsRes, topicsRes, materialsRes, quizzesRes, questionsRes] =
    await Promise.all([
      supabase
        .from("subjects")
        .select("*")
        .order("sort_order", { ascending: true }),
      supabase
        .from("topics")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true }),
      supabase.from("materials").select("id, title"),
      supabase
        .from("quizzes")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false }),
      supabase.from("quiz_questions").select("quiz_id"),
    ]);

  const firstError =
    subjectsRes.error ||
    topicsRes.error ||
    quizzesRes.error ||
    questionsRes.error;

  if (firstError) {
    return {
      subjects: [],
      topics: [],
      quizzes: [],
      error: firstError.message,
    };
  }

  const subjects = (subjectsRes.data ?? []) as DbSubject[];
  const topics = (topicsRes.data ?? []) as DbTopic[];
  const subjectsMap = new Map(subjects.map((s) => [s.id, s]));
  const topicsMap = new Map(topics.map((t) => [t.id, t]));
  const materialsMap = new Map(
    ((materialsRes.data ?? []) as Pick<DbMaterial, "id" | "title">[]).map(
      (m) => [m.id, m]
    )
  );

  const questionCounts = new Map<string, number>();
  for (const row of (questionsRes.data ?? []) as { quiz_id: string }[]) {
    questionCounts.set(row.quiz_id, (questionCounts.get(row.quiz_id) ?? 0) + 1);
  }

  const quizzes = ((quizzesRes.data ?? []) as Record<string, unknown>[]).map(
    (row) =>
      mapQuizRow(row, subjectsMap, topicsMap, materialsMap, questionCounts)
  );

  return { subjects, topics, quizzes, error: null };
}

export async function getQuizDetailData(id: string): Promise<{
  quiz: QuizWithRelations | null;
  questions: DbQuizQuestion[];
  error: string | null;
}> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      quiz: null,
      questions: [],
      error: "Konfigurasi Supabase belum tersedia.",
    };
  }

  const { data: rawQuiz, error: quizError } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (quizError) {
    return { quiz: null, questions: [], error: quizError.message };
  }

  if (!rawQuiz) {
    return { quiz: null, questions: [], error: null };
  }

  const q = rawQuiz as DbQuiz;

  const [subjectRes, topicRes, materialRes, questionsRes] = await Promise.all([
    supabase.from("subjects").select("*").eq("id", q.subject_id).maybeSingle(),
    q.topic_id
      ? supabase.from("topics").select("*").eq("id", q.topic_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    q.material_id
      ? supabase
          .from("materials")
          .select("id, title")
          .eq("id", q.material_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("quiz_questions")
      .select("*")
      .eq("quiz_id", q.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
  ]);

  if (questionsRes.error) {
    return { quiz: null, questions: [], error: questionsRes.error.message };
  }

  const questions: DbQuizQuestion[] = (
    (questionsRes.data ?? []) as Record<string, unknown>[]
  ).map((row) => ({
    id: String(row.id),
    quiz_id: String(row.quiz_id),
    question_text: String(row.question_text ?? ""),
    options: normalizeOptions(row.options),
    correct_option_index: Number(row.correct_option_index ?? 0),
    explanation: String(row.explanation ?? ""),
    points: Number(row.points ?? 10),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at ?? ""),
  }));

  const subject = subjectRes.data as DbSubject | null;
  const topic = topicRes.data as DbTopic | null;
  const material = materialRes.data as Pick<DbMaterial, "id" | "title"> | null;

  const quiz: QuizWithRelations = {
    ...q,
    subject: subject
      ? { id: subject.id, slug: subject.slug, name: subject.name }
      : null,
    topic: topic ? { id: topic.id, slug: topic.slug, name: topic.name } : null,
    material: material
      ? { id: material.id, title: material.title }
      : null,
    question_count: questions.length,
  };

  return { quiz, questions, error: null };
}

export async function getQuizzesForMaterial(
  materialId: string,
  topicId: string | null
): Promise<Pick<DbQuiz, "id" | "title" | "description">[]> {
  const supabase = createSupabaseServerClient();
  if (!supabase) return [];

  let query = supabase
    .from("quizzes")
    .select("id, title, description")
    .eq("is_published", true);

  if (topicId) {
    query = query.or(
      `material_id.eq.${materialId},and(material_id.is.null,topic_id.eq.${topicId})`
    );
  } else {
    query = query.eq("material_id", materialId);
  }

  const { data, error } = await query.order("created_at", {
    ascending: false,
  });

  if (error || !data) return [];
  return data as Pick<DbQuiz, "id" | "title" | "description">[];
}
