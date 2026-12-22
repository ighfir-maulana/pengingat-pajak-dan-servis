# DESIGN: GarasiKita Navy & Kuning

Versi 3.0 · 9 Desember 2026 · Menggantikan versi 2.0 (Civic Mobility). Sumber: prototipe `prototype/dasbor.html` dan `prototype/landing.html` yang disetujui pemilik proyek. Pendamping: PRD.md, ARCHITECTURE.md, TASKS.md, DECISIONS.md

> Untuk AI agent: implementasikan persis token dan aturan di sini. Jangan menambah warna, font, atau gaya di luar dokumen ini. Rujukan visual: dua berkas prototipe di atas. Bila dokumen dan prototipe berbeda, dokumen ini yang benar. Perbedaan dari versi 2.0 dirinci di bagian 12 dan harus dicatat pemilik proyek di DECISIONS (X-19). Bila ragu, pilih opsi yang lebih sederhana dan tulis pertanyaan.

Nama produk di antarmuka: **GarasiKita**.

## 1. Prinsip

1. **Keandalan lebih dulu.** Urusan pajak menuntut rasa percaya. Struktur rapi, status eksplisit.
2. **Mendesak tetapi tenang.** Peringatan jelas tanpa membuat cemas.
3. **Transparansi keluarga.** Jelas siapa anggota garasi, siapa Owner, siapa yang sudah menghubungkan WhatsApp.
4. **Hal terpenting terlihat dalam 3 detik:** jatuh tempo terdekat (kartu fokus).
5. **Status lewat warna dan teks.** Warna tidak pernah menjadi satu-satunya penanda.
6. **Mobile-first.** Lebar 360-430 px; desktop melebarkan susunan, bukan mengubah makna.
7. **Hemat warna.** Palet hanya tiga peran: navy (struktur), abu-abu slate (netral), kuning (aksen). Merah hanya untuk "Terlambat" dan aksi destruktif. Kuning jenuh hanya untuk titik kecil; area luas memakai turunan krem.
8. **Bahasa Indonesia sehari-hari yang sopan dan singkat.**

Arah gaya: **navy pekat berpadu kuning plat nomor**, kartu putih berradius besar, angka sisa hari yang besar, dan latar titik halus pada pita gelap.

## 2. Token Warna

Tulis token sebagai variabel CSS di `globals.css` dan petakan ke nama shadcn. Aksen kuning memakai nama `--brand` (bukan `--accent`, karena `--accent` shadcn dipakai untuk latar hover netral).

| Token | Hex | Kegunaan |
|---|---|---|
| `--background` | `#F8FAFC` | Kanvas halaman |
| `--foreground` | `#0F172A` | Teks utama, tombol gelap, header, plat |
| `--card` | `#FFFFFF` | Kartu dan lembar |
| `--muted` | `#F1F5F9` | Latar tenang, gelembung bot, chip Aman |
| `--muted-foreground` | `#64748B` | Teks sekunder (di `#FFFFFF`/`#F8FAFC`) |
| `--border` | `#E2E8F0` | Garis tepi dan pemisah |
| `--input` | `#7F8EA3` | Garis tepi input (kontras 3:1, WCAG 1.4.11) |
| `--primary` | `#0F172A` | Tombol gelap, header |
| `--primary-foreground` | `#FFFFFF` | Teks di atas primer |
| `--brand` | `#FACC15` | Tombol CTA, tag, highlight judul, titik timeline; **teks navy di atasnya** |
| `--brand-hover` | `#CA9A04` | Bayangan geser tombol kuning saat hover |
| `--cream` | `#FEF3C7` | Area luas beraksen: kartu fokus, strip angka, banner, blok penutup |
| `--cream-line` | `#FDE68A` | Garis tepi area krem |
| `--ink-warm` | `#713F12` | Teks di atas krem |
| `--navy-2` | `#1E293B` | Kartu di atas pita gelap, gelembung pada kartu gelap |
| `--on-dark` | `#CBD5E1` | Teks sekunder di atas navy |
| `--ring` | `#0F172A` | Cincin fokus di atas terang (di atas navy: `#FACC15`) |
| `--destructive` | `#DC2626` | Terlambat, aksi destruktif, galat |

