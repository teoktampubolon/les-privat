import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  DbMaterial,
  DbSubject,
  DbTopic,
  MaterialWithRelations,
  NoteImage,
} from "@/types/database";

export function normalizeNoteImages(raw: unknown): NoteImage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null && typeof (item as Record<string, unknown>).url === "string"
    )
    .map((item) => ({
      path: typeof item.path === "string" ? item.path : "",
      url: String(item.url),
      caption: typeof item.caption === "string" ? item.caption : undefined,
    }));
}

function mapMaterialRow(
  row: Record<string, unknown>,
  subjectsById: Map<string, DbSubject>,
  topicsById: Map<string, DbTopic>
): MaterialWithRelations {
  const subjectId = String(row.subject_id ?? "");
  const topicId = row.topic_id ? String(row.topic_id) : null;
  const subject = subjectsById.get(subjectId) ?? null;
  const topic = topicId ? topicsById.get(topicId) ?? null : null;

  return {
    id: String(row.id),
    subject_id: subjectId,
    topic_id: topicId,
    title: String(row.title ?? ""),
    summary: String(row.summary ?? ""),
    youtube_url: row.youtube_url ? String(row.youtube_url) : null,
    youtube_id: row.youtube_id ? String(row.youtube_id) : null,
    note_images: normalizeNoteImages(row.note_images),
    duration_label: row.duration_label ? String(row.duration_label) : null,
    is_published: Boolean(row.is_published ?? true),
    sort_order: Number(row.sort_order ?? 0),
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    subject: subject
      ? { id: subject.id, slug: subject.slug, name: subject.name }
      : null,
    topic: topic ? { id: topic.id, slug: topic.slug, name: topic.name } : null,
  };
}

export async function getSubjectPageData(slug: string): Promise<{
  subject: DbSubject | null;
  topics: DbTopic[];
  materials: MaterialWithRelations[];
  error: string | null;
}> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      subject: null,
      topics: [],
      materials: [],
      error: "Konfigurasi Supabase belum tersedia.",
    };
  }

  const { data: subjectData, error: subjectError } = await supabase
    .from("subjects")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (subjectError) {
    return {
      subject: null,
      topics: [],
      materials: [],
      error: subjectError.message,
    };
  }

  if (!subjectData) {
    return { subject: null, topics: [], materials: [], error: null };
  }

  const subject = subjectData as DbSubject;

  const [topicsRes, materialsRes] = await Promise.all([
    supabase
      .from("topics")
      .select("*")
      .eq("subject_id", subject.id)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("materials")
      .select("*")
      .eq("subject_id", subject.id)
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
  ]);

  if (topicsRes.error || materialsRes.error) {
    return {
      subject,
      topics: [],
      materials: [],
      error: topicsRes.error?.message || materialsRes.error?.message || "Gagal memuat materi.",
    };
  }

  const topics = (topicsRes.data ?? []) as DbTopic[];
  const subjectsMap = new Map([[subject.id, subject]]);
  const topicsMap = new Map(topics.map((t) => [t.id, t]));

  const materials = ((materialsRes.data ?? []) as Record<string, unknown>[]).map(
    (row) => mapMaterialRow(row, subjectsMap, topicsMap)
  );

  return { subject, topics, materials, error: null };
}

export async function getMaterialDetailData(id: string): Promise<{
  material: MaterialWithRelations | null;
  siblingTopics: DbTopic[];
  siblingMaterials: MaterialWithRelations[];
  error: string | null;
}> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      material: null,
      siblingTopics: [],
      siblingMaterials: [],
      error: "Konfigurasi Supabase belum tersedia.",
    };
  }

  const { data: rawMaterial, error: matError } = await supabase
    .from("materials")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (matError) {
    return {
      material: null,
      siblingTopics: [],
      siblingMaterials: [],
      error: matError.message,
    };
  }

  if (!rawMaterial) {
    return {
      material: null,
      siblingTopics: [],
      siblingMaterials: [],
      error: null,
    };
  }

  const mat = rawMaterial as DbMaterial;

  const [subjectRes, topicsRes, siblingsRes] = await Promise.all([
    supabase.from("subjects").select("*").eq("id", mat.subject_id).maybeSingle(),
    supabase
      .from("topics")
      .select("*")
      .eq("subject_id", mat.subject_id)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("materials")
      .select("*")
      .eq("subject_id", mat.subject_id)
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
  ]);

  const subject = subjectRes.data as DbSubject | null;
  const topics = (topicsRes.data ?? []) as DbTopic[];

  const subjectsMap = new Map(subject ? [[subject.id, subject]] : []);
  const topicsMap = new Map(topics.map((t) => [t.id, t]));

  const material = mapMaterialRow(
    rawMaterial as Record<string, unknown>,
    subjectsMap,
    topicsMap
  );
  const siblingMaterials = (
    (siblingsRes.data ?? []) as Record<string, unknown>[]
  ).map((row) => mapMaterialRow(row, subjectsMap, topicsMap));

  return {
    material,
    siblingTopics: topics,
    siblingMaterials,
    error: null,
  };
}

export async function getSearchPageData(): Promise<{
  subjects: DbSubject[];
  topics: DbTopic[];
  materials: MaterialWithRelations[];
  error: string | null;
}> {
  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return {
      subjects: [],
      topics: [],
      materials: [],
      error: "Konfigurasi Supabase belum tersedia.",
    };
  }

  const [subjectsRes, topicsRes, materialsRes] = await Promise.all([
    supabase
      .from("subjects")
      .select("*")
      .order("sort_order", { ascending: true }),
    supabase
      .from("topics")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("materials")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
  ]);

  const firstError =
    subjectsRes.error || topicsRes.error || materialsRes.error;
  if (firstError) {
    return {
      subjects: [],
      topics: [],
      materials: [],
      error: firstError.message,
    };
  }

  const subjects = (subjectsRes.data ?? []) as DbSubject[];
  const topics = (topicsRes.data ?? []) as DbTopic[];
  const subjectsMap = new Map(subjects.map((s) => [s.id, s]));
  const topicsMap = new Map(topics.map((t) => [t.id, t]));

  const materials = ((materialsRes.data ?? []) as Record<string, unknown>[]).map(
    (row) => mapMaterialRow(row, subjectsMap, topicsMap)
  );

  return { subjects, topics, materials, error: null };
}
