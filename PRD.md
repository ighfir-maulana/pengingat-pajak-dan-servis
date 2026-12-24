# PRD: Pengingat Pajak & Servis Kendaraan Keluarga (via WhatsApp)

Versi 1.0 · 17 Oktober 2026 · Dokumen pendamping: ARCHITECTURE.md, DESIGN.md, TASKS.md, DECISIONS.md

> Aturan baca untuk AI agent: dokumen ini menjawab **apa** yang dibangun. Cara membangun ada di ARCHITECTURE.md. Bila PRD dan DECISIONS.md bertentangan, DECISIONS.md menang.

## 1. Ringkasan

Website pengingat pajak kendaraan (pajak tahunan dan penggantian STNK/pelat 5 tahunan) serta servis berkala. Pengingat dikirim lewat WhatsApp, dengan email sebagai cadangan. Pengguna berbagi satu "Garasi" bersama keluarga. Pengguna dapat membalas pesan WhatsApp (misalnya `1 SUDAH`) untuk menutup pengingat.

Masalah: tanggal pajak dan servis tersebar di STNK fisik dan ingatan masing-masing orang, sehingga sering terlewat dan berujung denda.

## 2. Tujuan dan Non-Goals

### Tujuan
- Tidak ada pajak kendaraan terdaftar yang terlambat tanpa pengguna sempat diingatkan.
- Pengingat dapat ditutup dengan membalas pesan WhatsApp.
- Seluruh anggota keluarga melihat dan mengelola kendaraan dalam satu garasi.
- Biaya operasional Rp0 untuk maksimal 30 pengguna.

### Non-Goals (jangan dibangun)
- Pelacakan kilometer/odometer.
- Pengecekan status pajak ke Samsat (tidak ada API publik; sistem percaya konfirmasi pengguna).
- Pembayaran pajak di dalam aplikasi.
- Penggunaan komersial atau berbayar, dan kapasitas di atas 30 pengguna (untuk saat ini).
- Aplikasi mobile native (cukup web responsif).
- Pengingat tambahan setelah H-1 (tidak ada H-0 atau pengingat terlambat).

## 3. Pengguna dan Peran

| Peran | Deskripsi | Hak |
|---|---|---|
| Owner | Pembuat garasi | Semua hak Member, plus: hapus kendaraan, undang/keluarkan anggota, transfer kepemilikan, hapus garasi |
| Member | Anggota keluarga yang diundang | Lihat garasi, tambah dan ubah kendaraan, tandai pajak sudah dibayar, atur preferensi pengingat sendiri |

Skala: maksimal 30 pengguna (kuota akun total, ditegakkan di server), sekitar 8-10 garasi, motor dan mobil. Bahasa antarmuka: Indonesia. Zona waktu tetap Asia/Jakarta (WIB) untuk MVP.

## 4. Fase Rilis

| Fase | Isi |
|---|---|
| MVP | Registrasi/login, verifikasi WA, garasi dan undangan, kendaraan manual, pengingat pajak H-30/H-7/H-1, balasan WA (SUDAH, TUNDA, BATAL, STATUS, STOP, MULAI, BANTUAN), email fallback, health check dan alert |
| v1.1 | Upload STNK + OCR dengan konfirmasi wajib, pengingat servis berkala berbasis waktu |
| Nanti | WhatsApp Cloud API, Web Push, pengaturan jam kirim |

## 5. Halaman (Sitemap)

| Rute | Tujuan | Akses |
|---|---|---|
| `/` | Halaman depan: penjelasan produk, cara kerja, kelebihan, privasi, FAQ (lihat 6.11) | Publik |
| `/login` | Masuk | Publik |
| `/register` | Daftar | Publik |
| `/verify-wa` | Onboarding: isi nomor WA dan verifikasi | Login |
| `/garages` | Daftar garasi, buat garasi baru | Login |
| `/garages/[id]` | Dasbor garasi: daftar kendaraan dan status | Anggota |
| `/garages/[id]/vehicles/new` | Tambah kendaraan | Anggota |
| `/garages/[id]/vehicles/[vid]` | Detail, ubah, riwayat | Anggota |
| `/garages/[id]/members` | Anggota dan undangan | Anggota (kelola: Owner) |
| `/invite/[token]` | Terima undangan | Login |
| `/settings` | Profil, status WA, preferensi, hapus akun | Login |
| `/privacy` | Kebijakan privasi | Publik |
| `/admin/status` | Status sistem (worker, outbox) | Hanya `ADMIN_EMAIL` |