### Warna Status (chip)

| Status | Rentang | Chip (latar / teks / tepi) | Penanda baris |
|---|---|---|---|
| Aman | > 30 hari | `#F1F5F9` / `#475569` / tanpa | - |
| Segera | 8-30 hari | `#F1F5F9` / `#475569` / tanpa | - |
| Mendesak | 0-7 hari | `#FEF3C7` / `#713F12` / `#FDE68A` | garis kiri 4 px `#FACC15` |
| Terlambat | < 0 | `#DC2626` / `#FFFFFF` / tanpa | garis kiri 4 px `#DC2626`, angka hari merah |
| Nonaktif | - | `#F1F5F9` / `#627189` / `#E2E8F0` | - |

Kuning `#FACC15` hanya 1,5:1 terhadap putih: **jangan** dipakai sebagai teks atau satu-satunya penanda di atas putih. Garis kiri baris selalu disertai chip bertuliskan status.

Pita gelap: `--hero-bg #0F172A`, latar titik `radial-gradient(#1E293B 1px, transparent 1px)` ukuran 24 px (satu-satunya gradien yang diizinkan, murni dekoratif). Mode terang saja (`color-scheme: light`); mode gelap ditunda.

Kontras terhitung (WCAG): kuning di navy 11,7:1; navy di kuning 11,7:1; navy di krem 16,0:1; `#713F12` di krem 7,8:1; `#475569` di `#F1F5F9` 6,9:1; putih di `#DC2626` 4,8:1; `#FCA5A5` di navy 9,4:1; `#CBD5E1` di navy 12,0:1; `#64748B` di `#F8FAFC` 4,55:1.

## 3. Tipografi

- Font: **Plus Jakarta Sans** lewat `next/font/google`, subset `latin`, `display: swap`, bobot 400, 600, 700, 800. Fallback `system-ui, sans-serif`.

| Token | Ukuran / tinggi baris | Bobot | Catatan |
|---|---|---|---|
| `display` | 56 / 60 px (mobile 40 / 46) | 800 | hero landing, letter-spacing -0.03em |
| `headline-xl` | 38 / 44 px (mobile 30 / 36) | 800 | judul bagian landing, -0.02em |
| `headline-lg` | 32 / 40 px (mobile 26 / 32) | 800 | sapaan dasbor, -0.02em |
| `headline-md` | 22 / 28 px | 700 | -0.01em |
| `headline-sm` | 18 / 24 px | 700 | |
| `number-xl` | 56 / 56 px | 800 | sisa hari di kartu fokus, tabular, -0.03em |
| `number-lg` | 24 / 24 px | 800 | sisa hari di baris daftar, tabular |
| `body-lg` | 16 / 24 px | 400 | ukuran input |
| `body-md` | 14 / 20 px | 400 | isi standar |
| `body-sm` | 14 / 20 px | 400 | teks bantu, nama kendaraan, tanggal |
| `label-plate` | 20 / 24 px | 800 | letter-spacing 0.08em, plat |
| `label-lg` | 14 / 18 px | 700 | |
| `label-md` | 12 / 16 px | 700 | |
| `label-tag` | 12 / 16 px | 800 | letter-spacing 0.08em, huruf besar, untuk tag bagian |

- Angka (tanggal, sisa hari, kuota) memakai `font-variant-numeric: tabular-nums`.
- Judul bagian dasbor (huruf besar kecil, "KENDARAAN") memakai `label-md` huruf besar, spasi 0.08em, warna `--muted-foreground`.
- Informasi penting minimal 12 px. Input memakai 16 px.

## 4. Ruang, Bentuk, Elevasi, Gerak

