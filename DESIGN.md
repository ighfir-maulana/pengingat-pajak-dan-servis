# DESIGN: Pengingat Pajak & Servis Kendaraan

Versi 1.0 · 17 Oktober 2026 · Pendamping: PRD.md, ARCHITECTURE.md, TASKS.md, DECISIONS.md

> Untuk AI agent: implementasikan persis token dan aturan di sini. Jangan menambah warna, font, atau gaya di luar dokumen ini. Bila ragu, pilih opsi yang lebih sederhana.

## 1. Prinsip

1. **Minimalis dan tenang, dengan sentuhan hangat.** Banyak ruang kosong, satu warna aksen. Di dalam aplikasi: tanpa gradien dan bayangan tebal. Halaman depan boleh memakai satu gradien lembut dan mockup CSS (bagian 10).
2. **Informasi utama dulu.** Pengguna membuka aplikasi untuk tahu satu hal: kendaraan mana yang segera jatuh tempo. Itu harus terlihat dalam 3 detik.
3. **Status lewat warna dan teks.** Warna tidak boleh menjadi satu-satunya penanda; selalu ada label teks.
4. **Mobile-first.** Anggota keluarga membuka dari ponsel (lebar 360-430 px). Desktop hanya melebarkan, bukan mengubah struktur.
5. **Bahasa ramah dan singkat.** Bahasa Indonesia sehari-hari yang sopan.

## 2. Token Warna

Gunakan variabel CSS bergaya shadcn (nilai HSL tanpa `hsl()`), didefinisikan di `globals.css`. Mode terang adalah default; mode gelap mengikuti preferensi sistem (`prefers-color-scheme`) lewat kelas `dark`.

| Token | Terang | Gelap |
|---|---|---|
| `--background` | `0 0% 100%` | `240 10% 4%` |
| `--foreground` | `240 10% 4%` | `0 0% 98%` |
| `--card` | `0 0% 100%` | `240 10% 6%` |
| `--muted` | `240 5% 96%` | `240 4% 14%` |
| `--muted-foreground` | `240 4% 40%` | `240 5% 65%` |
| `--border` | `240 6% 90%` | `240 4% 18%` |
| `--input` | `240 6% 90%` | `240 4% 18%` |
| `--primary` | `221 83% 53%` | `217 91% 60%` |
| `--primary-foreground` | `0 0% 100%` | `240 10% 4%` |
| `--ring` | `221 83% 53%` | `217 91% 60%` |
| `--destructive` | `0 72% 46%` | `0 72% 58%` |

Warna status (untuk badge; latar tipis + teks gelap/terang):

| Status | Rentang | Latar terang | Teks terang | Latar gelap | Teks gelap |
|---|---|---|---|---|---|
| Aman | > 30 hari | `142 60% 94%` | `142 70% 24%` | `142 40% 14%` | `142 60% 70%` |
| Segera | 8-30 hari | `38 95% 93%` | `32 90% 28%` | `38 50% 14%` | `38 90% 70%` |
| Mendesak | 0-7 hari | `15 90% 94%` | `15 80% 32%` | `15 50% 15%` | `15 90% 72%` |
| Terlambat | < 0 hari | `0 85% 94%` | `0 70% 34%` | `0 50% 15%` | `0 85% 72%` |
| Nonaktif | - | `--muted` | `--muted-foreground` | `--muted` | `--muted-foreground` |

Wajib memeriksa kontras teks terhadap latar minimal 4.5:1 (WCAG AA); sesuaikan nilai lightness bila gagal.

## 3. Tipografi

- Font isi: **Inter**. Font judul (hanya `h1` dan `h2` di halaman depan dan judul halaman aplikasi): **Plus Jakarta Sans**, bobot 600 dan 700. Keduanya lewat `next/font/google`, subset `latin`, `display: swap`, hanya bobot yang dipakai. Fallback: `system-ui, sans-serif`.
- Angka tanggal dan plat memakai `font-variant-numeric: tabular-nums`.
- Plat nomor ditampilkan dengan `font-mono` (font monospace sistem) dan `tracking-wide`.