## 6. Fitur dan Aturan Bisnis

### 6.1 Registrasi dan Login
- Email + password (Supabase Auth). Password minimal 8 karakter. Nama tampilan wajib.
- Pendaftaran terbuka untuk umum dan gratis sampai kuota akun total terisi (DECISIONS D-24 dan D-25). Kuota disimpan di tabel `app_settings` (`max_users` bawaan 30, dan `signup_open`) serta ditegakkan di database lewat trigger pada `auth.users`, sehingga pendaftaran langsung ke Supabase Auth pun tetap terkena batas (anon key Supabase bersifat publik).
- Slot terpakai = akun dengan email terverifikasi ditambah akun belum terverifikasi yang berumur kurang dari 24 jam. Akun belum terverifikasi lebih dari 24 jam dihapus otomatis. Form daftar dilindungi captcha (Cloudflare Turnstile). Saat kuota penuh atau pendaftaran ditutup, pendaftaran baru ditolak dengan pesan ramah ("Kuota pengguna saat ini sudah penuh" atau "Pendaftaran ditutup sementara"), termasuk bagi penerima link undangan. `ADMIN_EMAIL` tidak dikecualikan.
- Saat daftar, pengguna menyetujui kebijakan privasi (disimpan di `consents`).
- Setelah login pertama tanpa nomor WA terverifikasi, arahkan ke `/verify-wa`. Pengguna boleh melewati, tetapi dasbor menampilkan banner "Nomor WhatsApp belum terverifikasi" dan pengingat dikirim lewat email.

### 6.2 Verifikasi WhatsApp (opt-in oleh pengguna)
1. Pengguna memasukkan nomor WA (format `08...`, `+62...`, atau `62...`; dinormalisasi ke `62...`).
2. Sistem membuat kode 6 karakter huruf besar/angka (tanpa karakter membingungkan: tanpa `0 O 1 I`), berlaku 15 menit.
3. Halaman menampilkan instruksi: kirim `VERIF {KODE}` ke nomor bot (nomor bot ditampilkan, ada tombol "Buka WhatsApp" berupa tautan `wa.me`).
4. Worker menerima pesan, mencocokkan kode dan memastikan nomor pengirim sama dengan nomor yang diinput. Jika cocok, `wa_verified_at` diisi dan bot membalas konfirmasi.
5. Halaman melakukan polling status tiap 3 detik sampai terverifikasi atau kode kedaluwarsa (ada tombol "Buat kode baru").
- Aturan: bot **tidak pernah** mengirim pesan pertama ke nomor yang belum terverifikasi.

### 6.3 Garasi dan Undangan
- Pengguna membuat garasi (nama wajib, maks 40 karakter) dan otomatis menjadi Owner.
- Owner membuat link undangan: sekali pakai, kedaluwarsa 48 jam, dapat dicabut. Link disalin manual oleh Owner dan dibagikan lewat WhatsApp (tidak ada pengiriman otomatis).
- Penerima membuka `/invite/[token]`, login/daftar bila perlu, lalu bergabung sebagai Member.
- Member dapat keluar dari garasi. Owner tidak dapat keluar sebelum mentransfer kepemilikan ke anggota lain.
- Penerima pengingat: semua anggota garasi yang punya kontak aktif (lihat 6.5).

### 6.4 Kendaraan
Atribut:

| Atribut | Aturan |
|---|---|
| Jenis | `motor` atau `mobil` |
| Label | Wajib, maks 40 karakter (contoh: "Beat Ibu") |
| Plat | Wajib. Dinormalisasi huruf besar tanpa spasi/tanda hubung (contoh `L1234AB`). Unik dalam satu garasi |
| Nama pemilik di STNK | Opsional |
| Jatuh tempo pajak tahunan | Wajib (tanggal) |
| Jatuh tempo STNK/pelat 5 tahunan | Opsional (tanggal) |
| Aktif | Default true. Kendaraan nonaktif tidak menghasilkan pengingat |