### 4.1 Ruang dan grid
- Ritme 8 poin. Padding kartu: 16 px (mobile), 20-24 px (desktop).
- Margin halaman: 16 px (mobile), 32 px (tablet ke atas). Lebar maksimum konten: 1120 px (landing), 1000 px (dasbor), terpusat.
- Dasbor desktop (>= 900 px): dua kolom, utama fleksibel dan samping 320 px.

### 4.2 Bentuk (radius)

| Elemen | Radius |
|---|---|
| Tag mikro, plat kecil | 4-6 px |
| Input, tombol | 8-10 px |
| Kartu daftar, kartu kendaraan, panel samping | 18 px |
| Kartu fokus, kartu bento, ponsel mockup | 20-24 px |
| Chip status, avatar, bar progres | 9999 px |

### 4.3 Elevasi
| Level | Penggunaan | Bayangan |
|---|---|---|
| 0 | Kanvas | tanpa |
| 1 | Kartu standar (border 1 px `#E2E8F0`) | `0 1px 3px rgba(15,23,42,.05)` |
| 2 | Kartu fokus, hover kartu, tray aksi | `0 14px 28px -10px rgba(15,23,42,.35)` (di atas pita gelap); `0 14px 24px -6px rgba(15,23,42,.14)` (hover) |
| 3 | Modal dan drawer | `0 20px 25px -5px rgba(15,23,42,.12)`; latar `rgba(15,23,42,.45)` dengan blur 4 px |

### 4.4 Gerak dan ikon
- Transisi 150 ms `ease-out`: hover tombol naik 2 px, hover kartu naik 2-3 px.
- Hero landing: dua elemen melayang (plat dan kartu "H-7") bergerak naik-turun 8 px, 5-6 detik; satu-satunya animasi berjalan terus, **wajib mati** pada `prefers-reduced-motion`.
- Ikon: **lucide-react**, 16 px (sebaris) atau 20 px (tombol), garis 1.5-2. **Tanpa emoji** di antarmuka (prototipe memakai emoji sementara; ganti dengan lucide).

## 5. Komponen

shadcn/ui sebagai dasar (`Button`, `Input`, `Label`, `Form`, `Select`, `Card`, `Badge`, `Dialog`, `AlertDialog`, `Drawer`, `DropdownMenu`, `Alert`, `Skeleton`, `Separator`, `Sonner`), lalu terapkan token di atas.

### 5.1 Tombol

| Varian | Gaya | Pemakaian |
|---|---|---|
| Kuning (CTA) | latar `#FACC15`, teks `#0F172A`, bobot 800, radius 10 px; hover naik 2 px + bayangan `0 6px 0 -2px #CA9A04` | CTA utama di landing, "Tambah kendaraan" (tray dan panel garasi) |
| Gelap | latar `#0F172A`, teks putih; hover `#334155` | Simpan, konfirmasi, lanjut; CTA di blok krem |
| Selesai | latar atau garis `#15803D`; hover `#166534` | "Tandai sudah dibayar", "Sudah servis" |
| Urungkan | garis `#CA9A04`, teks `#713F12`; hover krem | "Urungkan" |
| Outline | border 2 px `#E2E8F0`, teks navy | Aksi sekunder: "Undang anggota" |
| Garis (di atas navy) | transparan, border `#475569`, teks putih | CTA sekunder di hero |
| Destruktif (pembuka) | garis dan teks `#DC2626`; hover merah penuh | "Hapus garasi", "Keluar dari garasi", "Cabut" |
| Destruktif (konfirmasi) | latar `#DC2626`, teks putih; hover `#B91C1C` | Tombol akhir di `AlertDialog` |
| WhatsApp | latar navy atau kuning mengikuti konteks; ikon WhatsApp hanya bila membuka atau menghubungkan WhatsApp | "Hubungkan WhatsApp", "Buka WhatsApp" |

