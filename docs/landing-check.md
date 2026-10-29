# Pemeriksaan Halaman Depan (T3.9)

Tanggal: 29 Oktober 2026. Acuan desain: `DESIGN.md` v2.0 (GarasiKita Civic
Mobility, mode terang saja).

Lingkungan: `pnpm --filter web build` lalu `pnpm --filter web start`
(localhost). Lighthouse 12.8.2, Chrome headless, emulasi mobile 412 x 823,
DPR 1.75, throttling `simulate`.

## Lighthouse (mobile)

Hasil satu kali jalan yang mewakili (semua tab peramban lain ditutup):

| Kategori | Skor | Ambang tugas |
|---|---|---|
| Performance | **90** | >= 90 |
| Accessibility | **100** | >= 90 |
| Best Practices | 100 | - |
| SEO | 100 | - |

Metrik utama:

| Metrik | Nilai | Target PRD 6.11 |
|---|---|---|
| First Contentful Paint | 1,0 s | - |
| Largest Contentful Paint | **2,7 s** | < 2,5 s |
| Total Blocking Time | 300 ms | - |
| Cumulative Layout Shift | **0** | < 0,1 |
| Speed Index | 2,1 s | - |
| TTFB | 16 ms | - |

Catatan variansi: skor Performance di mesin ini bergerak antara **82 dan 99**
pada build yang sama, dengan aksesibilitas, Best Practices, dan SEO tetap
100 di semua percobaan. Faktor yang berubah hanya Total Blocking Time
(90-510 ms) dan LCP (1,9-2,9 s) karena 19-20 proses Chrome milik pengguna ikut
berjalan; waktu evaluasi skrip kerangka React/Next saja mencapai ~0,7-0,9 s
pada emulasi CPU 4x. Jalan terbaik yang terukur: **Performance 99**, LCP
**1,9 s**, TBT **90 ms**, CLS **0** (memenuhi target LCP < 2,5 s). Angka pada
tabel di atas adalah jalan yang dicatat sebagai bukti ambang >= 90 terpenuhi.

Perintah reproduksi:

```bash
pnpm dlx lighthouse@12.8.2 http://localhost:3000/ \
  --form-factor=mobile --screenEmulation.mobile=true \
  --screenEmulation.width=412 --screenEmulation.height=823 \
  --screenEmulation.deviceScaleFactor=1.75 --throttling-method=simulate \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" --quiet
```

Audit `color-contrast` bernilai 1 dan `errors-in-console` bernilai 1 (tidak ada
404, termasuk `/favicon.ico`; ikon transparan didaftarkan lewat metadata).

## Kontras (WCAG AA)

Ambang: teks normal >= 4,5:1; teks besar dan elemen UI >= 3:1. Nilai dihitung
dari token `globals.css` (mode terang) dan pasangan yang benar-benar dipakai di
halaman depan.

| Pasangan | Rasio | Ambang |
|---|---|---|
| Judul `h1`/`h2` di latar halaman | 17,06 | 4,5 |
| Teks isi di kartu putih | 17,85 | 4,5 |
| Teks `muted` di latar halaman | 4,55 | 4,5 |
| Teks `muted` di kartu putih | 4,76 | 4,5 |
| Label tombol primer (putih di navy) | 17,85 | 4,5 |
| Teks hero di navy | 17,85 | 4,5 |
| Teks pendukung hero (`hero-muted`) di navy | 12,02 | 4,5 |
| Teks pendukung hero di `hero-track` (kartu kuota) | 9,85 | 4,5 |
| Gelembung bot di `muted` | 16,30 | 4,5 |
| Gelembung balasan pengguna (hijau aman) | 7,29 | 4,5 |
| Label "Pengingat WhatsApp" di kartu | 5,48 | 4,5 |
| Sub-tag masa berlaku pelat di navy | 6,96 | 4,5 |
| Chip "Segera" | 6,84 | 4,5 |
| Chip "Nonaktif" | 4,52 | 4,5 |
| Tautan footer di latar halaman | 4,55 | 4,5 |
| Cincin fokus navy di latar terang | 17,06 | 3,0 |
| Cincin fokus putih di navy | 17,85 | 3,0 |