| Peran | Kelas Tailwind |
|---|---|
| Judul halaman | `text-2xl font-semibold tracking-tight` |
| Judul bagian | `text-lg font-medium` |
| Isi | `text-sm` (14 px) atau `text-base` (16 px) pada input |
| Teks bantu | `text-sm text-muted-foreground` |
| Label kecil | `text-xs font-medium uppercase tracking-wide text-muted-foreground` |

Input memakai ukuran font minimal 16 px agar iOS tidak melakukan zoom otomatis.

## 4. Ruang, Bentuk, Gerak

- Grid ruang 4 px. Padding halaman: `px-4` (mobile), `px-6` (>= `sm`). Lebar konten maksimum `max-w-3xl`, terpusat.
- Jarak antarbagian vertikal `space-y-6`; di dalam kartu `p-4` (mobile), `p-5` (>= `sm`).
- Radius: `--radius: 0.5rem` (8 px). Kartu `rounded-lg`, tombol dan input `rounded-md`, badge `rounded-full`.
- Garis tipis (`border`) menggantikan bayangan. Bayangan hanya `shadow-sm` untuk dialog dan menu.
- Gerak: transisi 150 ms `ease-out` untuk hover/fokus. Hormati `prefers-reduced-motion` (matikan animasi non-esensial). Tanpa animasi dekoratif.
- Ikon: **lucide-react**, ukuran 16 px (inline) atau 20 px (tombol ikon), tebal garis 1.5-2.

## 5. Komponen

Gunakan komponen shadcn/ui bawaan, tanpa modifikasi struktur: `Button`, `Input`, `Label`, `Form`, `Select`, `Card`, `Badge`, `Dialog`, `AlertDialog`, `DropdownMenu`, `Alert`, `Skeleton`, `Separator`, `Sonner` (toast), `Tabs` (hanya bila perlu).

| Komponen domain | Deskripsi |
|---|---|
| `StatusBadge` | Badge sesuai tabel status. Isi: label + sisa hari, misalnya "Mendesak · 5 hari" |
| `VehicleCard` | Kartu kendaraan: ikon jenis (motor/mobil), label (tebal), plat (mono, redup), baris jatuh tempo terdekat dengan `StatusBadge`. Seluruh kartu dapat diklik |
| `DueRow` | Baris "Pajak tahunan · 12 Nov 2026" dengan badge di kanan |
| `EmptyState` | Ikon 24 px redup, judul singkat, satu kalimat bantu, satu tombol utama |
| `PageHeader` | Judul + deskripsi opsional + slot aksi di kanan (di mobile turun ke bawah judul) |
| `WaStatusBanner` | `Alert` informasi di dasbor bila WA belum terverifikasi, dengan tombol "Verifikasi sekarang" |
| `CopyField` | Input read-only + tombol salin untuk link undangan |

Tombol: satu tombol primer per layar. Aksi destruktif memakai varian `destructive` dan selalu lewat `AlertDialog`.

## 6. Tata Letak

### 6.1 Kerangka Aplikasi
- Header atas tetap, tinggi 56 px, garis bawah tipis: kiri nama aplikasi ("Garasi Keluarga" sebagai teks biasa, tanpa logo), tengah/kanan pemilih garasi (`DropdownMenu`), kanan menu akun (inisial nama dalam lingkaran).
- Tanpa sidebar dan tanpa bottom navigation. Navigasi antarhalaman lewat tautan kontekstual (tab teks "Kendaraan · Anggota" di dalam halaman garasi).

