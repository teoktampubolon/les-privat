-- =============================================================================
-- StudyLah — Data Awal (Seed) untuk Mata Pelajaran, Topik & Contoh Materi
-- Jalankan setelah supabase/schema.sql selesai dijalankan.
-- =============================================================================

insert into public.subjects (slug, name, description, sort_order)
values
  (
    'fisika',
    'Fisika',
    'Pahami fenomena alam dari kinematika, dinamika, termodinamika, hingga listrik magnet dengan penurunan rumus yang runtut.',
    1
  ),
  (
    'matematika',
    'Matematika',
    'Bangun intuisi aljabar, fungsi, trigonometri, dan kalkulus melalui langkah penyelesaian bertahap yang rapi dan sistematis.',
    2
  ),
  (
    'kimia',
    'Kimia',
    'Kuasai stoikiometri, struktur atom, termokimia, dan kesetimbangan lengkap dengan persamaan reaksi yang jelas.',
    3
  )
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;

-- Topik per Mata Pelajaran
with s as (select id, slug from public.subjects)
insert into public.topics (subject_id, slug, name, description, sort_order)
values
  ((select id from s where slug = 'fisika'), 'kinematika', 'Kinematika & GLBB', 'Gerak lurus beraturan, gerak berubah beraturan, dan gerak parabola.', 1),
  ((select id from s where slug = 'fisika'), 'dinamika-newton', 'Hukum Newton', 'Gaya normal, gaya gesek, dan diagram benda bebas.', 2),
  ((select id from s where slug = 'fisika'), 'listrik-dinamis', 'Listrik Dinamis', 'Hukum Ohm, rangkaian seri-paralel, dan Hukum Kirchhoff.', 3),

  ((select id from s where slug = 'matematika'), 'aljabar-kuadrat', 'Fungsi & Persamaan Kuadrat', 'Akar persamaan kuadrat, diskriminan, dan grafik parabola.', 1),
  ((select id from s where slug = 'matematika'), 'trigonometri', 'Trigonometri', 'Identitas dasar, sudut istimewa, dan aturan sinus-kosinus.', 2),
  ((select id from s where slug = 'matematika'), 'turunan-kalkulus', 'Limit & Turunan', 'Konsep turunan fungsi aljabar dan aplikasi gradien.', 3),

  ((select id from s where slug = 'kimia'), 'stoikiometri', 'Stoikiometri & Konsep Mol', 'Massa molar, penyetaraan reaksi, dan pereaksi pembatas.', 1),
  ((select id from s where slug = 'kimia'), 'termokimia', 'Termokimia', 'Reaksi eksoterm-endoterm, entalpi pembentukan, dan Hukum Hess.', 2),
  ((select id from s where slug = 'kimia'), 'kesetimbangan', 'Kesetimbangan Kimia', 'Tetapan kesetimbangan Kc, Kp, dan pergeseran Le Chatelier.', 3)
on conflict (subject_id, slug) do nothing;

-- Contoh Materi Awal (hanya disisipkan jika tabel materials masih kosong)
insert into public.materials (subject_id, topic_id, title, summary, youtube_url, youtube_id, duration_label, sort_order)
select
  s.id,
  t.id,
  v.title,
  v.summary,
  v.youtube_url,
  v.youtube_id,
  v.duration_label,
  v.sort_order
from (
  values
    (
      'fisika',
      'kinematika',
      'Memahami Gerak Lurus Berubah Beraturan (GLBB) & Grafik v-t',
      E'### Ringkasan Konsep GLBB\n\nPada gerak lurus dengan percepatan konstan $a$, kecepatan berubah secara linear terhadap waktu.\n\n**Tiga Rumus Utama GLBB:**\n\n$$v_t = v_0 + a t$$\n\n$$s = v_0 t + \\frac{1}{2} a t^2$$\n\n$$v_t^2 = v_0^2 + 2 a s$$\n\n**Tips Membaca Grafik:**\n- **Kemiringan (gradien)** grafik $v - t$ menunjukkan percepatan $a$.\n- **Luas di bawah kurva** grafik $v - t$ menunjukkan perpindahan $s$.',
      'https://www.youtube.com/watch?v=ZM8ECpBuQYE',
      'ZM8ECpBuQYE',
      '18 mnt',
      1
    ),
    (
      'matematika',
      'turunan-kalkulus',
      'Konsep Dasar Turunan Fungsi Aljabar & Aturan Pangkat',
      E'### Ringkasan Turunan Dasar\n\nTurunan pertama fungsi $f(x)$ menyatakan laju perubahan sesaat atau gradien garis singgung kurva di titik tersebut.\n\n**Definisi Limit:**\n\n$$f''(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}$$\n\n**Aturan Pangkat (Power Rule):**\n\nJika $f(x) = a x^n$, maka:\n\n$$f''(x) = a \\cdot n x^{n-1}$$\n\n**Contoh Cepat:**\nUntuk $f(x) = 3x^4 - 5x^2 + 7$, diperoleh $f''(x) = 12x^3 - 10x$.',
      'https://www.youtube.com/watch?v=9vKqVkMQHKk',
      '9vKqVkMQHKk',
      '22 mnt',
      1
    ),
    (
      'kimia',
      'stoikiometri',
      'Konsep Mol, Massa Molar, dan Penyetaraan Reaksi Kimia',
      E'### Ringkasan Stoikiometri\n\nSatu mol zat mengandung sebanyak bilangan Avogadro partikel ($N_A = 6{,}02 \\times 10^{23}$).\n\n**Hubungan Mol:**\n\n$$n = \\frac{m}{M_r} = \\frac{N}{N_A} = \\frac{V_{\\text{STP}}}{22{,}4}$$\n\n**Contoh Penyetaraan Reaksi Pembakaran Hidrogen:**\n\n$$\\ce{2H2(g) + O2(g) -> 2H2O(l)}$$\n\nPerbandingan koefisien reaksi setara menunjukkan perbandingan jumlah mol zat yang bereaksi dan terbentuk.',
      'https://www.youtube.com/watch?v=UL1jmJaUkaQ',
      'UL1jmJaUkaQ',
      '20 mnt',
      1
    )
) as v(subject_slug, topic_slug, title, summary, youtube_url, youtube_id, duration_label, sort_order)
join public.subjects s on s.slug = v.subject_slug
join public.topics t on t.subject_id = s.id and t.slug = v.topic_slug
where not exists (select 1 from public.materials limit 1);