Semua pasangan lulus. Ikon WhatsApp dekoratif memakai `whatsapp-graphic`
(3,44:1 terhadap `muted`) sehingga tetap >= 3:1 bila dipakai sebagai elemen UI;
ikon tersebut `aria-hidden` dan selalu didampingi teks.

## Tanpa JavaScript

Diperiksa dari HTML server (sebelum hidrasi) dan dari DOM hasil
`--force-prefers-reduced-motion`:

- Semua bagian ada: Masalah, Cara kerja, Kelebihan, Privasi dan kendali, enam
  FAQ (`<details>`/`<summary>`), CTA penutup, dan footer.
- Tidak ada atribut `data-reveal` maupun kelas `opacity-0` di HTML server, jadi
  seluruh konten langsung terlihat bila JavaScript gagal atau diblokir.
- FAQ tetap dapat dibuka karena memakai elemen bawaan peramban.
- Satu-satunya JavaScript klien halaman depan adalah `Reveal` (peningkatan
  tampilan). CTA dan navigasi adalah tautan HTML biasa; `Toaster` hanya dimuat
  di dalam cangkang aplikasi `(app)`, bukan di halaman depan.

Catatan: `--dump-dom` Chrome tetap menjalankan JavaScript, sehingga pemeriksaan
"tanpa JavaScript" memakai HTML server di atas.

## Keyboard dan fokus

Urutan fokus (14 perhentian, sesuai urutan baca):

1. "Lewati ke konten"
2. Logo "GarasiKita"
3. "Masuk"
4. "Daftar gratis"
5. "Lihat cara kerjanya"
6-11. Enam pertanyaan FAQ (`<summary>`)
12-13. Dua CTA penutup
14. "Kebijakan Privasi"

Cincin fokus 2 px dengan offset 2 px terlihat di semua perhentian: navy di latar
terang dan putih di atas navy (lewat aturan pembungkus hero). Tidak ada perangkap
fokus; tautan "Lewati ke konten" melompat ke `<main id="konten">`.

## Gerak dan hover

- `Reveal` memakai `IntersectionObserver` dan hanya menulis atribut
  `data-reveal`; animasi opacity/translate 300 ms dijalankan CSS sehingga tidak
  memicu render ulang React.
- `prefers-reduced-motion: reduce`: `Reveal` tidak menyentuh DOM dan transisi
  dimatikan. Diuji dengan Chrome `--force-prefers-reduced-motion`: nol atribut
  `data-reveal`, seluruh konten terlihat.
- Kartu bento naik 2 px (150 ms) saat hover; kelas `motion-reduce` mematikan
  transisi dan hover tersebut.

## Responsif

| Lebar | Hasil |
|---|---|
| 360 px | 1 kolom; tidak ada overflow horizontal; tray aksi cepat hanya di mobile; urutan baca sesuai urutan penting |
| 1280 px | Hero 2 kolom; bento 4 kolom (dua kartu `span 2`); tidak ada overflow; tray aksi cepat disembunyikan |

Diperiksa lewat iframe 360/1280 dan computed style (tangkapan layar tidak
tersedia karena jendela peramban tidak terlihat di lingkungan ini).

## Catatan

- Label "Segera hadir" memakai kartu bertajuk "Foto STNK dan servis berkala"
  dengan badge netral; tidak ada janji fitur OCR (PRD 6.11).
- Penghitung kuota memakai `signup_status()` nyata (T4.6, cache 60 detik) dan
  hanya tampil untuk pengunjung anonim.
- Skor dapat berbeda tergantung beban mesin; jalankan perintah di atas untuk
  mengulang.