### 6.2 Dasbor Garasi (`/garages/[id]`)
```
┌──────────────────────────────────────┐
│ Garasi Keluarga     [Rumah Budi ▾] (B)│
├──────────────────────────────────────┤
│ Rumah Budi                           │
│ Kendaraan · Anggota        [+ Tambah]│
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ ◌ Beat Ibu           L 1234 AB   │ │
│ │ Pajak tahunan · 12 Nov 2026      │ │
│ │                [Mendesak · 5 hr] │ │
│ └──────────────────────────────────┘ │
│ ┌──────────────────────────────────┐ │
│ │ ◌ Avanza             N 5678 CD   │ │
│ │ Pajak tahunan · 03 Mar 2027      │ │
│ │                    [Aman · 137 hr]│ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```
- Daftar diurutkan dari jatuh tempo terdekat. Kartu menampilkan jatuh tempo **terdekat** saja; detail lengkap di halaman kendaraan.
- Di layar >= `md`, kartu disusun dua kolom (`grid md:grid-cols-2 gap-3`).
- Banner `WaStatusBanner` tampil di atas daftar bila relevan.

### 6.3 Halaman Kendaraan
- `PageHeader` (label, plat, badge jenis). Bagian "Jatuh tempo" berisi `DueRow` untuk pajak tahunan dan STNK 5 tahunan, dengan tombol "Tandai sudah dibayar" (sekunder) per baris.
- Bagian "Riwayat": daftar `tax_events` terbaru dengan tanggal, perubahan jatuh tempo, dan sumber ("Web" atau "WhatsApp"). Teks kecil, tanpa tabel.
- Aksi "Ubah" dan "Nonaktifkan/Hapus" ada di menu titik tiga di `PageHeader`.

### 6.4 Formulir (kendaraan, daftar, login)
- Satu kolom, lebar maksimum `max-w-md`, label di atas input, pesan galat di bawah input dengan `text-sm text-destructive`.
- Tombol aksi penuh lebar di mobile (`w-full sm:w-auto`).
- Input tanggal memakai `<input type="date">` bawaan peramban (tanpa pustaka kalender) pada MVP.

### 6.5 Verifikasi WA
- Langkah bernomor vertikal (1. Isi nomor, 2. Kirim kode, 3. Selesai) dengan satu langkah aktif.
- Kode ditampilkan besar (`text-3xl font-mono tracking-widest`) dalam kartu dengan tombol "Salin" dan "Buka WhatsApp".
- Status polling: teks "Menunggu pesan dari kamu..." dengan indikator kecil berputar; berhasil: ikon centang dan tombol "Lanjut".

### 6.6 Anggota
- Daftar baris sederhana: inisial, nama, peran (`Badge` netral), status WA ("Terverifikasi"/"Belum"). Owner melihat menu titik tiga per baris (keluarkan, jadikan Owner).
- Bagian "Undang anggota": tombol "Buat link undangan" menghasilkan `CopyField` dan teks "Berlaku 48 jam, sekali pakai".

## 7. Keadaan Antarmuka

| Keadaan | Aturan |
|---|---|
| Memuat | `Skeleton` berbentuk kartu; tidak memakai spinner layar penuh |
| Kosong | `EmptyState`, contoh dasbor: "Belum ada kendaraan" + "Tambahkan kendaraan pertama untuk mulai diingatkan" + tombol "Tambah kendaraan" |
| Galat form | Pesan di bawah field, fokus pindah ke field pertama yang salah |
| Galat sistem | Toast singkat: "Terjadi kesalahan. Coba lagi sebentar." Tanpa kode teknis |
| Berhasil | Toast sonner 3 detik, contoh "Kendaraan disimpan" |
| Tidak berwenang | Halaman sederhana "Kamu tidak punya akses ke halaman ini" + tombol "Kembali" |

## 8. Gaya Bahasa dan Format

- Kata ganti: "kamu" untuk pengguna; kalimat aktif, pendek.
- Tombol berupa kata kerja: "Simpan", "Tambah kendaraan", "Buat link undangan", "Tandai sudah dibayar".
- Tanggal: `12 Nov 2026` (date-fns `dd MMM yyyy`, locale `id`). Sisa hari: "5 hari lagi", "hari ini", "terlambat 3 hari".
- Plat ditampilkan dengan spasi: `L 1234 AB` (disimpan tanpa spasi).
- Tanpa emoji di antarmuka. Teks pesan WhatsApp mengikuti PRD bagian 8.

