import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { NoteImage } from "@/types/database";

export const MATERIAL_NOTES_BUCKET = "material-notes";

export async function uploadNoteImage(
  file: File,
  subjectSlug: string,
  caption?: string
): Promise<NoteImage> {
  const supabase = getSupabaseBrowserClient();
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeExt = ext.replace(/[^a-z0-9]/g, "") || "jpg";
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const path = `${subjectSlug}/${uniqueName}`;

  const { error } = await supabase.storage
    .from(MATERIAL_NOTES_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(`Gagal mengunggah gambar: ${error.message}`);
  }

  const { data } = supabase.storage
    .from(MATERIAL_NOTES_BUCKET)
    .getPublicUrl(path);

  return {
    path,
    url: data.publicUrl,
    caption: caption?.trim() || undefined,
  };
}

export async function deleteNoteImage(path: string): Promise<void> {
  if (!path) return;
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.storage
    .from(MATERIAL_NOTES_BUCKET)
    .remove([path]);

  if (error) {
    throw new Error(`Gagal menghapus gambar: ${error.message}`);
  }
}
