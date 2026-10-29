# DESIGN: GarasiKita Civic Mobility

Versi 2.0 · 29 Oktober 2026 · Menggantikan versi 1.x (gaya Soft Modern Minimalis). Sumber: brief desain "GarasiKita Civic Mobility" dari pemilik proyek. Pendamping: PRD.md, ARCHITECTURE.md, TASKS.md, DECISIONS.md

> Untuk AI agent: implementasikan persis token dan aturan di sini. Jangan menambah warna, font, atau gaya di luar dokumen ini. Beberapa bagian brief asli disesuaikan agar cocok dengan cakupan PRD dan standar kontras; semuanya dirinci di bagian 12 dan DECISIONS X-19. Bila ragu, pilih opsi yang lebih sederhana dan tulis pertanyaan.

Nama produk di antarmuka: **GarasiKita**.

## 1. Prinsip

1. **Keandalan lebih dulu.** Urusan pajak dan administrasi menuntut rasa percaya. Struktur kartu yang rapi dan status yang eksplisit menghilangkan keraguan.
2. **Mendesak tetapi tenang.** Peringatan jatuh tempo harus jelas, tanpa membuat cemas.
3. **Transparansi keluarga.** Jelas siapa anggota garasi, siapa Owner, dan siapa yang sudah menghubungkan WhatsApp.
4. **Hal terpenting terlihat dalam 3 detik:** kendaraan mana yang paling dekat jatuh tempo.
5. **Status lewat warna dan teks.** Warna tidak boleh menjadi satu-satunya penanda.
6. **Mobile-first.** Anggota keluarga membuka dari ponsel (lebar 360-430 px); desktop melebarkan susunan, bukan mengubah maknanya.
7. **Bahasa Indonesia sehari-hari yang sopan dan singkat.**

Arah gaya: **Corporate Modern civic-fintech** berpadu **High-Contrast Automotive Telematics**: dasar navy pekat, permukaan putih dan slate, lencana angka yang tajam, serta aksen kontekstual (zamrud untuk kepatuhan dan WhatsApp, amber untuk tenggat dekat, merah tua untuk lewat tempo).

## 2. Token Warna

Sumber kebenaran warna adalah **nilai hex di bagian ini** (diambil dari bagian prosa brief). Nilai tonal bergaya Material di front matter brief (misalnya `primary: #000000`, `surface: #f8f9ff`, `secondary: #006c4a`) **tidak dipakai**. Tulis token sebagai variabel CSS di `globals.css` (hex, atau konversi ke format token proyek) dan petakan ke nama shadcn.

| Token | Hex | Kegunaan |
|---|---|---|
| `--background` | `#F8FAFC` | Kanvas halaman |
| `--foreground` | `#0F172A` | Teks utama |
| `--card` | `#FFFFFF` | Kartu dan lembar |
| `--muted` | `#F1F5F9` | Latar tenang, hover tombol ghost |
| `--muted-foreground` | `#64748B` | Teks sekunder dan label meta |
| `--border` | `#E2E8F0` | Garis tepi dan pemisah |
| `--input` | `#CBD5E1` | Garis tepi input |
| `--primary` | `#0F172A` | Tombol primer, header, plat, bingkai penting |
| `--primary-foreground` | `#FFFFFF` | Teks di atas primer |
| `--ring` | `#0F172A` | Cincin fokus (di atas latar navy: `#FFFFFF`) |
| `--whatsapp` | `#047857` | Latar tombol WhatsApp; hover `#065F46` |
| `--whatsapp-graphic` | `#059669` | Ikon, bar progres, grafis WhatsApp (bukan latar teks putih) |
| `--warning` | `#D97706` | Garis aksen kiri, ikon (bukan teks kecil) |
| `--destructive` | `#DC2626` | Terlambat, aksi destruktif, pesan galat |

### Warna Status (chip)

| Status | Rentang sisa hari | Latar | Teks | Garis tepi | Aksen kartu |
|---|---|---|---|---|---|
| Aman | > 30 | `#ECFDF5` | `#065F46` | `#A7F3D0` | - |
| Segera | 8-30 | `#FFFBEB` | `#92400E` | `#FDE68A` | - |
| Mendesak | 0-7 | `#FFFBEB` | `#92400E` | `#FDE68A` | garis kiri 2 px `#D97706` |
| Terlambat | < 0 | `#FEF2F2` | `#991B1B` | `#FECACA` | garis kiri 2 px `#DC2626` |
| Nonaktif | - | `#F1F5F9` | `#627189` | `#E2E8F0` | - |