## 9. Aksesibilitas

- Kontras teks >= 4.5:1; elemen UI >= 3:1.
- Area sentuh minimal 44 x 44 px untuk tombol dan baris yang dapat diklik.
- Cincin fokus terlihat jelas (`ring-2 ring-ring ring-offset-2`) pada semua elemen interaktif; urutan tab logis.
- Semua input punya `<Label>` terhubung; galat dihubungkan lewat `aria-describedby`.
- Ikon yang berdiri sendiri memiliki `aria-label`; ikon dekoratif `aria-hidden`.
- `StatusBadge` selalu memuat teks status (tidak hanya warna).
- Atribut `lang="id"` pada `<html>`.

## 10. Gaya "Soft Modern Minimalis" dan Halaman Depan

### 10.1 Karakter
Dasarnya tetap minimalis (D-20), dengan lima unsur tambahan yang dipilih karena tidak merugikan keterbacaan dan kecepatan:
1. **Tipografi besar dan percaya diri** (judul tebal, ruang napas luas).
2. **Grid bento**: kartu berukuran beragam dalam satu grid rapi untuk menjelaskan banyak kelebihan sekaligus tanpa terasa seperti dinding teks.
3. **Sudut lebih membulat** di halaman depan (`rounded-2xl`, 16 px); di aplikasi tetap `rounded-lg`.
4. **Satu gradien lembut** hanya di latar hero.
5. **Visual khas produk**: mockup percakapan pengingat dibuat dari HTML/CSS, bukan foto atau gambar stok.

### 10.2 Token tambahan (halaman depan)

| Token | Terang | Gelap |
|---|---|---|
| `--accent-soft` | `221 90% 96%` | `221 40% 14%` |
| Gradien hero | dari `--accent-soft` (atas) ke `--background` (bawah), `bg-gradient-to-b` | sama |

Tidak ada warna atau gradien lain. Kontras teks tetap ≥ 4.5:1.

### 10.3 Tata letak halaman depan
Lebar konten `max-w-6xl`, jarak antarbagian `py-16 md:py-24`. Header lengket (tinggi 56 px): nama aplikasi di kiri, tombol "Masuk" (atau "Buka garasi") di kanan. Tautan lewati-ke-konten di paling atas untuk pembaca layar.

```
┌────────────────────────────────────────────┐
│ Garasi Keluarga                    [ Masuk ]│
├────────────────────────────────────────────┤
│  Pajak dan servis kendaraan       ┌────────┐│
│  keluarga, tak lagi terlewat.     │ chat   ││
│  Subjudul ...                     │ mockup ││
│  [ CTA primer ] Lihat cara kerja  └────────┘│
├────────────────────────────────────────────┤
│  Masalah:  [kartu] [kartu] [kartu]          │
├────────────────────────────────────────────┤
│  Cara kerja:  ① → ② → ③                     │
├────────────────────────────────────────────┤
│  Kelebihan (bento)                          │
│  ┌──────────────┐ ┌─────┐ ┌─────┐           │
│  │ Pengingat 3  │ │     │ │     │           │
│  │ tahap (2x)   │ └─────┘ └─────┘           │
│  └──────────────┘ ┌─────────────────┐       │
│  ┌─────┐ ┌─────┐  │ Balas di WA (2x)│       │
│  └─────┘ └─────┘  └─────────────────┘       │
├────────────────────────────────────────────┤
│  Privasi dan kendali · FAQ · CTA · Footer   │
└────────────────────────────────────────────┘
```