- Tanggal yang sudah lewat boleh disimpan, dengan peringatan "Tanggal ini sudah lewat".
- Status tampilan dihitung dari sisa hari (lihat DESIGN.md): `Aman` (>30), `Segera` (8-30), `Mendesak` (0-7), `Terlambat` (<0).
- Menandai "sudah dibayar" dari web memakai aturan geser yang sama dengan balasan SUDAH (6.6).
- Hapus kendaraan hanya Owner, dengan dialog konfirmasi. Alternatif: nonaktifkan.

### 6.5 Mesin Pengingat
- Jadwal: sekali sehari pukul 08:00 WIB.
- Offset: H-30, H-7, H-1 terhadap setiap jatuh tempo (pajak tahunan dan STNK 5 tahunan).
- Catch-up: bila run terlewat, offset yang terlewat dibuat dalam masa toleransi 3 hari (tetap tidak lewat dari tanggal jatuh tempo).
- Penerima: anggota garasi dengan WA terverifikasi dan tidak STOP menerima via WhatsApp. Anggota tanpa WA aktif menerima via email bila `email_reminders` true.
- Satu pesan gabungan per penerima per hari berisi semua pengingat hari itu, bernomor urut (`1.`, `2.`, ...).
- Tidak boleh ada pesan ganda untuk pengingat yang sama.
- Tidak ada pengingat setelah jatuh tempo lewat.

### 6.6 Balasan WhatsApp
Perintah (tidak peka huruf besar/kecil, toleran spasi dan tanda baca):

| Perintah | Variasi | Fungsi |
|---|---|---|
| `SUDAH` | udah, done, selesai | Tandai pengingat selesai dan geser jatuh tempo |
| `TUNDA` | nanti, besok | Ingatkan lagi besok pukul 08:00 |
| `BATAL` | | Batalkan SUDAH terakhir (dalam 10 menit) |
| `STATUS` | | Ringkasan jatuh tempo terdekat |
| `STOP` | berhenti | Hentikan pengingat WA |
| `MULAI` | | Aktifkan kembali pengingat WA |
| `BANTUAN` | help, menu | Daftar perintah |
| `VERIF {KODE}` | | Verifikasi nomor (6.2) |

- Penargetan item: `{nomor} {perintah}` (contoh `1 SUDAH`). Tanpa nomor: bila hanya satu pengingat aktif, terapkan ke situ; bila lebih dari satu, bot bertanya "Maksudnya kendaraan yang mana?". Jika pengguna membalas dengan fitur reply (kutip) ke pesan pengingat, konteks diambil dari pesan yang dikutip.
- Aturan geser jatuh tempo setelah SUDAH:
  - Pajak tahunan: jatuh tempo lama + 1 tahun (bukan tanggal pembayaran).
  - STNK 5 tahunan: jatuh tempo lama + 5 tahun. Bila tanggalnya sama dengan jatuh tempo pajak tahunan, pajak tahunan ikut bergeser + 1 tahun.
  - Setiap pergeseran dicatat di `tax_events` dan dapat dibatalkan 10 menit via BATAL atau kapan saja lewat web (ubah tanggal).
- Pengirim yang tidak dikenal diabaikan (tanpa balasan), kecuali pesan `VERIF`.
- Pesan dari grup, status, atau diri sendiri diabaikan.

### 6.7 Email Fallback
- Dikirim bila pesan WA gagal 3 kali, atau penerima tidak punya WA aktif.
- Berisi detail pengingat dan tautan ke dasbor garasi. Tidak ada balasan via email.

### 6.8 Pengaturan Akun
- Ubah nama, nomor WA (memicu verifikasi ulang), toggle `Pengingat via email`, lihat status WA.
- Hapus akun: konfirmasi dengan mengetik "HAPUS". Data pribadi terhapus; Owner harus mentransfer atau menghapus garasinya dulu.