Kursor tangan pada semua yang bisa diklik. Tautan tombol ke halaman berisi data menampilkan putaran selama memuat, dan halaman tujuannya punya `loading.tsx`.

Satu CTA kuning per layar penuh. Tinggi minimal 44 px (landing 48 px).

### 5.2 `PlateBadge`
- Varian `dark` (di atas putih): latar `#0F172A`, teks `#FACC15` (daftar dan kartu kendaraan, ukuran kecil 11 px bobot 800) atau putih. Varian `light` (di atas navy): latar putih, teks navy, border 3 px navy, dipakai pada mockup hero.
- Plat besar memakai `label-plate`. Sub-tag masa berlaku `MM • YY` dari `stnk_5y_due`, monospace kecil; dihilangkan bila kosong.
- Aksesibilitas: `aria-label="Plat nomor B 1234 XYZ"`.

### 5.3 `FocusCard` (baru)
Kartu jatuh tempo terdekat, elemen pertama di dasbor, menimpa tepi bawah pita gelap (margin atas negatif 56-64 px).
- Latar `--cream`, border `--cream-line`, radius 20 px, bayangan level 2.
- Isi: tag "PALING DEKAT" (`label-tag`, latar navy, teks kuning), angka `number-xl` + "hari lagi", baris "Jenis · kendaraan · plat", tanggal jatuh tempo, teks "Pengingat berikutnya: besok, H-3" (`--ink-warm`), dan tombol hijau "Tandai sudah dibayar".
- Bila tidak ada kendaraan terlambat atau mendesak, tetap tampil untuk jatuh tempo terdekat. Bila tidak ada kendaraan, ganti dengan `EmptyState`.

### 5.4 `VehicleCard` (strip kendaraan)
- Kontainer 18 px, border 1 px, bayangan level 1; lebar minimal 224 px; digulir horizontal dengan `scroll-snap`.
- Kepala: nama kendaraan (bobot 800) dan `PlateBadge` kecil. Isi: dua `ProgressRow` ("Pajak tahunan", "STNK 5 tahunan"). Kolom ketiga "Servis" baru di v1.1.
- `ProgressRow`: label dan angka sisa hari (atau "telat 3 hari" / "Belum diisi") di atas bar tinggi 6 px. Isi bar: navy normal, kuning bila Mendesak, merah bila Terlambat. Teks selalu ada sehingga bar bukan satu-satunya penanda. Bar kuning di atas trek `#E2E8F0` hanya hiasan.
- Seluruh kartu adalah satu tautan fokus ke halaman detail kendaraan.

### 5.5 `DueRow` dan `StatusBadge`
- Baris di dalam daftar putih (`rounded 18 px`): kolom kiri 56 px berisi sisa hari (`number-lg`, label kecil "hari"/"hari lalu"), tengah berisi jenis (bobot 800) dan metadata (plat kecil, kendaraan, tanggal), kanan berisi chip status. Tinggi minimal 68 px.
- Chip: teks status (lihat bagian 2). Isi selalu teks, mis. "Mendesak", "Terlambat", "Aman"; sisa hari tampil di kolom kiri.
- Daftar dikelompokkan: **Terlambat**, **30 hari ke depan**, **Nanti**; judul kelompok memuat jumlah.

### 5.6 Input dan formulir
- Tinggi minimal 44 px, 16 px, radius 8 px, border 1 px `#7F8EA3`. Fokus: border 2 px navy dan glow `0 0 0 3px rgba(15,23,42,.1)`. Galat: border dan pesan `#DC2626`.
- Masker plat satu kolom (`B 1234 XYZ`), huruf besar otomatis, disimpan lewat `normalizePlate`.
- Tanggal memakai `<input type="date">` pada MVP.

