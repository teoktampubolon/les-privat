-- =============================================================================
-- StudyLah — Skema Database Supabase (Versi 1 + Fondasi Versi 2)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- =============================================================================

create extension if not exists "pgcrypto";

-- =============================================================================
-- 1. FONDASI VERSI 2: PROFIL PENGGUNA (MURID & GURU)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null default 'student' check (role in ('teacher', 'student')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper role untuk policy Versi 2 (saat login diaktifkan)
create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'teacher'
  );
$$;

-- =============================================================================
-- 2. VERSI 1: MATA PELAJARAN, TOPIK, DAN MATERI
-- =============================================================================
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('fisika', 'matematika', 'kimia')),
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  slug text not null,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (subject_id, slug)
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  title text not null,
  summary text not null default '',
  youtube_url text,
  youtube_id text,
  -- Array objek JSON: [{"path": "...", "url": "...", "caption": "..."}]
  note_images jsonb not null default '[]'::jsonb,
  duration_label text,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  -- Siap untuk Versi 2 (pembuat materi / guru)
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_topics_subject_id on public.topics(subject_id);
create index if not exists idx_materials_subject_id on public.materials(subject_id);
create index if not exists idx_materials_topic_id on public.materials(topic_id);
create index if not exists idx_materials_created_at on public.materials(created_at desc);

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_materials_updated_at on public.materials;
create trigger trg_materials_updated_at
  before update on public.materials
  for each row execute function public.set_updated_at();

-- =============================================================================
-- 3. FONDASI VERSI 2: KUIS, SOAL LATIHAN & RIWAYAT NILAI MURID
-- =============================================================================
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  material_id uuid references public.materials(id) on delete set null,
  title text not null,
  description text not null default '',
  is_published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  correct_option_index integer not null check (correct_option_index >= 0),
  explanation text not null default '',
  points integer not null default 10,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  score numeric(6,2) not null default 0,
  max_score numeric(6,2) not null default 0,
  answers jsonb not null default '{}'::jsonb,
  completed_at timestamptz not null default now()
);

create index if not exists idx_quizzes_subject_id on public.quizzes(subject_id);
create index if not exists idx_quiz_questions_quiz_id on public.quiz_questions(quiz_id);
create index if not exists idx_quiz_attempts_student_id on public.quiz_attempts(student_id);
create index if not exists idx_quiz_attempts_quiz_id on public.quiz_attempts(quiz_id);

-- =============================================================================
-- 4. HAK AKSES TABEL (GRANT) & ROW LEVEL SECURITY (RLS)
-- =============================================================================
-- PostgreSQL memerlukan GRANT selain RLS policy agar role anon/authenticated
-- dapat mengakses tabel melalui API Supabase.
grant usage on schema public to anon, authenticated;

grant select on public.subjects to anon, authenticated;
grant select, insert, update, delete on public.topics to anon, authenticated;
grant select, insert, update, delete on public.materials to anon, authenticated;

-- Fondasi V2 (dikunci untuk pengguna login/authenticated saat V2 aktif)
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.quizzes to authenticated;
grant select, insert, update, delete on public.quiz_questions to authenticated;
grant select, insert on public.quiz_attempts to authenticated;

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.materials enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;

-- Subjects: publik dapat membaca
drop policy if exists "subjects_public_read" on public.subjects;
create policy "subjects_public_read"
  on public.subjects for select
  using (true);

-- Topics: Versi 1 tanpa login (CRUD dibuka untuk admin V1)
-- V2 TODO: Ganti policy insert/update/delete agar memakai public.is_teacher()
drop policy if exists "topics_v1_read" on public.topics;
create policy "topics_v1_read"
  on public.topics for select
  using (true);

drop policy if exists "topics_v1_insert" on public.topics;
create policy "topics_v1_insert"
  on public.topics for insert
  with check (true);

drop policy if exists "topics_v1_update" on public.topics;
create policy "topics_v1_update"
  on public.topics for update
  using (true)
  with check (true);