### 6.9 Upload STNK dengan OCR (v1.1)
- Foto dikirim ke Google Cloud Vision (`DOCUMENT_TEXT_DETECTION`), diparse menjadi plat dan tanggal.
- **Form konfirmasi selalu tampil**; field dengan confidence < 85% atau gagal diparse disorot.
- Foto tidak disimpan. Pengguna menyetujui sebelum upload. Batas 5 scan per pengguna per hari. Input manual selalu tersedia.

### 6.10 Pengingat Servis (v1.1)
- Item servis per kendaraan: nama (contoh "Ganti oli mesin"), interval dalam bulan, tanggal servis terakhir. Jatuh tempo = terakhir + interval. Berbasis waktu saja, tanpa kilometer.
- Saran bawaan per jenis kendaraan (DECISIONS Q-04) tampil saat menambah item; nama dan interval tetap bisa diubah, dan item kustom diperbolehkan.
- Formulir tambah kendaraan punya bagian opsional "Pengingat servis" (saran bawaan atau item kustom, maks 12), sehingga kendaraan dan servisnya tersimpan sekali jalan. Bila servis gagal disimpan, kendaraan tetap tersimpan dan pengguna diarahkan ke halaman detailnya.
- Offset pengingat: H-14 dan H-1, dikirim dalam ringkasan harian yang sama dengan pajak/STNK.
- Balasan SUDAH mencatat servis hari ini dan menghitung ulang jatuh tempo. BATAL (10 menit) dan tombol Urungkan di web mengembalikan servis terakhir.
- Servis tidak ikut hitungan Terlambat/Mendesak/Aman maupun kartu fokus dasbor; tampil di panel "Servis rutin" dan detail kendaraan.

### 6.11 Halaman Depan (`/`)

Tujuan: menjelaskan manfaat produk secara rinci dan mengarahkan pengunjung ke Masuk atau Daftar. Tata letak dan gaya visual ada di DESIGN.md bagian 10.

**Aturan konten (wajib, agar jujur):**
- Hanya fitur MVP yang dinyatakan tersedia. OCR STNK diberi label "Segera hadir"; pengingat servis sudah tersedia.
- Dilarang: klaim "tidak akan pernah terlewat", mengaku sebagai layanan resmi Samsat atau pemerintah, menyiratkan kemitraan resmi dengan WhatsApp, testimoni atau jumlah pengguna fiktif.
- Wajib menyebut batasan: tanggal diisi pengguna dan sistem tidak mengecek status ke Samsat; pengiriman bergantung pada ketersediaan WhatsApp (ada email cadangan).
- Jangan memakai logo WhatsApp sebagai logo produk atau menyiratkan kemitraan resmi. Ikon WhatsApp hanya boleh dipakai pada tombol atau tautan yang membuka atau menghubungkan WhatsApp dan di kepala mockup chat (periksa pedoman merek WhatsApp terbaru); mockup chat tidak meniru tampilan aplikasi WhatsApp.

**Perilaku:** pengguna yang sudah login melihat tombol utama "Buka garasi" (ke `/garages`). Pengunjung melihat "Masuk" dan status pendaftaran dari `signup_status()` (cache 60 detik): bila terbuka dan masih ada slot, CTA "Daftar gratis" disertai penghitung "{terisi} dari {maks} tempat terisi" (angka nyata); bila kuota penuh, CTA diganti teks "Kuota penuh untuk saat ini" dengan hanya tombol "Masuk"; bila pendaftaran ditutup (`signup_open` false), teks "Pendaftaran ditutup sementara".

**Bagian dan salinan (Bahasa Indonesia, nada ramah):**

1. **Hero**
   - Judul: "Pajak dan servis kendaraan keluarga, tak lagi terlewat."
   - Subjudul: "Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu kata, selesai."
   - CTA primer sesuai mode; CTA sekunder "Lihat cara kerjanya" (gulir ke bagian Cara kerja).
   - Visual: mockup chat berisi pesan pengingat, balasan "1 SUDAH", dan konfirmasi bot (teks dari bagian 8).