### 5.7 `WhatsAppTile` dan mockup chat
- Kartu putih radius 20-24 px. Kepala: avatar bulat navy berhuruf kuning dan "Pengingat GarasiKita". Gelembung bot `#F1F5F9` (sudut kiri bawah 4 px), balasan pengguna navy berteks putih (sudut kanan bawah 4 px, bobot 600).
- Aksi opsional: "Salin" dan "Buka WhatsApp" (`https://wa.me/{nomor_bot}?text={pesan}`).
- Mockup bersifat ilustrasi dan **harus** diberi keterangan "Contoh tampilan, bukan percakapan pengguna sungguhan". Dipakai di `/verify-wa`, pengaturan, dan hero.

### 5.8 `QuickActionTray` (mobile dan tablet)
- Di bawah 1024 px dan hanya di halaman garasi, kecuali formulir tambah/ubah kendaraan (tombol kuningnya mudah disangka tombol simpan). Menempel di bawah: latar putih, border atas 1 px, bayangan ke atas, padding 12 px + `env(safe-area-inset-bottom)`.
- Isi: tombol kuning "Tambah kendaraan" (isi sisa lebar) dan tombol outline berlabel teks "Anggota". Tanpa emoji; ikon lucide bila perlu.
- Konten diberi `padding-bottom` ±104 px. Di desktop aksi pindah ke panel samping.

### 5.9 Komponen domain lain

| Komponen | Deskripsi |
|---|---|
| `SummaryStats` | Tiga kartu di pita gelap (latar `--navy-2`, border `#334155`): Terlambat (angka `#FCA5A5`), Mendesak (angka kuning), Aman (putih). Angka 26 px bobot 800 |
| `WaStatusBanner` | Banner krem (`--cream`, teks `--ink-warm`, bobot 600) bila WhatsApp belum terverifikasi; tombol "Hubungkan WhatsApp" |
| `ReminderTimeline` | Daftar vertikal dengan garis kiri 3 px `#E2E8F0` dan titik kuning bertepi navy 11 px: "9 Des · H-3" + keterangan penerima. Maks. 8 baris |
| `FamilyList` | `Avatar` (navy, huruf kuning, 32 px), nama, peran, status WhatsApp ("Terhubung" tebal, "Belum" abu-abu) |
| `EmptyState` | Ikon 24 px, judul, satu kalimat bantu, satu tombol kuning |
| `PageHeader` | Judul + deskripsi + slot aksi (mobile: turun di bawah judul) |
| `CopyField` | Input read-only + tombol salin |
| Modal / `Drawer` | Level 3, drawer dari bawah di mobile |

## 6. Tata Letak

### 6.1 Kerangka aplikasi
- Header tetap 56 px, latar navy (`rgba(15,23,42,.96)`): kiri titik logo kuning 10 px + "GarasiKita" (putih, bobot 800), tengah pemilih garasi (`#CBD5E1`), kanan `Avatar` kuning berhuruf navy. Fokus: cincin kuning.
- Di bawah header, **pita gelap** (navy, titik halus) berisi sapaan dan `SummaryStats`; padding bawah 80-96 px untuk ruang tumpang tindih `FocusCard`.
- Kanvas `#F8FAFC`. Tanpa sidebar. Navigasi antarhalaman garasi lewat tab teks "Kendaraan · Anggota".
- Halaman di bawah dasbor (detail, tambah, ubah kendaraan) diawali `BackLink` "‹ {halaman induk}". Tujuannya selalu halaman induk, bukan riwayat browser.
- Tata letak harus tetap terbaca pada teks 200% (WCAG 1.4.4): baris boleh membungkus, jangan menumpuk atau meluber.

### 6.2 Dasbor garasi (`/garages/[id]`)

