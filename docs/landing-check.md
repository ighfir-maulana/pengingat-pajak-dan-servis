# Pemeriksaan Halaman Depan (T3.9)

Tanggal: 24 Oktober 2026
Lingkungan: `pnpm --filter web build` + `next start` (localhost). Lighthouse
12.8.2, Chrome headless, emulasi mobile 412 × 823, DPR 1.75, throttling
`simulate`.

## Lighthouse (mobile)

| Kategori | Skor |
|---|---|
| Performance | **98** |
| Accessibility | **100** |
| Best Practices | 96 |
| SEO | 100 |

Metrik utama:

| Metrik | Nilai | Target |
|---|---|---|
| First Contentful Paint | 0,9 s | — |
| Largest Contentful Paint | **2,3 s** | < 2,5 s |
| Total Blocking Time | 60 ms | — |
| Cumulative Layout Shift | **0** | < 0,1 |
| Speed Index | 0,9 s | — |
| TTFB | 30 ms | — |

Catatan: Lighthouse bawaan tool browser (desktop) juga memberi Accessibility,
Best Practices, dan SEO = 100 tanpa kategori Performance; angka di atas berasal
dari Lighthouse CLI mobile dan menjadi acuan.

Perintah reproduksi:

```bash
pnpm dlx lighthouse@12.8.2 http://localhost:3000/ \
  --form-factor=mobile --screenEmulation.mobile=true \
  --screenEmulation.width=412 --screenEmulation.height=823 \
  --screenEmulation.deviceScaleFactor=1.75 --throttling-method=simulate \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" --quiet
```

## Kontras (WCAG AA)

Ambang: teks normal ≥ 4.5:1, teks besar/elemen UI ≥ 3:1.

| Pasangan | Terang | Gelap |
|---|---|---|
| Judul h1 di latar halaman | 19,9 | 19,1 |
| Teks muted di latar halaman | 6,04 | 7,76 |
| Teks tombol primer di `primary` | 5,17 | 5,47 |
| Gelembung pengguna di `accent-soft` | 17,6 | 15,9 |
| Pertanyaan FAQ di kartu | 19,9 | 18,5 |
| Jawaban FAQ di kartu | 6,04 | 7,52 |

Semua lulus. Audit `color-contrast` Lighthouse bernilai 1.

## Tanpa JavaScript

Diperiksa dari HTML server (sebelum hidrasi):

- Semua bagian ada: Masalah, Cara kerja, Kelebihan, Privasi dan kendali, FAQ,
  CTA penutup, footer — termasuk jawaban FAQ dan label “Segera hadir”.
- `Reveal` dirender **terlihat** di HTML (`translate-y-0 opacity-100`), tanpa
  kelas tersembunyi. Jadi konten tetap terbaca bila JavaScript gagal.
- FAQ memakai `<details>/<summary>` bawaan, dapat dibuka tanpa JavaScript.
- Satu-satunya JavaScript klien adalah `Reveal` (enhancement); tautan dan CTA
  adalah HTML biasa.

Catatan: dump DOM headless dengan `scriptEnabled=false` tidak didukung
(Chrome memakai JavaScript untuk `--dump-dom`), sehingga pemeriksaan memakai
HTML server di atas.

## Keyboard

Urutan fokus (14 elemen, logis):

1. “Lewati ke konten”
2. Logo “Garasi Keluarga”
3. “Masuk”
4. “Daftar gratis”
5. “Lihat cara kerjanya”
6–11. Enam pertanyaan FAQ (`<summary>`)
12–13. CTA penutup
14. “Kebijakan Privasi”

Cincin fokus terlihat; area sentuh mengikuti komponen tombol; tidak ada
perangkap fokus.

## Gerak dan hover

- `Reveal` memeriksa `prefers-reduced-motion: reduce` dan tidak menganimasikan
  apa pun bila aktif; kelas `motion-reduce` juga mematikan transisi/hover.
- Uji Chrome `--force-prefers-reduced-motion`: konten langsung terlihat, tanpa
  kelas tersembunyi.
- Kartu bento naik 2 px (150 ms) saat hover; dimatikan pada reduced motion.

## Responsif

| Lebar | Hasil |
|---|---|
| 360 px | 1 kolom; tidak ada overflow horizontal; urutan baca sesuai urutan penting |
| 1280 px | Hero 2 kolom; bento 4 kolom (dua kartu `span 2`); tidak ada overflow |

Diperiksa lewat iframe 360/1280 dan computed style (screenshot tidak tersedia
karena jendela browser tidak terlihat di lingkungan ini).

## Catatan

- Perbaikan token warna di T3.7 (`hsl(var(--...))`) yang membuat kontras dan
  mode gelap benar-benar berlaku.
- Penghitung kuota masih data contoh development (12/30) sampai T4.6
  menghubungkan `signup_status()`.
- Skor dapat sedikit berbeda tergantung jaringan/perangkat; jalankan perintah
  di atas untuk mengulang.
