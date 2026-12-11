-- =============================================================================
-- StudyLah — Migrasi Autentikasi Guru & Penguncian RLS (Teacher-Only Admin)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Trigger otomatis membuat profil saat user baru dibuat di Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), 'Pengguna'),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Perketat hak akses SQL (GRANT) — publik (anon) hanya bisa membaca
revoke insert, update, delete on public.topics from anon;
revoke insert, update, delete on public.materials from anon;

grant select on public.subjects to anon, authenticated;
grant select on public.topics to anon, authenticated;
grant select on public.materials to anon, authenticated;

grant insert, update, delete on public.topics to authenticated;
grant insert, update, delete on public.materials to authenticated;
grant select, insert, update on public.profiles to authenticated;

-- 3. Ganti RLS Topics agar hanya Guru (role = 'teacher') yang bisa tulis/ubah/hapus
drop policy if exists "topics_v1_read" on public.topics;
drop policy if exists "topics_v1_insert" on public.topics;
drop policy if exists "topics_v1_update" on public.topics;
drop policy if exists "topics_v1_delete" on public.topics;

drop policy if exists "topics_public_read" on public.topics;
create policy "topics_public_read"
  on public.topics for select
  using (true);

drop policy if exists "topics_teacher_insert" on public.topics;
create policy "topics_teacher_insert"
  on public.topics for insert
  with check (public.is_teacher());

drop policy if exists "topics_teacher_update" on public.topics;
create policy "topics_teacher_update"
  on public.topics for update
  using (public.is_teacher())
  with check (public.is_teacher());

drop policy if exists "topics_teacher_delete" on public.topics;
create policy "topics_teacher_delete"
  on public.topics for delete
  using (public.is_teacher());

-- 4. Ganti RLS Materials: publik hanya baca materi terbit; guru bebas kelola semua
drop policy if exists "materials_v1_read" on public.materials;
drop policy if exists "materials_v1_insert" on public.materials;
drop policy if exists "materials_v1_update" on public.materials;
drop policy if exists "materials_v1_delete" on public.materials;

drop policy if exists "materials_public_or_teacher_read" on public.materials;
create policy "materials_public_or_teacher_read"
  on public.materials for select
  using (is_published = true or public.is_teacher());

drop policy if exists "materials_teacher_insert" on public.materials;
create policy "materials_teacher_insert"
  on public.materials for insert
  with check (public.is_teacher());

drop policy if exists "materials_teacher_update" on public.materials;
create policy "materials_teacher_update"
  on public.materials for update
  using (public.is_teacher())
  with check (public.is_teacher());

drop policy if exists "materials_teacher_delete" on public.materials;
create policy "materials_teacher_delete"
  on public.materials for delete
  using (public.is_teacher());

-- 5. Perketat Storage bucket 'material-notes': publik hanya lihat; guru bisa upload/hapus
drop policy if exists "material_notes_v1_insert" on storage.objects;
drop policy if exists "material_notes_v1_update" on storage.objects;
drop policy if exists "material_notes_v1_delete" on storage.objects;

drop policy if exists "material_notes_public_read" on storage.objects;
create policy "material_notes_public_read"
  on storage.objects for select
  using (bucket_id = 'material-notes');

drop policy if exists "material_notes_teacher_insert" on storage.objects;
create policy "material_notes_teacher_insert"
  on storage.objects for insert
  with check (bucket_id = 'material-notes' and public.is_teacher());

drop policy if exists "material_notes_teacher_update" on storage.objects;
create policy "material_notes_teacher_update"
  on storage.objects for update
  using (bucket_id = 'material-notes' and public.is_teacher())
  with check (bucket_id = 'material-notes' and public.is_teacher());

drop policy if exists "material_notes_teacher_delete" on storage.objects;
create policy "material_notes_teacher_delete"
  on storage.objects for delete
  using (bucket_id = 'material-notes' and public.is_teacher());

-- =============================================================================
-- 6. PROMOSIKAN AKUN GURU ANDA
-- Setelah Anda membuat akun di Authentication -> Users -> Add user,
-- ganti 'email-guru@contoh.com' di bawah ini dengan email Anda lalu jalankan:
--
-- insert into public.profiles (id, full_name, role)
-- select id, coalesce(raw_user_meta_data ->> 'full_name', 'Guru StudyLah'), 'teacher'
-- from auth.users
-- where email = 'email-guru@contoh.com'
-- on conflict (id) do update set role = 'teacher';
-- =============================================================================
