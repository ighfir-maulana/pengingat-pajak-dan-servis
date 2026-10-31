# Analisis Redesign Landing Page (mockup vs. kode saat ini)

Dokumen ini membandingkan mockup HTML yang diunggah pengguna dengan landing page
aktual di `apps/web/src/app/page.tsx` (beserta `components/landing/*` dan
`docs/landing-check.md`). Tujuannya: memutuskan ruang lingkup sebelum ada perubahan kode.

## 1. Ringkasan

Mockup adalah prototipe visual (Tailwind via CDN, inline HTML) dengan salinan marketing
yang jauh lebih agresif daripada salinan resmi di PRD 6.11. Kode saat ini sudah
mengimplementasikan PRD 6.11 secara cukup lengkap, termasuk batasan yang wajib
disebut (tanggal diisi sendiri, tidak terhubung ke Samsat, email cadangan, kuota 30).

Karena AGENTS.md aturan 6 dan 8, serta PRD 6.11 ("salinan persis" dan "dilarang
menambah klaim di luar PRD 6.11"), perubahan sebaiknya dibatasi pada **visual/style**
kecuali pengguna secara eksplisit menyetujui pengecualian.

## 2. Kesamaan struktural (tidak perlu perubahan)

Kedua versi memuat bagian yang sama, dalam urutan yang sama:

1. Header lengket (logo, nav Fitur/Cara Kerja/Harga, Masuk, CTA).
2. Hero: headline "Jangan Sampai Kena Denda...", sub, CTA ganda, social proof,
   mockup 2 kolom (dasbor + chat WhatsApp).
3. 3 Pilar Pengingat (PKB, Plat 5 tahun, Servis).
4. Cara kerja (balas "1 SUDAH"/"2 TUNDA", email backup).
5. Garasi keluarga (multi-penerima).
6. Kalkulator risiko (tanpa vs dengan GarasiKita).
7. Cara mulai 3 langkah.
8. Testimoni 3 orang.
9. Harga (Paket Dasar + Garasi Keluarga Pro).
10. CTA penutup + footer.

Jadi **tidak ada penambahan bagian/fitur** yang diperlukan; hanya penyesuaian tampilan.

## 3. Perbedaan visual (boleh diubah tanpa risiko)

| Aspek | Kode saat ini | Mockup | Rekomendasi |
|---|---|---|---|
| Palet | Token desain (`hero-bg`, `whatsapp-graphic`, `warning`) | Tailwind custom: primary #000, secondary #006c4a (emerald), surface #f8f9ff | Pertahankan token DESIGN.md; adopsi nuansa emerald hanya bila token sudah mendukung |
| Header | `h-14`, border-b, nav `body-md` | `h-20`, backdrop-blur-xl, shadow lembut, nav `label-lg` | Sesuaikan tinggi, blur, shadow |
| Hero background | `bg-hero-bg` polos | Gradient surface→container-low→background + ambient blur | Tambah gradient + blur (CSS murni) |
| Kartu kendaraan | Border + shadow-elev-1 | `rounded-xl`, shadow-md, stripe warna di kiri, badge H-14 | Adopsi stripe & badge |
| Chat mockup | Komponen `ChatMockup` | Inline di hero kanan | Pertahankan komponen (lebih maintainable) |
| Testimoni | Kartu border | Kartu shadow, avatar inisial | Minor |
| Footer | Grid 4 kolom | Grid 12 kolom dengan brand besar | Minor |

Semua perubahan di atas bersifat presentasional dan tidak menyentuh logika.

## 4. Perbedaan salinan/klaim (BERISIKO — butuh keputusan)

Mockup memuat klaim yang **tidak ada di PRD 6.11** dan sebagian tidak didukung aplikasi:

1. **Angka sosial**: "Dipercaya 18.500+ Pemilik Kendaraan", "Total hemat denda > Rp 2,4 Miliar", rating "4.9/5" dengan 5 bintang. Kode saat ini sudah memakai angka yang sama (18.500+, 2,4 Miliar) — jadi ini sudah ada di kode, bukan tambahan baru. Tetap: klaim pemasaran, bukan data nyata.
2. **Harga Pro Rp 19.000/bulan** dengan fitur "Multi-WhatsApp, Email Backup, Tracking Servis". Aplikasi **tidak memiliki billing/subscription** (PRD tidak menyebut monetisasi). Menampilkan harga Pro berisiko menyesatkan.
3. **Form pendaftaran inline** di CTA penutup (input plat + WA langsung). Saat ini pendaftaran via `/register`. Menambah form inline = fitur baru (validasi, submit, error handling).
4. **Klaim "Sinkronisasi Samsat & E-Samsat Nasional", "Prediksi odometer"** — tidak didukung (PRD 6.11 melarang klaim terhubung Samsat).
5. **"Maks. 5 Anggota"** vs kode "Maks. 5 Anggota" — konsisten.
6. **"Kuota 30 pengguna"** — sudah ada di FAQ kode, mockup tidak menyebut. Pertahankan.

## 5. Rekomendasi

- **Opsi A (disarankan)**: Redesign **visual saja**. Pertahankan salinan PRD 6.11 dan
  komponen yang ada (`ChatMockup`, `CtaButtons`, `Reveal`), ubah styling (gradient,
  blur, kartu, spacing, warna) agar menyerupai mockup. Tidak menambah klaim baru.
  Ini mematuhi AGENTS.md aturan 6 & 8 dan PRD 6.11.
- **Opsi B**: Visual + salinan mockup, termasuk klaim angka dan harga Pro. Memerlukan
  pengecualian tertulis dari aturan PRD 6.11 dan penambahan fitur billing/form inline.
  Tidak disarankan tanpa konfirmasi pemilik.
- **Opsi C**: Hanya analisis (dokumen ini) — tidak ada perubahan kode.

## 6. Estimasi pekerjaan (Opsi A)

- File utama: `apps/web/src/app/page.tsx` (~1040 baris) + `globals.css` token (jika perlu).
- Komponen pendukung: `components/landing/chat-mockup.tsx`, `cta-buttons.tsx`, `reveal.tsx`.
- Risiko: perubahan besar pada file tunggal → sebaiknya dilakukan per-bagian (header+hero,
  pilar, cara kerja, garasi, risiko, testimoni, harga, CTA, footer) agar mudah di-review.
- Verifikasi: `pnpm --filter web build`, Lighthouse mobile ≥ 90, `docs/landing-check.md`,
  tampilan 360 px dan 1280 px, JS dimatikan (halaman tetap terbaca).

## 7. Keputusan yang dibutuhkan dari Anda

1. Pilih Opsi A / B / C.
2. Jika Opsi A: apakah warna emerald (#006c4a) mockup boleh menggantikan token
   `whatsapp-graphic` yang ada, atau tetap token saat ini?
3. Apakah klaim "18.500+ pemilik" dan "Rp 2,4 Miliar" (sudah ada di kode) dipertahankan
   atau dihapus karena tidak terverifikasi?
4. Apakah bagian Harga (Pro Rp 19.000/bln) dipertahankan sebagai tampilan saja
   (tanpa billing) atau dihapus?

Setelah keputusan, saya kerjakan satu bagian per sesi sesuai aturan AGENTS.md.