Mobile:
```
┌──────────────────────────────────────┐
│ ■ GarasiKita    [Rumah Budi ▾]   (B)  │ navy
├──────────────────────────────────────┤
│ Halo, Budi. Ada yang perlu diurus.   │ pita navy
│ 1 terlambat dan 1 mendesak minggu ini│
│ [1 Terlambat][1 Mendesak][3 Aman]    │
│ ┌─ PALING DEKAT ───────────────────┐ │ krem, menimpa pita
│ │ 4 hari lagi                      │ │
│ │ Pajak tahunan · Beat Ibu         │ │
│ │ [Tandai sudah dibayar]           │ │
│ └──────────────────────────────────┘ │
│ KENDARAAN  3   ← strip geser         │
│ TERLAMBAT / 30 HARI / NANTI (daftar) │
│ banner WA, Keluarga, Pengingat,      │
│ Contoh pesan (menumpuk)              │
├──────────────────────────────────────┤
│ [ + Tambah kendaraan ]   [ Anggota ] │ QuickActionTray
└──────────────────────────────────────┘
```

Desktop (>= 900 px): kolom kiri berisi `FocusCard`, strip kendaraan, dan tiga kelompok daftar; kolom kanan (320 px) berisi banner WA, kartu Garasi (tombol kuning "Tambah kendaraan"), Keluarga, Pengingat berikutnya. (Panel "Aktivitas keluarga" ditunda: DECISIONS Q-08.)
- Tablet: satu kolom lebar penuh, panel samping di bawah daftar.
- Daftar diurutkan dari jatuh tempo terdekat. Mengklik baris atau kartu membuka detail kendaraan.
- Jadwal pengingat memakai konstanta `REMINDER_OFFSETS` yang sama dengan `computeDueReminders`.
- Sapaan: "Halo, {nama}." + frasa kuning "Ada yang perlu diurus." bila ada Terlambat atau Mendesak; bila semua aman, "Semua aman." (frasa tetap kuning).

### 6.3 Halaman kendaraan
- `PageHeader`: `PlateBadge` besar, label kendaraan, menu titik tiga (Ubah, Nonaktifkan, Hapus untuk Owner).
- "Jatuh tempo": `DueRow` pajak dan STNK, tiap baris dengan tombol outline "Tandai sudah dibayar"; baris kecil "Pengingat berikutnya: {tanggal} (H-7)".
- "Riwayat": daftar `tax_events` (teks kecil, sumber "Web" atau "WhatsApp").
- Desktop dua kolom; mobile satu kolom.

### 6.4 Formulir (kendaraan, daftar, login)
- Satu kolom `max-w-md`, label di atas input, kartu di atas kanvas dengan teks merek di atasnya. Tombol aksi penuh lebar di mobile. Fokus ke field pertama yang salah.

### 6.5 Verifikasi WhatsApp
- Langkah bernomor vertikal; kode dalam kotak bergaya plat (navy, teks putih, `text-3xl font-extrabold tracking-[0.2em]`) di dalam `WhatsAppTile` beserta pesan `VERIF {KODE}`. Tombol: "Salin kode" (outline), "Buka WhatsApp" (kuning). Polling: "Menunggu pesan dari kamu..."; berhasil: centang dan tombol "Lanjut".

### 6.6 Anggota
- Baris: `Avatar`, nama, peran, status WhatsApp. Owner melihat menu titik tiga. "Buat link undangan" menghasilkan `CopyField` ("Berlaku 48 jam, sekali pakai").

## 7. Keadaan Antarmuka

| Keadaan | Aturan |
|---|---|
| Memuat | `Skeleton` berbentuk `FocusCard` dan baris daftar; tanpa spinner layar penuh |
| Kosong | `EmptyState`: "Belum ada kendaraan" + "Tambahkan kendaraan pertama untuk mulai diingatkan" + tombol kuning |
| Galat form | Pesan di bawah field, border merah, fokus ke field pertama yang salah |
| Galat sistem | Toast: "Terjadi kesalahan. Coba lagi sebentar." |
| Berhasil | Toast 3 detik, mis. "Kendaraan disimpan" |
| Tidak berwenang | Halaman sederhana "Kamu tidak punya akses ke halaman ini" + tombol "Kembali" |

## 8. Gaya Bahasa dan Format