drop policy if exists "topics_v1_delete" on public.topics;
create policy "topics_v1_delete"
  on public.topics for delete
  using (true);

-- Materials: Versi 1 tanpa login (CRUD dibuka untuk admin V1)
-- V2 TODO: Batasi insert/update/delete ke public.is_teacher()
drop policy if exists "materials_v1_read" on public.materials;
create policy "materials_v1_read"
  on public.materials for select
  using (true);

drop policy if exists "materials_v1_insert" on public.materials;
create policy "materials_v1_insert"
  on public.materials for insert
  with check (true);

drop policy if exists "materials_v1_update" on public.materials;
create policy "materials_v1_update"
  on public.materials for update
  using (true)
  with check (true);

drop policy if exists "materials_v1_delete" on public.materials;
create policy "materials_v1_delete"
  on public.materials for delete
  using (true);

-- Profiles (Versi 2): pengguna hanya melihat/ubah profil sendiri, guru melihat semua
drop policy if exists "profiles_self_or_teacher_read" on public.profiles;
create policy "profiles_self_or_teacher_read"
  on public.profiles for select
  using (auth.uid() = id or public.is_teacher());

drop policy if exists "profiles_self_update" on public.profiles;
create policy "profiles_self_update"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Quizzes & Questions (Versi 2): hanya baca yang sudah dipublikasikan atau guru
drop policy if exists "quizzes_published_or_teacher_read" on public.quizzes;
create policy "quizzes_published_or_teacher_read"
  on public.quizzes for select
  using (is_published = true or public.is_teacher());

drop policy if exists "quizzes_teacher_write" on public.quizzes;
create policy "quizzes_teacher_write"
  on public.quizzes for all
  using (public.is_teacher())
  with check (public.is_teacher());

drop policy if exists "quiz_questions_read" on public.quiz_questions;
create policy "quiz_questions_read"
  on public.quiz_questions for select
  using (
    public.is_teacher()
    or exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.is_published = true
    )
  );

drop policy if exists "quiz_questions_teacher_write" on public.quiz_questions;
create policy "quiz_questions_teacher_write"
  on public.quiz_questions for all
  using (public.is_teacher())
  with check (public.is_teacher());

-- Quiz Attempts (Versi 2): murid hanya akses miliknya, guru akses semua
drop policy if exists "quiz_attempts_student_or_teacher_read" on public.quiz_attempts;
create policy "quiz_attempts_student_or_teacher_read"
  on public.quiz_attempts for select
  using (auth.uid() = student_id or public.is_teacher());

drop policy if exists "quiz_attempts_student_insert" on public.quiz_attempts;
create policy "quiz_attempts_student_insert"
  on public.quiz_attempts for insert
  with check (auth.uid() = student_id);

-- =============================================================================
-- 5. SUPABASE STORAGE BUCKET UNTUK FOTO CORETAN / CATATAN
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('material-notes', 'material-notes', true)
on conflict (id) do update set public = true;

drop policy if exists "material_notes_public_read" on storage.objects;
create policy "material_notes_public_read"
  on storage.objects for select
  using (bucket_id = 'material-notes');

-- Versi 1: izinkan upload/update/hapus dari halaman Admin tanpa login
-- V2 TODO: tambahkan syarat public.is_teacher()
drop policy if exists "material_notes_v1_insert" on storage.objects;
create policy "material_notes_v1_insert"
  on storage.objects for insert
  with check (bucket_id = 'material-notes');

drop policy if exists "material_notes_v1_update" on storage.objects;
create policy "material_notes_v1_update"
  on storage.objects for update
  using (bucket_id = 'material-notes')
  with check (bucket_id = 'material-notes');

drop policy if exists "material_notes_v1_delete" on storage.objects;
create policy "material_notes_v1_delete"
  on storage.objects for delete
  using (bucket_id = 'material-notes');
