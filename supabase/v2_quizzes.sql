-- =============================================================================
-- StudyLah — Migrasi Latihan Soal & Kuis Otomatis (Tanpa Login Murid)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Sesuaikan tabel quiz_attempts agar murid bisa mengerjakan tanpa login
-- (tetap kompatibel dengan student_id jika nanti login murid ditambahkan)
alter table public.quiz_attempts
  alter column student_id drop not null;

alter table public.quiz_attempts
  add column if not exists student_name text not null default 'Anonim';

alter table public.quiz_attempts
  add column if not exists percentage numeric(5,2) not null default 0;

create index if not exists idx_quiz_attempts_completed_at
  on public.quiz_attempts(completed_at desc);

-- Trigger updated_at pada tabel quizzes
drop trigger if exists trg_quizzes_updated_at on public.quizzes;
create trigger trg_quizzes_updated_at
  before update on public.quizzes
  for each row execute function public.set_updated_at();

-- 2. Hak akses tabel (GRANT)
grant select on public.quizzes, public.quiz_questions to anon, authenticated;
grant insert, update, delete on public.quizzes, public.quiz_questions to authenticated;

grant insert on public.quiz_attempts to anon, authenticated;
grant select, delete on public.quiz_attempts to authenticated;

-- 3. Row Level Security (RLS)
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

drop policy if exists "quiz_attempts_student_or_teacher_read" on public.quiz_attempts;
drop policy if exists "quiz_attempts_student_insert" on public.quiz_attempts;
drop policy if exists "quiz_attempts_public_insert" on public.quiz_attempts;
drop policy if exists "quiz_attempts_teacher_or_owner_read" on public.quiz_attempts;
drop policy if exists "quiz_attempts_teacher_delete" on public.quiz_attempts;

create policy "quiz_attempts_public_insert"
  on public.quiz_attempts for insert
  with check (
    length(trim(student_name)) > 0
    and exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.is_published = true
    )
  );

create policy "quiz_attempts_teacher_or_owner_read"
  on public.quiz_attempts for select
  using (
    public.is_teacher()
    or (auth.uid() is not null and auth.uid() = student_id)
  );

create policy "quiz_attempts_teacher_delete"
  on public.quiz_attempts for delete
  using (public.is_teacher());

-- 4. Data Contoh 3 Kuis Awal (hanya disisipkan jika tabel quizzes masih kosong)
do $$
declare
  v_fisika_id uuid;
  v_mat_id uuid;
  v_kimia_id uuid;
  v_topic_glbb uuid;
  v_topic_turunan uuid;
  v_topic_mol uuid;
  v_quiz_fisika uuid;
  v_quiz_mat uuid;
  v_quiz_kimia uuid;