- "kamu" untuk pengguna; kalimat aktif dan pendek. Tombol berupa kata kerja.
- Tanggal `12 Nov 2026` (date-fns `dd MMM yyyy`, locale `id`). Sisa hari: "4 hari lagi", "hari ini", "telat 3 hari" (daftar: "3 hari lalu").
- Plat dengan spasi: `L 1234 AB` (disimpan tanpa spasi).
- Tanpa emoji. Tanpa "km" dan nominal rupiah. Pesan WhatsApp mengikuti PRD bagian 8.

## 9. Aksesibilitas

- Teks normal minimal 4,5:1, elemen UI minimal 3:1. Pasangan lolos tercantum di bagian 2. **Jangan** memakai kuning sebagai teks di atas putih/krem atau sebagai satu-satunya penanda.
- Area sentuh minimal 44 x 44 px. Cincin fokus: 3 px navy dengan offset 2 px di atas terang; 3 px kuning di atas navy.
- Semua input punya `<Label>`; galat lewat `aria-describedby`. Ikon tunggal punya `aria-label`.
- Bar progres dan kuota memakai `role="progressbar"` dengan nilai dan label teks.
- Mockup dekoratif `aria-hidden="true"` disertai satu teks `sr-only`.
- `<html lang="id">`. Hormati `prefers-reduced-motion`.

## 10. Halaman Depan (`/`)

Isi dan salinan mengikuti PRD bagian 6.11. Bagian ini hanya menetapkan gaya dan tata letak; rujukan visual `prototype/landing.html`. Struktur dipendekkan dari versi 2.0: bagian "Masalah" dihapus.

### 10.1 Urutan bagian
1. **Header** navy 56 px: logo + tombol kuning kecil "Masuk"; tautan lewati-ke-konten.
2. **Hero** navy dengan titik halus: eyebrow ("BARU" kuning + "Pengingat lewat WhatsApp"), judul `display` dengan frasa kuning bergaris bawah tipis (opasitas 22%), subjudul `--on-dark`, CTA kuning "Buat garasi keluarga →" dan CTA garis "Lihat cara kerjanya", bar kuota (trek `--navy-2`, isi kuning, `role="progressbar"`). Sisi kanan: komposisi `stage` (ponsel putih miring 2°, plat putih miring -5° di kiri atas, kartu kuning muda "JATUH TEMPO H-7" di kanan bawah).
3. **Strip angka** krem (`--cream`, garis atas dan bawah `--cream-line`): "3 pengingat · 2 jenis · 1 garasi"; angka 30-40 px navy, keterangan `--ink-warm`.
4. **Cara kerja:** tag "CARA KERJA", judul, timeline H-30, H-7, H-1, centang (4 kolom di tablet ke atas, vertikal di mobile). Simpul navy berhuruf kuning; simpul terakhir krem bertepi `--cream-line`.
5. **Kelebihan (bento):** 4 kolom di desktop. Kartu navy lebar-2 ("Balas langsung di WhatsApp" + mini chat), kartu krem lebar-2 ("Satu garasi, seluruh keluarga" + avatar), dua kartu putih kecil, satu kartu putih lebar-2.
6. **Privasi:** bagian navy bertitik, judul putih, tiga kotak (`rgba(30,41,59,.7)`, tepi `#243145`) dengan judul kuning.
7. **FAQ:** `<details>/<summary>`, indikator "+" / "–", tepi navy saat terbuka.
8. **CTA penutup:** blok krem, tombol gelap.
9. **Footer** navy: "Bukan layanan resmi pemerintah atau WhatsApp."