Palet latar gelap untuk halaman depan (hero): `--hero-bg #0F172A`, `--hero-fg #FFFFFF`, `--hero-muted #CBD5E1`, `--hero-track #1E293B`. Tidak ada gradien.

Aplikasi hanya memakai **mode terang** (`color-scheme: light`); mode gelap ditunda (bagian 12).

## 3. Tipografi

- Font untuk semua teks: **Plus Jakarta Sans** lewat `next/font/google`, subset `latin`, `display: swap`, bobot 400, 600, 700, 800 saja. Fallback: `system-ui, sans-serif`.
- Definisikan token berikut sebagai utilitas/komponen CSS bernama sama:

| Token | Ukuran / tinggi baris | Bobot | Catatan |
|---|---|---|---|
| `headline-xl` | 40 / 48 px (mobile 30 / 38) | 800 | letter-spacing -0.02em |
| `headline-lg` | 32 / 40 px (mobile 24 / 32) | 700 | letter-spacing -0.015em |
| `headline-md` | 22 / 28 px | 700 | letter-spacing -0.01em |
| `headline-sm` | 18 / 24 px | 600 | |
| `body-lg` | 16 / 24 px | 400 | ukuran input |
| `body-md` | 14 / 20 px | 400 | isi standar |
| `body-sm` | 12 / 16 px | 400 | teks bantu |
| `label-plate` | 20 / 24 px | 800 | letter-spacing 0.08em, khusus plat |
| `label-lg` | 14 / 18 px | 600 | |
| `label-md` | 12 / 16 px | 600 | letter-spacing 0.02em |
| `label-sm` | 10 / 14 px | 700 | letter-spacing 0.04em, **hanya tag dekoratif** |

- Plat nomor memakai `label-plate`, huruf besar, tampil seperti TNKB: `B 1234 ABC`.
- Tanggal, sisa hari, dan angka lain memakai `font-variant-numeric: tabular-nums` dan bobot 600 atau 700.
- Judul besar mengecil di mobile (varian `-mobile`) agar frasa seperti "Pajak Kendaraan Bermotor" tidak terpotong buruk.
- `label-sm` (10 px) hanya untuk tag dekoratif (misalnya "PKB"); informasi penting minimal 12 px.
- Input memakai `body-lg` (16 px) agar iOS tidak melakukan zoom otomatis.

## 4. Ruang, Bentuk, Elevasi, Gerak

### 4.1 Ruang dan grid
- Ritme 8 poin. Padding dalam kartu: `1rem` (mobile), `1.5rem` (desktop).
- Margin halaman: `1rem` (mobile), `2rem` (tablet), `3rem` (desktop). Jarak kolom: `1rem`, `1.5rem`, `2rem`. Lebar kanvas maksimum `1280px`, terpusat.
- Grid: mobile (< 768 px) 4 kolom; tablet (768-1024 px) 8 kolom; desktop (> 1024 px) 12 kolom.

### 4.2 Bentuk (radius)

| Elemen | Radius |
|---|---|
| Tag mikro ("PKB", "SWDKLLJ", "5 TAHUN") | 4 px |
| Input, tombol, trigger pilihan, kontainer plat | 8 px |
| Kartu kendaraan, lembar data, modal | 16 px (`rounded-2xl`) |
| Pil aksi WhatsApp, chip status, avatar | 9999 px |

### 4.3 Elevasi
Kombinasi garis tepi `#E2E8F0` dan bayangan halus bernuansa navy.

| Level | Penggunaan | Bayangan |
|---|---|---|
| 0 | Kanvas | tanpa bayangan |
| 1 | Kartu standar (border 1 px `#E2E8F0`) | `0 1px 3px 0 rgba(15,23,42,0.05), 0 1px 2px -1px rgba(15,23,42,0.05)` |
| 2 | Lembar interaktif, `WhatsAppTile`, tray aksi | `0 10px 15px -3px rgba(15,23,42,0.08), 0 4px 6px -4px rgba(15,23,42,0.03)` |
| 3 | Modal dan drawer bawah | `0 20px 25px -5px rgba(15,23,42,0.12), 0 8px 10px -6px rgba(15,23,42,0.04)`; latar pekat `rgba(15,23,42,0.45)` dengan `backdrop-filter: blur(4px)` |