begin
  if exists (select 1 from public.quizzes limit 1) then
    return;
  end if;

  select id into v_fisika_id from public.subjects where slug = 'fisika' limit 1;
  select id into v_mat_id from public.subjects where slug = 'matematika' limit 1;
  select id into v_kimia_id from public.subjects where slug = 'kimia' limit 1;

  select id into v_topic_glbb from public.topics where subject_id = v_fisika_id and slug = 'kinematika' limit 1;
  select id into v_topic_turunan from public.topics where subject_id = v_mat_id and slug = 'turunan-kalkulus' limit 1;
  select id into v_topic_mol from public.topics where subject_id = v_kimia_id and slug = 'stoikiometri' limit 1;

  -- Kuis 1: Fisika GLBB
  if v_fisika_id is not null then
    insert into public.quizzes (subject_id, topic_id, title, description, is_published)
    values (
      v_fisika_id,
      v_topic_glbb,
      'Latihan Cepat: Kinematika & GLBB',
      'Uji pemahaman tentang percepatan konstan, grafik v-t, dan gerak jatuh bebas.',
      true
    )
    returning id into v_quiz_fisika;

    insert into public.quiz_questions (quiz_id, question_text, options, correct_option_index, explanation, points, sort_order)
    values
      (
        v_quiz_fisika,
        'Sebuah mobil bergerak dari keadaan diam dengan percepatan tetap $a = 2\text{ m/s}^2$. Berapa kecepatan mobil setelah $t = 6\text{ s}$?',
        jsonb_build_array('$8\text{ m/s}$', '$12\text{ m/s}$', '$24\text{ m/s}$', '$36\text{ m/s}$'),
        1,
        'Gunakan rumus GLBB $v_t = v_0 + a t$. Karena bergerak dari diam ($v_0 = 0$), maka $v_t = 0 + 2 \times 6 = 12\text{ m/s}$.',
        10,
        1
      ),
      (
        v_quiz_fisika,
        'Pada grafik kecepatan terhadap waktu ($v - t$), besaran apakah yang ditunjukkan oleh **luas di bawah kurva**?',
        jsonb_build_array('Percepatan sesaat', 'Gaya total', 'Perpindahan benda', 'Momentum awal'),
        2,
        'Luas di bawah kurva grafik $v - t$ menyatakan perpindahan ($s$), sedangkan kemiringan (gradien) garis menyatakan percepatan ($a$).',
        10,
        2
      ),
      (
        v_quiz_fisika,
        'Benda bergerak dengan kecepatan awal $v_0 = 4\text{ m/s}$ dan percepatan $a = 2\text{ m/s}^2$. Jarak yang ditempuh dalam $t = 5\text{ s}$ adalah...',
        jsonb_build_array('$25\text{ m}$', '$35\text{ m}$', '$45\text{ m}$', '$50\text{ m}$'),
        2,
        'Gunakan $s = v_0 t + \frac{1}{2} a t^2 = (4)(5) + \frac{1}{2}(2)(5^2) = 20 + 25 = 45\text{ m}$.',
        10,
        3
      );
  end if;

  -- Kuis 2: Matematika Turunan
  if v_mat_id is not null then
    insert into public.quizzes (subject_id, topic_id, title, description, is_published)
    values (
      v_mat_id,
      v_topic_turunan,
      'Latihan Dasar: Turunan Fungsi Aljabar',
      'Latihan aturan pangkat, koefisien, dan nilai turunan pertama di suatu titik.',
      true
    )
    returning id into v_quiz_mat;

    insert into public.quiz_questions (quiz_id, question_text, options, correct_option_index, explanation, points, sort_order)
    values
      (
        v_quiz_mat,
        'Diketahui $f(x) = 3x^4 - 5x^2 + 7$. Turunan pertama $f''(x)$ adalah...',
        jsonb_build_array('$12x^3 - 10x$', '$12x^3 - 5x$', '$3x^3 - 10x$', '$12x^3 - 10x + 7$'),
        0,
        'Dengan aturan pangkat $\frac{d}{dx}(ax^n) = a \cdot n x^{n-1}$ dan turunan konstanta $= 0$, diperoleh $f''(x) = 12x^3 - 10x$.',
        10,
        1
      ),
      (
        v_quiz_mat,
        'Jika $g(x) = 2x^3 + 4x - 1$, berapakah nilai $g''(2)$?',
        jsonb_build_array('$16$', '$24$', '$28$', '$32$'),
        2,
        'Cari turunan terlebih dahulu: $g''(x) = 6x^2 + 4$. Substitusikan $x = 2$: $g''(2) = 6(2^2) + 4 = 24 + 4 = 28$.',
        10,
        2
      ),
      (
        v_quiz_mat,
        'Gradien garis singgung kurva $y = x^2 - 6x + 5$ di titik berabsis $x = 4$ adalah...',
        jsonb_build_array('$-2$', '$2$', '$4$', '$8$'),
        1,
        'Gradien garis singgung sama dengan $y''(4)$. Karena $y'' = 2x - 6$, maka $m = 2(4) - 6 = 2$.',
        10,
        3
      );
  end if;

  -- Kuis 3: Kimia Stoikiometri
  if v_kimia_id is not null then
    insert into public.quizzes (subject_id, topic_id, title, description, is_published)
    values (
      v_kimia_id,
      v_topic_mol,
      'Latihan Konsep Mol & Penyetaraan Reaksi',
      'Hitung jumlah mol, massa zat, dan perbandingan koefisien reaksi kimia.',
      true
    )
    returning id into v_quiz_kimia;

    insert into public.quiz_questions (quiz_id, question_text, options, correct_option_index, explanation, points, sort_order)
    values
      (
        v_quiz_kimia,
        'Berapakah jumlah mol dari $18\text{ gram}$ air ($\ce{H2O}$) jika diketahui $M_r\ \ce{H2O} = 18\text{ g/mol}$?',
        jsonb_build_array('$0{,}5\text{ mol}$', '$1\text{ mol}$', '$2\text{ mol}$', '$18\text{ mol}$'),
        1,
        'Gunakan hubungan $n = \frac{m}{M_r} = \frac{18}{18} = 1\text{ mol}$.',
        10,
        1
      ),
      (
        v_quiz_kimia,
        'Pada reaksi setara $\ce{2H2(g) + O2(g) -> 2H2O(l)}$, jika $4\text{ mol}$ gas $\ce{H2}$ habis bereaksi, berapa mol gas $\ce{O2}$ yang diperlukan?',
        jsonb_build_array('$1\text{ mol}$', '$2\text{ mol}$', '$4\text{ mol}$', '$8\text{ mol}$'),
        1,
        'Perbandingan koefisien $\ce{H2} : \ce{O2} = 2 : 1$, sehingga $n_{\ce{O2}} = \frac{1}{2} \times 4\text{ mol} = 2\text{ mol}$.',
        10,
        2
      ),
      (
        v_quiz_kimia,
        'Volume $2\text{ mol}$ gas oksigen ($\ce{O2}$) yang diukur pada keadaan standar (STP, $0^\circ\text{C}$, $1\text{ atm}$) adalah...',
        jsonb_build_array('$11{,}2\text{ L}$', '$22{,}4\text{ L}$', '$44{,}8\text{ L}$', '$67{,}2\text{ L}$'),
        2,
        'Pada kondisi STP, $1\text{ mol}$ gas menempati $22{,}4\text{ L}$. Maka $V = n \times 22{,}4 = 2 \times 22{,}4 = 44{,}8\text{ L}$.',
        10,
        3
      );
  end if;
end $$;