### 10.2 Aturan
- Hanya satu `h1`. Satu CTA kuning utama per layar penuh; diulang di akhir.
- Kuota: teks "{terisi} dari {maks} tempat terisi". Bila penuh, ganti CTA dengan kartu netral "Kuota penuh untuk saat ini". Tanpa hitung mundur palsu.
- Tanpa testimoni, logo klien, atau angka pengguna karangan. Bukti hanya yang jujur: privasi, cara kerja, kuota asli.
- Bento: hover kartu naik 3 px (150 ms). Tag bagian: `label-tag`, latar navy teks kuning (di atas navy: latar kuning teks navy).
- Responsif: judul mengecil di mobile; breakpoint 768 px dan 1000 px.

### 10.3 Gerak dan performa
- CSS saja. Elemen melayang hero mati pada `prefers-reduced-motion`. Tanpa parallax, carousel, atau pustaka animasi. Komponen server, tanpa gambar raster; target performa di PRD 6.11.

### 10.4 Yang sengaja tidak dipakai
Gradien selain latar titik, glassmorphism, ilustrasi 3D, foto stok, latar bergerak, carousel, testimoni palsu.

## 11. Larangan untuk Agent

- Jangan menambah pustaka UI lain, pustaka animasi, atau pustaka kalender.
- Jangan memakai warna di luar token bagian 2 (termasuk kelas warna Tailwind langsung); selalu lewat token.
- Jangan menaruh teks kuning di atas putih atau krem. Jangan menjadikan warna satu-satunya penanda status.
- Jangan membuat logo, ilustrasi, atau gambar latar. Elemen visual yang diizinkan: `PlateBadge`, `WhatsAppTile`, mockup CSS/SVG inline.
- Jangan memakai emoji di antarmuka.
- Jangan menambah sidebar. `QuickActionTray` hanya di mobile dan tablet, dan hanya halaman garasi.
- Jangan memakai `localStorage` untuk data penting.
- Jangan menampilkan "km", nominal rupiah, penugasan kendaraan ke anggota, atau tombol "Test Notifikasi".
- Jangan memakai logo WhatsApp sebagai logo produk atau menyiratkan kemitraan resmi.
- Jangan membuat mode gelap sebelum diputuskan.

## 12. Perubahan dari Versi 2.0

Pemilik proyek menyetujui perubahan berikut lewat tinjauan prototipe. Catat di DECISIONS X-19.

| # | Versi 2.0 | Versi 3.0 | Alasan |
|---|---|---|---|
| 1 | Navy + zamrud + amber + merah | Navy + slate + kuning `#FACC15`; merah hanya Terlambat | Audiens bingung dengan terlalu banyak warna |
| 2 | Status Aman hijau, Segera/Mendesak amber | Aman dan Segera abu-abu; Mendesak krem + garis kuning; Terlambat merah solid | Warna hanya muncul bila perlu tindakan |
| 3 | Tombol WhatsApp hijau `#047857` | Tombol kuning atau navy; token `--whatsapp` dihapus | Palet dipangkas; ikon WhatsApp tetap hanya pada aksi terkait |
| 4 | Dasbor berupa kartu kendaraan besar | `FocusCard` + strip kendaraan + daftar jatuh tempo berkelompok | Fokus 3 detik, pola aplikasi tagihan |
| 5 | Hero landing tanpa gradien, 10.7 melarang gradien | Latar titik halus `radial-gradient` diizinkan | Memberi tekstur tanpa gradien warna |
| 6 | Landing dengan bagian Masalah, bento besar | Struktur lebih pendek; strip angka, timeline, bento | Lebih fokus dan menarik |
| 7 | Header putih | Header navy, avatar kuning | Konsisten dengan landing |
| 8 | Radius kartu 16 px | 18-24 px | Lebih lunak, sesuai prototipe |
| 9 | Tanpa animasi dekoratif | Dua elemen hero melayang pelan (mati saat reduced motion) | Menambah daya tarik, risiko rendah |
| 10 | - | Panel "Aktivitas keluarga" **tidak dibangun**; "Pengingat berikutnya" tetap (turunan dari jatuh tempo) | PRD hanya mengenal riwayat per kendaraan; ditunda (DECISIONS Q-08) |