### 4.4 Gerak dan ikon
- Transisi 150 ms `ease-out` untuk hover dan fokus. Hormati `prefers-reduced-motion`. Tanpa animasi dekoratif.
- Ikon: **lucide-react**, 16 px (sebaris) atau 20 px (tombol), tebal garis 1.5-2.

## 5. Komponen

Gunakan shadcn/ui sebagai dasar (`Button`, `Input`, `Label`, `Form`, `Select`, `Card`, `Badge`, `Dialog`, `AlertDialog`, `Drawer`, `DropdownMenu`, `Alert`, `Skeleton`, `Separator`, `Sonner`), lalu terapkan token di atas.

### 5.1 Tombol

| Varian | Gaya | Pemakaian |
|---|---|---|
| Primer | latar `#0F172A`, teks putih, radius 8 px | Aksi utama: "Tambah kendaraan", "Simpan" |
| WhatsApp | latar `--whatsapp` `#047857`, teks putih, ikon WhatsApp di kiri | Hanya aksi yang menghubungkan atau membuka WhatsApp: "Hubungkan WhatsApp", "Buka WhatsApp" |
| Outline / Ghost | border 1 px `#E2E8F0`, teks `#0F172A`; hover latar `#F1F5F9` | Aksi sekunder |
| Destruktif | latar `#DC2626`, teks putih | Selalu lewat `AlertDialog` |
| Terbalik | latar `#FFFFFF`, teks `#0F172A` | CTA di atas latar navy (hero) |

Satu tombol primer per layar. Tombol WhatsApp berbentuk pil (9999 px) bila berdiri sendiri sebagai pemicu komunikasi.

### 5.2 `PlateBadge` (pelat nomor)
- Tampilkan `formatPlate(...)` dengan `label-plate`, huruf besar. Varian `dark` (di atas latar putih): latar `#0F172A`, teks `#FFFFFF`, border 2 px `#0F172A`. Varian `light` (di atas latar navy): latar `#FFFFFF`, teks `#0F172A`, border 2 px `#FFFFFF`. Radius 8 px, padding `px-3 py-1`.
- Sub-tag masa berlaku `MM • YY` (contoh `08 • 28`) berasal dari `stnk_5y_due`; font monospace kecil `text-xs`, warna `#94A3B8` pada varian `dark` atau `#64748B` pada varian `light`. Bila `stnk_5y_due` kosong, sub-tag tidak ditampilkan.
- Aksesibilitas: `aria-label="Plat nomor B 1234 XYZ"`; sub-tag memuat teks "berlaku sampai bulan 08 tahun 2028" untuk pembaca layar.

### 5.3 `VehicleCard`
- Kontainer: `rounded-2xl`, border 1 px `#E2E8F0`, bayangan Level 1, latar putih; padding sesuai bagian 4.1. Seluruh kartu dapat diklik (tautan) dengan cincin fokus jelas.
- Kepala: `PlateBadge`, label kendaraan (`headline-sm`), ikon jenis (motor atau mobil, 20 px).
- Isi: mikro-grid. MVP **dua kolom**: "Pajak tahunan" dan "STNK 5 tahunan"; kolom ketiga "Servis" baru muncul di v1.1 (berbasis waktu). Tiap sel: label `label-md` warna `#64748B`, tanggal `body-md` tebal tabular, dan `StatusBadge`. Bila `stnk_5y_due` kosong, sel itu menampilkan "Belum diisi" dengan teks muted.
- Aksen urgensi: Mendesak (0-7 hari) mendapat garis kiri 2 px `#D97706`; Terlambat mendapat garis kiri 2 px `#DC2626`.

### 5.4 `StatusBadge` (chip)
Pil dengan warna sesuai tabel status di bagian 2. Isi selalu teks status ditambah sisa hari, misalnya "Mendesak · 5 hari", "Aman · 137 hari", "Terlambat · 3 hari". Ukuran `label-md`.

### 5.5 Input dan formulir
- Tinggi minimal 44 px, padding horizontal `1rem`, `body-lg`, radius 8 px.
- Border 1 px `#CBD5E1`. Fokus: border 2 px `#0F172A` dengan glow `0 0 0 3px rgba(15,23,42,0.1)`. Galat: border `#DC2626`, pesan `body-sm` warna `#DC2626` di bawah field.
- **Masker input plat:** satu kolom, otomatis huruf besar (`autoCapitalize="characters"`), diformat langsung ke bentuk `B 1234 XYZ` saat mengetik, disimpan ternormalisasi lewat `normalizePlate`. Teks bantu: "Contoh: B 1234 XYZ". Bukan tiga kotak terpisah.
- Input tanggal memakai `<input type="date">` bawaan peramban pada MVP.