2. **Strip angka** (tiga angka): "3 pengingat sebelum jatuh tempo", "2 jenis: pajak dan STNK", "1 garasi untuk seluruh keluarga". Bagian "Masalah" dihapus (DESIGN.md versi 3.0).
3. **Cara kerja** (tiga langkah bernomor)
   - "Buat garasi dan tambahkan kendaraan."
   - "Undang keluarga lewat satu link."
   - "Terima pengingat di WhatsApp, balas untuk menutupnya."
4. **Kelebihan** (grid bento, delapan kartu, tiap kartu: ikon, judul, 1-2 kalimat rinci)
   - *Pengingat tiga tahap*: H-30, H-7, dan H-1 pukul 08:00 WIB. Semua kendaraanmu digabung dalam satu pesan, bukan banyak notifikasi.
   - *Balas langsung di WhatsApp*: ketik SUDAH, TUNDA, BATAL, atau STATUS. Jatuh tempo berikutnya dihitung otomatis.
   - *Garasi bersama keluarga*: Owner dan Member, undang lewat link sekali pakai yang berlaku 48 jam.
   - *Pajak tahunan dan 5 tahunan*: dua siklus dilacak terpisah untuk motor maupun mobil.
   - *Email cadangan*: bila WhatsApp bermasalah, pengingat tetap sampai lewat email.
   - *Privasi dijaga*: nomor WhatsApp, plat, dan nama pemilik tersimpan terenkripsi; hanya anggota garasi yang melihat datanya.
   - *Tanpa aplikasi tambahan*: berjalan di browser dan WhatsApp yang sudah kamu pakai.
   - *Segera hadir* (label khusus): isi data dari foto STNK (selalu kamu konfirmasi dulu).
5. **Privasi dan kendali** (tiga poin): data terenkripsi; kamu bisa berhenti menerima pesan kapan saja dengan membalas STOP; kamu bisa menghapus akun dan datamu. Tambahan setelah OCR aktif: foto STNK tidak disimpan.
6. **FAQ** (akordeon, enam pertanyaan)
   - Apakah berbayar? "Gratis. Kuota saat ini 30 pengguna; bila penuh, pendaftaran ditutup sementara."
   - Apakah terhubung ke Samsat? "Tidak. Tanggal kamu isi sendiri, dan sistem tidak mengecek status pajak."
   - Bagaimana kalau WhatsApp bermasalah? "Pengingat dikirim lewat email sebagai cadangan."
   - Siapa yang bisa melihat data kendaraan? "Hanya anggota garasi yang sama."
   - Bisakah berhenti menerima pesan? "Bisa. Balas STOP kapan saja."
   - Apakah nomor WhatsApp saya aman? "Disimpan terenkripsi dan tidak dibagikan ke pihak lain."
7. **CTA penutup** (ulang CTA hero) dan **footer** (tautan Kebijakan Privasi, tahun).

**Metadata dan kualitas:** `<title>` dan meta description Bahasa Indonesia, Open Graph dasar, `lang="id"`. Target mobile (4G): LCP < 2,5 detik; skor Lighthouse performa dan aksesibilitas ≥ 90. Halaman dirender di server dengan JavaScript klien seminimal mungkin.

## 7. User Flow

**A. Pengguna baru bergabung lewat undangan**
1. Membuka link undangan, diarahkan ke `/register`.
2. Daftar dan setujui kebijakan privasi.
3. Verifikasi WA di `/verify-wa`.
4. Otomatis masuk garasi pengundang sebagai Member, melihat dasbor.

**B. Owner menyiapkan garasi**
1. Daftar, verifikasi WA.
2. Buat garasi.
3. Tambah kendaraan (isi tanggal pajak).
4. Buat link undangan dan bagikan ke keluarga.

**C. Menerima dan menutup pengingat**
1. 08:00 WIB pesan masuk: daftar pengingat bernomor.
2. Pengguna membalas `1 SUDAH`.
3. Bot membalas konfirmasi dengan jatuh tempo baru dan opsi BATAL.
4. Dasbor menampilkan tanggal baru dan riwayat.