- Bento: 1 kolom di mobile, 2 kolom di `md`, 4 kolom di `lg`. Dua kartu terpenting ("Pengingat tiga tahap" dan "Balas langsung di WhatsApp") memakai lebar 2 kolom. Urutan baca di mobile mengikuti urutan penting.
- Kartu bento: `rounded-2xl border bg-card p-5`, ikon lucide 20 px dalam lingkaran `bg-accent-soft`, judul `text-base font-medium`, isi `text-sm text-muted-foreground`. Kartu "Segera hadir" memakai `Badge` netral dengan teks "Segera hadir".
- Judul `h1`: `text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight` (font judul). Hanya satu `h1` per halaman.
- Satu tombol primer per layar penuh; CTA diulang di akhir halaman.
- Status pendaftaran: di bawah CTA hero tampil teks kecil `text-sm text-muted-foreground` "{terisi} dari {maks} tempat terisi" dengan bar progres tipis (`h-1.5 rounded-full bg-muted`, isi `bg-primary`; bar punya `role="progressbar"` dan label teks). Bila penuh, CTA diganti kartu netral "Kuota penuh untuk saat ini" dan hanya tombol "Masuk" yang primer. Jangan memakai desain mendesak palsu (hitung mundur, kata "tinggal sedikit" kecuali benar).
- FAQ memakai elemen `<details>/<summary>` bawaan (aksesibel tanpa JavaScript).

### 10.4 Mockup chat di hero
- Komponen server `ChatMockup`: kartu `max-w-sm rounded-2xl border bg-card p-4 shadow-sm`, tiga gelembung: bot (kiri, `bg-muted`), pengguna (kanan, `bg-accent-soft` dengan teks `text-foreground`), bot (kiri, `bg-muted`). Teks diambil dari PRD bagian 8 (pengingat dua item, "1 SUDAH", konfirmasi).
- Gelembung netral: bukan warna hijau, logo, atau ikon WhatsApp.
- Dekoratif: `aria-hidden="true"`, dengan satu teks `sr-only` yang menjelaskan isi percakapan.
- Mode gelap mengikuti token.

### 10.5 Gerak
- Hanya CSS dan satu komponen klien kecil `Reveal` (IntersectionObserver): masuk dengan naik 8 px dan memudar dalam 300 ms, sekali per elemen. Dimatikan penuh saat `prefers-reduced-motion`.
- Hover kartu bento: naik 2 px, 150 ms. Tanpa parallax, tanpa carousel otomatis, tanpa animasi yang berjalan terus.

### 10.6 Pengamanan UX
- Konten utama tetap terbaca tanpa JavaScript dan tanpa animasi (elemen `Reveal` default terlihat bila JavaScript gagal).
- Tanpa pop-up, banner yang menutup konten, atau dark pattern.
- Area sentuh ≥ 44 px, cincin fokus jelas, urutan tab logis, kontras sesuai bagian 9.
- Performa: komponen server, tanpa pustaka animasi, tanpa gambar raster besar, font hanya bobot yang dipakai. Target di PRD 6.11.

### 10.7 Yang sengaja tidak dipakai
Glassmorphism, neumorphism, ilustrasi 3D, foto stok, latar bergerak, dan gradien di banyak tempat. Alasannya: mengurangi kontras dan keterbacaan, memberatkan perangkat dan jaringan, dan cepat terlihat usang.

## 11. Larangan untuk Agent

- Jangan menambah pustaka UI lain (MUI, Chakra, dll), pustaka animasi, atau pustaka kalender.
- Jangan memakai warna di luar token (termasuk `bg-blue-500` langsung); selalu lewat token atau kelas shadcn.
- Di dalam aplikasi: jangan membuat logo, ilustrasi, atau gambar latar. Halaman depan hanya boleh memakai mockup CSS/SVG inline yang ditetapkan di bagian 10, tanpa foto stok atau gambar raster besar.
- Jangan menambah navigasi sidebar atau bottom bar.
- Jangan memakai `localStorage` untuk data penting; status berasal dari server.