### 5.6 `WhatsAppTile`
Kartu Level 2 (`rounded-2xl`) yang menampilkan **pratinjau** pesan WhatsApp dari PRD bagian 8 beserta petunjuk balasan (misalnya "Balas *1 SUDAH* untuk konfirmasi").
- Kepala: ikon WhatsApp 20 px berwarna `--whatsapp-graphic` dan judul "Pengingat WhatsApp".
- Isi: gelembung pesan bot (`#F1F5F9`, teks navy, rata kiri) dan, bila relevan, balasan pengguna (`#ECFDF5`, teks `#065F46`, border `#A7F3D0`, rata kanan).
- Aksi opsional: "Salin" (salin ke papan klip) dan "Buka WhatsApp" (tautan `https://wa.me/{nomor_bot}?text={pesan}`; tombol WhatsApp berbentuk pil).
- Dipakai di `/verify-wa` (kode verifikasi dan pesan siap kirim), pratinjau contoh pesan di pengaturan (tanpa mengirim apa pun), dan versi non-interaktif di hero halaman depan.

### 5.7 `QuickActionTray` (hanya mobile)
- Hanya di bawah 768 px dan hanya di halaman garasi (`/garages/[id]/...`). Menempel di bawah layar: latar putih, border atas 1 px `#E2E8F0`, bayangan Level 2, padding `1rem` ditambah `env(safe-area-inset-bottom)`.
- Isi: tombol primer "Tambah kendaraan" (mengisi lebar sisa) dan dua tombol ikon 44 x 44 px: "Anggota" dan "Pengaturan", masing-masing dengan `aria-label`.
- Konten halaman diberi `padding-bottom` agar tidak tertutup. Di tablet dan desktop, aksi yang sama pindah ke `PageHeader`.

### 5.8 Komponen domain lain

| Komponen | Deskripsi |
|---|---|
| `DueRow` | Baris "Pajak tahunan · 12 Nov 2026" dengan `StatusBadge` di kanan |
| `AttentionSummary` | Ringkasan di atas daftar kendaraan: jumlah item Terlambat, Mendesak, dan Segera (chip dengan angka); bila tidak ada, teks "Semua aman" dengan chip hijau |
| `EmptyState` | Ikon 24 px redup, judul singkat, satu kalimat bantu, satu tombol primer |
| `PageHeader` | Judul + deskripsi opsional + slot aksi di kanan (di mobile turun ke bawah judul) |
| `WaStatusBanner` | `Alert` informasi bila WhatsApp belum terverifikasi, dengan tombol WhatsApp "Hubungkan WhatsApp" |
| `CopyField` | Input read-only + tombol salin untuk link undangan |
| `Avatar` | Lingkaran 32 px berisi inisial (`label-md`); di header latar `#0F172A` teks putih, di daftar anggota latar `#E2E8F0` teks navy |
| Modal / `Drawer` | Level 3 dengan latar pekat dan blur 4 px; di mobile berbentuk drawer dari bawah |

## 6. Tata Letak

### 6.1 Kerangka aplikasi
- Header atas tetap, tinggi 56 px, latar putih, garis bawah 1 px `#E2E8F0`: kiri teks merek "GarasiKita" (`headline-sm` bobot 800, navy) dan pemilih garasi (`DropdownMenu`); kanan menu akun (`Avatar`).
- Kanvas `#F8FAFC`, isi di tengah dengan lebar maksimum 1280 px dan margin sesuai bagian 4.1.
- Tanpa sidebar. Di mobile, aksi cepat ada di `QuickActionTray` (bagian 5.7). Navigasi antarhalaman garasi lewat tab teks "Kendaraan · Anggota" di dalam halaman.

### 6.2 Dasbor garasi (`/garages/[id]`)

Mobile (feed linear, aksi cepat menempel di bawah):
```
┌──────────────────────────────────────┐
│ GarasiKita          [Rumah Budi ▾] (B)│
├──────────────────────────────────────┤
│ Rumah Budi                           │
│ [2 Mendesak] [1 Segera]              │
│ ┌──────────────────────────────────┐ │
│ │▌[ B 1234 XYZ  08•28 ]  Beat Ibu  │ │
│ │ Pajak tahunan      STNK 5 tahunan│ │
│ │ 12 Nov 2026        03 Mar 2028   │ │
│ │ [Mendesak · 5 hr]  [Aman · 495 hr]│ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ ...kartu berikutnya...           │ │
│ └──────────────────────────────────┘ │
├──────────────────────────────────────┤
│ [ + Tambah kendaraan ]   (👥)  (⚙)   │  <- QuickActionTray
└──────────────────────────────────────┘
```