**D. Pesan WA gagal**
1. Worker mencoba 3 kali dengan jeda bertambah.
2. Gagal, email fallback dikirim.
3. Admin mendapat alert bila banyak kegagalan atau sesi WA terputus.

## 8. Template Pesan

Sumber teks yang berlaku: `packages/shared/src/messages.ts` (bot dan email pengingat) dan `docs/email-templates/` (email akun). Bagian ini menetapkan isi wajibnya.

Nada bot: seperti layanan pelanggan, sopan dan ringkas, emoji secukupnya, ditutup "Asisten GarasiKita". Email pengingat tanpa emoji; email akun hangat, dengan satu ikon di kepala, ditutup "Tim GarasiKita". Teks `{...}` diisi sistem. Penebalan memakai tanda bintang WhatsApp.

**Pengingat (WA)**
```
🔔 Halo {nama}, pengingat {topik} kendaraan garasi {garasi}:

1. {label} ({plat}): pajak tahunan jatuh tempo {tanggal} ({sisa})
2. {label} ({plat}): ganti STNK dan pelat 5 tahunan jatuh tempo {tanggal} ({sisa})
3. {label} ({plat}): {nama servis} jatuh tempo {tanggal} ({sisa})

*Cara membalas:*
• *1 SUDAH* bila sudah dibayar atau diservis
• *1 TUNDA* untuk diingatkan besok
• *STOP* untuk berhenti menerima pesan ini
```

- `{topik}`: gabungan `pajak`, `STNK`, dan `servis` sesuai isi pesan.
- `{sisa}`: dihitung dari tanggal hari pesan dibuat ("besok", "6 hari lagi", "hari ini"), bukan dari offset H-xx, agar tetap benar setelah TUNDA atau catch-up.

**Balasan bot**

| Situasi | Isi wajib |
|---|---|
| Verifikasi berhasil | Nomor terverifikasi; jadwal 08:00 WIB: pajak dan STNK H-30, H-7, H-1, servis H-14, H-1; perintah STATUS, BANTUAN, STOP |
| SUDAH (pajak) | Tercatat, jatuh tempo berikutnya, BATAL dalam 10 menit |
| SUDAH (STNK) | Seperti di atas dengan tanggal ganti STNK berikutnya, serta tanggal pajak bila ikut bergeser |
| SUDAH (servis) | Diservis hari ini, tanggal servis berikutnya, BATAL dalam 10 menit |
| TUNDA | Diingatkan lagi besok pukul 08:00 WIB |
| BATAL | Jatuh tempo kembali ke {tanggal} |
| BATAL tidak bisa | Tidak ada SUDAH yang bisa dibatalkan; batas 10 menit; arahkan ke web |
| STOP | Pengingat WhatsApp dihentikan; email tetap bisa dikirim; cara MULAI |
| MULAI | Pengingat WhatsApp aktif kembali |
| Ambigu | Tanyakan item yang mana, minta nomor urut |
| Nomor tidak ada | Nomor tidak ada di pesan terakhir, minta periksa |
| Tidak dikenal | Belum paham, daftar perintah singkat |
| Tidak ada pengingat aktif | Tidak ada pengingat yang menunggu balasan |
| STATUS | Tiga jatuh tempo terdekat dengan sisa hari; yang sudah lewat dijelaskan tidak diingatkan lagi |
| BANTUAN | Semua perintah dan jadwal pengingat |

**Email (fallback atau penerima tanpa WA aktif)**

Satu email per penerima per hari berisi semua pengingat hari itu, sama seperti pesan WA. Satu bentuk untuk semua kasus: daftar bernomor, termasuk bila hanya ada satu item. Email tidak memuat petunjuk balasan (tidak ada balasan via email).