Desktop (12 kolom: pemilih kendaraan di kiri, jadwal dan keluarga di kanan):
```
┌──────────────────────────────────────────────────────────────┐
│ GarasiKita                          [Rumah Budi ▾]        (B) │
├──────────────────────────────────────────────────────────────┤
│ Rumah Budi              [2 Mendesak][1 Segera]   [+ Tambah]   │
│ ┌──────────────────────┐ ┌────────────────────────────────┐   │
│ │ Kendaraan (5 kolom)  │ │ Jadwal pengingat (7 kolom)     │   │
│ │ ┌──────────────────┐ │ │ 08 Nov  B 1234 XYZ  H-7  pajak │   │
│ │ │ VehicleCard      │ │ │ 11 Nov  B 1234 XYZ  H-1  pajak │   │
│ │ └──────────────────┘ │ │ 12 Des  D 88 AB     H-30 STNK  │   │
│ │ ┌──────────────────┐ │ ├────────────────────────────────┤   │
│ │ │ VehicleCard      │ │ │ Anggota keluarga               │   │
│ │ └──────────────────┘ │ │ (B) Budi  Owner  WA terverifikasi│  │
│ └──────────────────────┘ │ (S) Sari  Member  Belum        │   │
│                          │ [Kelola anggota] [Undang]      │   │
│                          └────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
```
- Tablet: ringkasan di atas, kartu kendaraan dua kolom, lalu kartu "Jadwal pengingat" dan "Anggota keluarga" di bawahnya.
- Kartu diurutkan dari jatuh tempo terdekat. Mengklik kartu membuka halaman detail kendaraan.
- **Jadwal pengingat:** daftar turunan dari data kendaraan: untuk tiap jatuh tempo, tanggal pengingat berikutnya (`jatuh tempo - offset`, untuk offset 30, 7, 1 yang belum lewat) beserta plat, jenis, dan offset. Gunakan konstanta offset yang sama dengan `computeDueReminders` (ekspor sebagai `REMINDER_OFFSETS` di shared bila belum ada). Tampilkan maksimal 8 baris terdekat.
- **Anggota keluarga:** ringkasan avatar, nama, peran, dan status WhatsApp; tombol "Kelola anggota" ke `/members`; tombol "Undang" hanya untuk Owner.
- `WaStatusBanner` tampil di atas bila nomor WhatsApp pengguna belum terverifikasi.

### 6.3 Halaman kendaraan
- `PageHeader`: `PlateBadge` besar, label kendaraan, ikon jenis, menu titik tiga (Ubah, Nonaktifkan, Hapus untuk Owner).
- Bagian "Jatuh tempo": `DueRow` pajak tahunan dan STNK 5 tahunan, tiap baris dengan tombol outline "Tandai sudah dibayar". Di bawahnya baris kecil "Pengingat berikutnya: {tanggal} (H-7)".
- Bagian "Riwayat": daftar `tax_events` terbaru dengan tanggal, perubahan jatuh tempo, dan sumber ("Web" atau "WhatsApp"). Teks kecil tanpa tabel.
- Desktop: dua kolom (jatuh tempo dan aksi di kiri, riwayat di kanan). Mobile: satu kolom; aksi utama halaman ada di `PageHeader`, bukan di `QuickActionTray`.

### 6.4 Formulir (kendaraan, daftar, login)
- Satu kolom, `max-w-md`, label di atas input (`label-lg`), kartu Level 1 di atas kanvas untuk login dan daftar (dengan teks merek "GarasiKita" di atasnya).
- Tombol aksi penuh lebar di mobile (`w-full sm:w-auto`).
- Fokus pindah ke field pertama yang salah saat validasi gagal.

### 6.5 Verifikasi WhatsApp
- Langkah bernomor vertikal (1. Isi nomor, 2. Kirim kode, 3. Selesai) dengan satu langkah aktif.
- Kode ditampilkan dalam kotak bergaya pelat: latar `#0F172A`, teks putih, `text-3xl font-extrabold tracking-[0.2em]`, di dalam `WhatsAppTile` yang juga memuat pesan siap kirim `VERIF {KODE}`. Tombol: "Salin kode" (outline) dan "Buka WhatsApp" (tombol WhatsApp).
- Status polling: teks "Menunggu pesan dari kamu..." dengan indikator kecil; berhasil: ikon centang, chip hijau "Terverifikasi", dan tombol "Lanjut".

### 6.6 Anggota
- Daftar baris: `Avatar`, nama, peran (`Badge` netral), status WhatsApp (chip hijau "Terverifikasi" atau chip netral "Belum"). Owner melihat menu titik tiga per baris (keluarkan, jadikan Owner).
- Bagian "Undang anggota": tombol "Buat link undangan" menghasilkan `CopyField` dengan teks "Berlaku 48 jam, sekali pakai".

## 7. Keadaan Antarmuka

| Keadaan | Aturan |
|---|---|
| Memuat | `Skeleton` berbentuk kartu (radius 16 px, tinggi sama dengan `VehicleCard`); tanpa spinner layar penuh |
| Kosong | `EmptyState`, contoh dasbor: "Belum ada kendaraan" + "Tambahkan kendaraan pertama untuk mulai diingatkan" + tombol "Tambah kendaraan" |
| Galat form | Pesan di bawah field, border `#DC2626`, fokus ke field pertama yang salah |
| Galat sistem | Toast singkat: "Terjadi kesalahan. Coba lagi sebentar." Tanpa kode teknis |
| Berhasil | Toast 3 detik, contoh "Kendaraan disimpan" |
| Tidak berwenang | Halaman sederhana "Kamu tidak punya akses ke halaman ini" + tombol "Kembali" |

## 8. Gaya Bahasa dan Format

- Kata ganti: "kamu" untuk pengguna; kalimat aktif dan pendek.
- Tombol berupa kata kerja: "Simpan", "Tambah kendaraan", "Buat link undangan", "Tandai sudah dibayar", "Hubungkan WhatsApp".
- Tanggal: `12 Nov 2026` (date-fns `dd MMM yyyy`, locale `id`). Sisa hari: "5 hari lagi", "hari ini", "terlambat 3 hari".
- Plat ditampilkan dengan spasi: `L 1234 AB` (disimpan tanpa spasi).
- Tanpa emoji di antarmuka. Tanpa kata "km" dan tanpa nominal rupiah (di luar cakupan PRD). Teks pesan WhatsApp mengikuti PRD bagian 8.

## 9. Aksesibilitas

- Teks normal minimal 4.5:1, elemen UI minimal 3:1. Pasangan yang ditetapkan lolos: teks putih di `#0F172A`, `#047857`, dan `#DC2626`; `#64748B` di `#FFFFFF` dan `#F8FAFC`; teks chip status di latarnya (lihat bagian 2). **Jangan** menaruh teks putih di atas `#059669` atau teks kecil berwarna `#D97706` (kontras tidak cukup).
- Area sentuh minimal 44 x 44 px untuk tombol, baris, dan kartu yang dapat diklik.
- Cincin fokus jelas: `ring-2` navy dengan offset 2 px di atas latar terang; putih di atas latar navy. Urutan tab logis; kartu kendaraan adalah satu tautan fokus.
- Semua input punya `<Label>` terhubung; galat dihubungkan lewat `aria-describedby`.
- Ikon yang berdiri sendiri punya `aria-label`; ikon dekoratif `aria-hidden`.
- `StatusBadge` selalu memuat teks status. Bar progres kuota memakai `role="progressbar"` dengan nilai dan label teks.
- `<html lang="id">`. Hormati `prefers-reduced-motion`.

## 10. Halaman Depan (`/`)

Isi dan salinan mengikuti PRD bagian 6.11. Bagian ini hanya menetapkan gaya dan tata letak.

### 10.1 Karakter
- **Hero navy** (`#0F172A`, tanpa gradien) dengan teks putih memberi kesan tepercaya dan teknis; seluruh bagian lain di kanvas terang `#F8FAFC` dengan kartu putih.
- Visual khas produk dibuat dari HTML/CSS: `WhatsAppTile` non-interaktif dan contoh `PlateBadge`. Tanpa foto stok dan ilustrasi.

### 10.2 Token tambahan
Pakai `--hero-bg`, `--hero-fg`, `--hero-muted`, `--hero-track` dari bagian 2. Judul memakai `headline-xl` (hero) dan `headline-lg` (judul bagian) dengan varian mobile.

### 10.3 Tata letak
Lebar konten `max-w-[1280px]`, jarak antarbagian `py-16 md:py-24`. Header lengket 56 px (putih, border bawah) dengan "GarasiKita" di kiri dan tombol "Masuk" (atau "Buka garasi") di kanan; tautan lewati-ke-konten di paling atas.