```
Subjek (1 item):  Pengingat: {pajak|ganti STNK dan pelat|nama servis} {label} jatuh tempo {tanggal}
Subjek (>1 item): Pengingat: {n} jatuh tempo {topik} kendaraan, terdekat {tanggal}

Halo {nama},

Pengingat {topik} kendaraan garasi {garasi}:

1. {label} ({plat}): pajak tahunan jatuh tempo {tanggal} ({sisa})
2. {label} ({plat}): ganti STNK dan pelat 5 tahunan jatuh tempo {tanggal} ({sisa})

Buka garasi untuk menandai sudah dibayar atau diservis atau mengubah tanggal: {tautan}

{alasan}

GarasiKita
```

`{alasan}` bergantung pada penyebab email dikirim:

| `reason` | Teks |
|---|---|
| `wa_failed` | Email ini dikirim karena pesan WhatsApp tidak terkirim. |
| `no_wa` | Email ini dikirim karena nomor WhatsApp kamu belum terverifikasi atau pengingat WhatsApp dihentikan. Pengingat email bisa dimatikan di menu Pengaturan. |

Bila item berasal dari lebih dari satu garasi, item dikelompokkan di bawah nama garasi masing-masing (baris "garasi {garasi}" diganti judul per kelompok). Aturan yang sama berlaku untuk pesan WA. Item diurutkan dari jatuh tempo terdekat.

**Email akun (Supabase Auth)**

Verifikasi pendaftaran, reset password, konfirmasi perubahan email, serta notifikasi password dan email yang telah diubah. Semua berbahasa Indonesia; isi dan cara memasangnya ada di `docs/email-templates/`. Email reset menyebut bahwa link harus dibuka di browser yang sama.

## 9. Kriteria Penerimaan MVP

- [ ] Pengguna dapat daftar, login, logout.
- [ ] Verifikasi WA berhasil dari nomor yang benar dan ditolak dari nomor lain.
- [ ] Owner dapat membuat garasi dan link undangan; link kedaluwarsa dan sekali pakai.
- [ ] Member tidak dapat menghapus kendaraan atau mengelola anggota (diuji di UI dan RLS).
- [ ] Kendaraan dapat ditambah, diubah, dan statusnya tampil benar.
- [ ] Data `nomor_wa`, `plat`, `nama_pemilik` di database tidak terbaca (terenkripsi).
- [ ] Cron harian menghasilkan pengingat H-30/H-7/H-1 tanpa duplikat saat dipanggil dua kali.
- [ ] Pesan WA terkirim dengan jeda acak 30-60 detik antar pesan.
- [ ] Balasan `1 SUDAH`, `TUNDA`, `BATAL`, `STOP`, `MULAI`, `STATUS`, `BANTUAN` berfungsi.
- [ ] Kegagalan WA 3 kali memicu email fallback.
- [ ] Health check mendeteksi sesi WA terputus dan admin mendapat email.
- [ ] Hapus akun menghapus data pribadi.

## 10. Metrik Sukses

| Metrik | Target |
|---|---|
| Anggota yang menyelesaikan verifikasi WA | ≥ 80% |
| Pengingat terkirim sukses (WA atau email) | ≥ 95% |
| Pengingat yang ditindaklanjuti (SUDAH/TUNDA) | ≥ 70% |
| Nomor bot terblokir dalam 3 bulan | 0 |
| Sesi WA terputus tanpa alert dalam 1 jam | 0 kali |

## 11. Risiko Utama

| Risiko | Mitigasi |
|---|---|
| Nomor bot diblokir (Baileys tidak resmi) | Opt-in oleh pengguna, jeda acak 30-60 detik, volume kecil, nomor khusus bot, email fallback, abstraksi `NotificationProvider` |
| Sesi WA hilang/terputus | Auth state di Supabase, health check, alert, runbook login ulang |
| Worker tidur di free tier | Ping health check berkala; cadangan perangkat sendiri atau VPS murah |
| Kebocoran data pribadi | Enkripsi kolom, RLS, tanpa simpan foto STNK, log tanpa data sensitif |
| Salah paham perintah balasan | Nomor urut, konfirmasi, BATAL |
| Pendaftaran umum dihabiskan bot atau akun tidak aktif | Captcha Turnstile, kuota ditegakkan di database, akun belum terverifikasi dihapus setelah 24 jam, `signup_open` dapat dimatikan kapan saja |