```
┌────────────────────────────────────────────────┐
│ GarasiKita                           [ Masuk ]  │
├────────────────────────────────────────────────┤
│ ███ NAVY ████████████████████████████████████  │
│ █ Pajak dan servis kendaraan      ┌──────────┐ █│
│ █ keluarga, tak lagi terlewat.    │ WhatsApp │ █│
│ █ Subjudul (putih redup)          │ Tile     │ █│
│ █ [ CTA terbalik ] Lihat cara     │ + plat   │ █│
│ █ "{x} dari 30 tempat terisi"     └──────────┘ █│
├────────────────────────────────────────────────┤
│ Masalah:  [kartu] [kartu] [kartu]               │
│ Cara kerja:  ① → ② → ③                          │
│ Kelebihan (bento, kartu putih rounded-2xl)      │
│ ┌────────────────┐ ┌─────┐ ┌─────┐              │
│ │ Pengingat 3    │ │     │ │     │              │
│ │ tahap (2x)     │ └─────┘ └─────┘              │
│ └────────────────┘ ┌──────────────────┐         │
│ ┌─────┐ ┌─────┐    │ Balas di WA (2x) │         │
│ └─────┘ └─────┘    └──────────────────┘         │
│ Privasi dan kendali · FAQ · CTA · Footer        │
└────────────────────────────────────────────────┘
```

- **Hero:** CTA primer memakai tombol varian "Terbalik" (putih, teks navy); CTA sekunder berupa tombol ghost putih ("Lihat cara kerjanya"). Status pendaftaran di bawah CTA: teks `body-sm` warna `--hero-muted` "{terisi} dari {maks} tempat terisi" dengan bar progres tipis (`h-1.5 rounded-full`, trek `--hero-track`, isi `--whatsapp-graphic`, `role="progressbar"`). Bila penuh, CTA diganti kartu netral "Kuota penuh untuk saat ini" dan hanya "Masuk" yang tampil. Tanpa hitung mundur palsu atau kata "tinggal sedikit" kecuali benar.
- **Bento:** 1 kolom di mobile, 2 kolom di tablet, 4 kolom di desktop. Dua kartu terpenting ("Pengingat tiga tahap", "Balas langsung di WhatsApp") selebar 2 kolom. Kartu: `rounded-2xl`, border 1 px, bayangan Level 1, padding sesuai bagian 4.1; ikon lucide 20 px dalam lingkaran `#F1F5F9` (ikon navy; kartu bertema WhatsApp memakai ikon `--whatsapp-graphic`); judul `headline-sm`; isi `body-md` warna `#64748B`. Kartu "Segera hadir" memakai `Badge` netral berteks "Segera hadir". Hover kartu: naik 2 px dan bayangan naik ke Level 2 (150 ms).
- Hanya satu `h1`. FAQ memakai `<details>/<summary>` bawaan.
- Satu tombol primer per layar penuh; CTA diulang di akhir halaman.

### 10.4 Mockup chat di hero
- Versi non-interaktif dari `WhatsAppTile`: kartu putih Level 2 `rounded-2xl`, `max-w-sm`, berisi `PlateBadge` contoh (`B 1234 XYZ`, sub-tag `08 • 28`), gelembung pengingat (bot, kiri, `#F1F5F9`), balasan "1 SUDAH" (pengguna, kanan, `#ECFDF5` teks `#065F46`), dan konfirmasi bot. Teks dari PRD bagian 8.
- Dekoratif: `aria-hidden="true"` dengan satu teks `sr-only` yang menjelaskan isi percakapan.
- Boleh memakai ikon WhatsApp 20 px di kepala kartu untuk menunjukkan kanalnya; jangan memakainya sebagai logo produk dan jangan menyiratkan kemitraan resmi (periksa pedoman merek WhatsApp terbaru).

### 10.5 Gerak
- Hanya CSS dan satu komponen klien kecil `Reveal` (IntersectionObserver): masuk dengan naik 8 px dan memudar 300 ms, sekali per elemen; dimatikan penuh saat `prefers-reduced-motion`. Konten terbaca penuh bila JavaScript gagal.
- Tanpa parallax, carousel otomatis, atau animasi yang berjalan terus.

### 10.6 Pengamanan UX dan performa
- Tanpa pop-up, banner yang menutup konten, atau dark pattern.
- Komponen server, tanpa pustaka animasi, tanpa gambar raster besar, font hanya bobot yang dipakai. Target performa di PRD 6.11.

### 10.7 Yang sengaja tidak dipakai
Gradien, glassmorphism (blur hanya pada latar modal), neumorphism, ilustrasi 3D, foto stok, latar bergerak, dan carousel.

## 11. Larangan untuk Agent

- Jangan menambah pustaka UI lain (MUI, Chakra, dll), pustaka animasi, atau pustaka kalender.
- Jangan memakai warna di luar token bagian 2 (termasuk kelas warna Tailwind langsung seperti `bg-blue-500`); selalu lewat token. Jangan memakai nilai tonal Material dari front matter brief.
- Jangan membuat logo, ilustrasi, atau gambar latar. Elemen visual yang diizinkan hanya `PlateBadge`, `WhatsAppTile`, dan mockup CSS/SVG inline di bagian 10, tanpa foto stok atau gambar raster besar.
- Jangan menambah sidebar. `QuickActionTray` hanya di mobile dan hanya di halaman garasi.
- Jangan memakai `localStorage` untuk data penting; status berasal dari server.
- Jangan menaruh teks putih di atas `#059669` atau teks kecil `#D97706`.
- Jangan menampilkan "km", nominal rupiah, penugasan kendaraan ke anggota, atau tombol "Test Notifikasi"/"Kirim Notifikasi WA" sebelum ada di PRD (bagian 12).
- Jangan memakai logo WhatsApp sebagai logo produk atau menyiratkan kemitraan resmi.
- Jangan membuat mode gelap sebelum diputuskan.

## 12. Penyesuaian terhadap Brief Desain

Brief asli dipertahankan sebagai arah gaya. Bagian berikut sengaja berbeda; semuanya tercatat di DECISIONS X-19 dan dapat diubah pemilik proyek.

| # | Di brief | Di implementasi | Alasan |
|---|---|---|---|
| 1 | Front matter Material (`primary #000000`, `surface #f8f9ff`, `secondary #006c4a`) dan bagian prosa (`#0F172A`, `#F8FAFC`, `#059669`) berbeda | Bagian prosa dipakai sebagai sumber kebenaran | Brief tidak konsisten; prosa lebih rinci dan dipakai di komponen |
| 2 | Tombol WhatsApp `#059669` dengan teks putih | Latar tombol `#047857` (hover `#065F46`); `#059669` hanya untuk ikon dan grafis | Kontras putih pada `#059669` sekitar 3,8:1, di bawah 4.5:1; `#047857` sekitar 5,5:1 |
| 3 | Tiga chip: Aman, Segera, Telat | Empat status di kode (Aman, Segera, Mendesak, Terlambat); Mendesak berchip amber plus garis kiri amber; "Telat" ditulis "Terlambat" | Logika `statusFor` dan PRD sudah memakai empat status; gaya tetap mengikuti tiga warna brief |
| 4 | Avatar penugasan per kendaraan, nominal PKB/SWDKLLJ (Rp), "Ganti Oli 500 km Lagi", tombol "Test Notifikasi" dan "Kirim Notifikasi WA" | Tidak dibangun di MVP. Mikro-grid kartu dua kolom (kolom Servis di v1.1, berbasis waktu) | Di luar PRD: tanpa km (D-10), tanpa nominal, pesan sesuai permintaan menambah kuota dan risiko pemblokiran nomor bot (Q-07) |
| 5 | Mode gelap tidak didefinisikan | Hanya mode terang | Menghindari mengarang palet; ditunda |
| 6 | Masker plat berupa tiga segmen `[B] - [1234] - [XYZ]` | Satu input dengan format langsung `B 1234 XYZ` | Papan ketik seluler dan aksesibilitas lebih baik |
| 7 | Tray aksi cepat di bawah (mobile) | `QuickActionTray` hanya mobile, hanya halaman garasi | Menggantikan larangan bottom bar di versi 1.x |
| 8 | Ikon dan warna terkait WhatsApp | Ikon hanya pada tombol atau tautan yang membuka atau menghubungkan WhatsApp, dan di kepala `WhatsAppTile` | Fungsional, bukan logo produk; periksa pedoman merek terbaru |
| 9 | `label-sm` 10 px | Hanya untuk tag dekoratif | Keterbacaan; informasi penting minimal 12 px |
| 10 | Font Plus Jakarta Sans | Dipakai untuk semua teks (menggantikan Inter) | Sesuai brief |
