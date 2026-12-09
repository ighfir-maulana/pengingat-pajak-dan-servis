# DECISIONS: Keputusan yang Sudah Dikunci

Versi 1.0 · 17 Oktober 2026 · Pendamping: PRD.md, ARCHITECTURE.md, DESIGN.md, TASKS.md

> Untuk AI agent: dokumen ini adalah sumber kebenaran tertinggi. Bila dokumen lain bertentangan, ikuti dokumen ini. Jangan mengubah keputusan di sini; bila perlu mengubah, berhenti dan minta pemilik proyek memperbaruinya (lihat bagian 5).

## 1. Keputusan Terkunci (dikonfirmasi pemilik proyek)

| ID | Keputusan | Alasan singkat |
|---|---|---|
| D-01 | Pengiriman WhatsApp memakai **Baileys** (tidak resmi), bukan WhatsApp Cloud API, untuk MVP | Biaya Rp0 |
| D-02 | Pembatasan laju pesan keluar: jeda **acak 30-60 detik** antar pesan | Mengurangi risiko pemblokiran nomor |
| D-03 | Wajib ada lapisan abstraksi `NotificationProvider` agar kanal dapat diganti (Cloud API, email, Web Push) | Siap berkembang saat pengguna bertambah |
| D-04 | **Email fallback** tersedia sejak MVP | Pengingat tetap sampai bila WA gagal |
| D-05 | Auth state Baileys disimpan di **Supabase**, selama tidak menambah biaya server | Sesi tidak hilang saat worker restart |
| D-06 | Health check dan alert admin wajib ada | Sesi WA terputus harus cepat diketahui |
| D-07 | Host worker: **free tier cloud** (Koyeb/Render). Cadangan: perangkat sendiri atau VPS murah bila tidak stabil | Biaya Rp0 |
| D-08 | Pengguna: **terbuka untuk umum dan gratis, maksimal 30 pengguna** (kuota akun total); produk tetap berorientasi keluarga lewat garasi bersama. Sempat "keluarga saja" dan sempat 20 (v1.7); diperbarui 24 Okt 2026 | Menentukan skala dan risiko |
| D-09 | Jenis kendaraan: **motor dan mobil** | |
| D-10 | **Tanpa pelacakan kilometer** di MVP | Pengguna jarang memperbarui odometer |
| D-11 | Budget: sebisa mungkin **Rp0**; ada budget kecil untuk kebutuhan mendesak | |
| D-12 | Nomor bot WhatsApp khusus **sudah tersedia** | |
| D-13 | Hanya **Owner** yang boleh menghapus kendaraan | |
| D-14 | **Tidak ada** pengingat tambahan setelah H-1 (hanya H-30, H-7, H-1 dan TUNDA dari pengguna) | |
| D-15 | Jadwal pengingat: H-30, H-7, H-1 pukul **08:00 WIB** lewat cron-job.org | |
| D-16 | Enkripsi kolom **AES-256-GCM** untuk `nomor_wa`, `nomor_plat`, `nama_pemilik`, dengan blind index (HMAC) untuk pencarian | Data pribadi |
| D-17 | Stack: Next.js (TypeScript) di Vercel Free; Supabase (PostgreSQL, RLS, Email/Password Auth); Cloud Vision untuk OCR | Ditetapkan sejak awal |
| D-18 | Garasi bersama dengan peran **Owner/Member** lewat link undangan | |
| D-19 | Rilis bertahap: MVP lalu v1.1 (OCR STNK dan servis berkala) | Menurunkan risiko |
| D-20 | Gaya visual: **GarasiKita Navy & Kuning** (navy `#0F172A`, abu-abu slate, aksen kuning `#FACC15` dengan turunan krem `#FEF3C7` untuk area luas, merah hanya untuk Terlambat dan aksi destruktif; Plus Jakarta Sans; kartu putih radius besar; sisa hari berukuran besar). Dirinci di DESIGN.md versi 3.0 dan prototipe `prototype/dasbor.html`, `prototype/landing.html`. Menggantikan Civic Mobility (versi 2.0), Soft Modern Minimalis, dan "minimalis, bersih, modern". Diperbarui 9 Des 2026 | Tinjauan prototipe pemilik proyek: palet lama terlalu ramai dan membingungkan |
| D-21 | OCR: form konfirmasi **selalu tampil**; foto STNK tidak disimpan | Akurasi dan privasi |
| D-22 | Pesan keluar hanya ke nomor yang **sudah diverifikasi** lewat pesan masuk dari pengguna (opt-in) | Kepatuhan dan anti-ban |
| D-23 | Dokumen dikerjakan dengan opencode memakai model DeepSeek V4 Pro; tugas dibuat kecil dan berurutan | Alur kerja pemilik proyek |
| D-24 | Pendaftaran **terbuka untuk umum sampai 30 slot terisi**, gratis. Setelah penuh atau `signup_open` dimatikan, pendaftaran ditutup dan halaman depan menampilkan statusnya. Link undangan hanya untuk bergabung ke garasi (penerima tetap butuh slot). Menggantikan keputusan "hanya lewat undangan" | Dikonfirmasi 24 Okt 2026 |
| D-25 | Kuota akun total **30**, ditegakkan **di database** (trigger `BEFORE INSERT` pada `auth.users`, nilai di `app_settings.max_users`), bukan variabel lingkungan, agar pendaftaran langsung ke Supabase Auth pun terkena batas; `ADMIN_EMAIL` tidak dikecualikan | Menjaga batas gratis; dikonfirmasi 24 Okt 2026 |

## 2. Keputusan Default (dipilih oleh Claude, belum dikonfirmasi; boleh diubah)

Agent boleh mengikutinya. Pemilik proyek boleh mengubahnya kapan saja (bagian 5).

| ID | Default | Catatan |
|---|---|---|
| X-01 | Struktur **monorepo pnpm** (`apps/web`, `apps/worker`, `packages/shared`) | Kode enkripsi, tipe, dan logika tanggal dipakai bersama; konteks tunggal memudahkan agent |
| X-02 | UI: Tailwind CSS + shadcn/ui + lucide-react + sonner | Lihat DESIGN.md |
| X-03 | Zona waktu **tetap Asia/Jakarta (WIB)** untuk MVP; kolom `timezone` disimpan tetapi belum dipakai | Keluarga diasumsikan di WIB |
| X-04 | Setelah `STOP` di WhatsApp, pengingat tetap dikirim lewat **email** bila `email_reminders` aktif | Tujuan produk: tidak ada pajak terlewat |
| X-05 | Penyedia email: **Brevo** (SMTP relay gratis) | Tidak mewajibkan domain sendiri; verifikasi kuota terbaru |
| X-06 | Link undangan dibagikan **manual** oleh Owner (disalin), tidak dikirim otomatis | Mengurangi volume pesan |
| X-07 | `stnk_5y_due` bersifat **opsional** | Tidak semua pengguna tahu tanggalnya |
| X-08 | Saat SUDAH untuk STNK 5 tahunan dan tanggalnya sama dengan pajak tahunan, pajak tahunan ikut bergeser +1 tahun | Pembayaran 5 tahunan mencakup pajak tahun itu |
| X-09 | Masa toleransi catch-up cron: 3 hari | Mengatasi cron yang terlewat |
| X-10 | Batas harian pesan WA: 100 | Jauh di atas kebutuhan 30 pengguna |
| X-11 | Balasan bot memakai jeda 2-5 detik dan maksimal 20 per pengirim per jam | Respons tetap terasa manusiawi |
| X-12 | Pengirim tidak dikenal diabaikan (tanpa balasan), kecuali `VERIF` | Menghindari spam dan pemicu pemblokiran |
| X-13 | Penyimpanan data: pesan masuk dan outbox terkirim dibersihkan setelah 30 hari | Minimalkan data |
| X-14 | Kendaraan dengan jatuh tempo yang sudah lewat tidak dikirimi pengingat tambahan | Konsisten dengan D-14 |
| X-20 | Anti-bot dan penghematan slot: **Cloudflare Turnstile** pada form daftar (lewat CAPTCHA protection Supabase Auth), *Confirm email* aktif, slot dihitung dari akun terverifikasi ditambah belum terverifikasi berumur < 24 jam, akun belum terverifikasi > 24 jam dihapus cron, penghitung kuota nyata di halaman depan (cache 60 detik) | Mencegah bot menghabiskan 30 slot; usulan 24 Okt 2026, mohon konfirmasi |
| X-19 | Penyesuaian desain (DESIGN.md bagian 12, versi 3.0, dikonfirmasi pemilik proyek 9 Des 2026): token `--whatsapp*` dan `--warning` dihapus, diganti `--accent` kuning dan `--cream`; empat status tetap (Aman dan Segera abu-abu, Mendesak krem dengan garis kiri kuning, Terlambat merah solid); dasbor memakai kartu fokus, strip kendaraan, dan daftar jatuh tempo berkelompok; latar titik halus `radial-gradient` diizinkan sebagai satu-satunya gradien; hanya mode terang; masker plat satu input; elemen di luar PRD (avatar penugasan kendaraan, nominal Rp, km, tombol Test Notifikasi, **panel Aktivitas keluarga**) tidak dibangun | Panel Aktivitas ditunda karena PRD hanya mengenal riwayat per kendaraan (`tax_events`); lihat Q-08 |
| X-21 | Servis rutin (menjawab Q-04, Des 2026): berbasis **waktu (bulan) saja**, tanpa kilometer; interval konservatif agar setara "km atau bulan, mana yang lebih dulu". Saran bawaan **motor**: ganti oli mesin 3 bln, servis berkala 6 bln, oli gardan 6 bln, minyak rem 24 bln. **Mobil**: oli mesin 6 bln, servis berkala 6 bln, rotasi ban 6 bln, minyak rem 24 bln, air radiator 24 bln, cek aki 6 bln. Pengguna memilih saran lalu boleh mengubah nama/interval, atau membuat item kustom. Pengingat H-14 dan H-1 dalam ringkasan harian yang sama; servis tidak masuk hitungan status dasbor. Dasar: artikel Moladin dan Carmudi (motor: oli 2.000-4.000 km, Yamaha 7 dan 12 bln, gardan ±8.000 km), Auto2000 (mobil: 6 bln atau 5.000-10.000 km), AAA/USAA (minyak rem dan coolant ±2 tahun, aki dicek tiap 6 bln). Angka umum, bukan pengganti buku servis kendaraan; interval resmi Honda mobil belum ditemukan | Usulan dari riset web; mohon konfirmasi |
| X-18 | Next.js 16: pakai konvensi **`proxy.ts`** (ekspor `proxy`), bukan `middleware.ts`. Proxy hanya untuk refresh sesi dan redirect; setiap server action/route handler data memeriksa sesi sendiri | `middleware.ts` sudah deprecated; usulan 17 Okt 2026 menanggapi catatan agent pada T3.1, mohon konfirmasi |
| X-17 | Paket `shared` punya dua entry point: `@garage/shared` (aman untuk browser dan server, tanpa crypto) dan `@garage/shared/crypto` (khusus server, di web hanya lewat wrapper ber-`server-only`) | Komponen klien butuh `normalizePhone`, `normalizePlate`, `formatPlate`, `statusFor`; usulan 17 Okt 2026 menanggapi catatan agent pada T1.3/T1.8, mohon konfirmasi |
| X-16 | Email pengingat berbentuk **satu email gabungan per penerima per hari** (daftar bernomor, sama untuk 1 atau banyak item), dengan footer sesuai `reason` (`wa_failed` atau `no_wa`). Item lintas garasi dikelompokkan per garasi (berlaku juga untuk pesan WA). Baris WA menyimpan `payload.email` siap pakai untuk fallback | Konsisten dengan pesan WA gabungan; usulan 17 Okt 2026 menanggapi catatan agent pada T1.7, mohon konfirmasi |
| X-15 | Supabase: opsi *Automatically expose new tables and functions* **dimatikan**; akses lewat **GRANT eksplisit + RLS di semua tabel**. `anon` tanpa akses tabel; tabel internal hanya `service_role`; UPDATE `profiles` oleh pengguna dibatasi ke kolom `display_name` dan `email_reminders` | Dua lapis pertahanan; usulan 17 Okt 2026 menanggapi pertanyaan pemilik proyek, mohon konfirmasi |

## 3. Larangan untuk Agent

- Dilarang mengganti Baileys, Supabase, Next.js, atau library inti tanpa perubahan di dokumen ini.
- Dilarang mengirim pesan WhatsApp ke nomor yang belum terverifikasi.
- Dilarang menyimpan foto STNK atau mencatat data sensitif (nomor WA, plat, nama pemilik, isi pesan) di log atau tabel tanpa enkripsi.
- Dilarang mengekspos `SUPABASE_SERVICE_ROLE_KEY`, `ENC_KEY_*`, `HMAC_KEY`, `CRON_SECRET` ke browser atau repositori.
- Dilarang membuat endpoint cron yang tidak idempoten atau tanpa autentikasi.
- Dilarang menegakkan kuota pendaftaran hanya di UI atau server action; kuota wajib ditegakkan di database (D-25).
- Dilarang membangun fitur yang masuk Non-Goals (PRD bagian 2): pelacakan km, verifikasi status ke Samsat, pembayaran, aplikasi native.
- Dilarang menambah dependency, warna, atau font di luar ARCHITECTURE.md dan DESIGN.md.
- Dilarang melewati RLS dengan service role di kode yang dijalankan atas nama pengguna.

## 4. Pertanyaan Terbuka (belum perlu diputuskan sekarang)

| ID | Pertanyaan | Kapan perlu |
|---|---|---|
| Q-01 | Format identitas pengirim WhatsApp (JID biasa atau `@lid`) di akun bot sebenarnya | Tugas T7.10 |
| Q-02 | Apakah free tier worker yang dipilih benar-benar menyala terus (tidak tidur)? | Tugas T9.2 |
| Q-03 | Apakah perlu domain sendiri untuk pengiriman email yang lebih terpercaya? | Setelah uji coba keluarga |
| ~~Q-04~~ | ~~Daftar jenis dan interval servis bawaan~~ **Terjawab (Des 2026):** lihat X-21 | Selesai |
| Q-05 | Kapan pindah ke WhatsApp Cloud API atau VPS berbayar | Bila pengguna > 30 atau nomor bot kena pembatasan |
| Q-06 | Perlu daftar tunggu saat kuota penuh, dan bagaimana kebijakan akun yang lama tidak aktif (dihapus untuk membebaskan slot)? | Setelah uji coba |
| Q-07 | Apakah fitur dari brief desain yang belum ada di PRD akan ditambahkan: tombol "Test Notifikasi" / "Kirim Notifikasi WA" (pesan sesuai permintaan: kuota dan risiko pemblokiran), penugasan anggota per kendaraan, nominal pajak (Rp)? | Setelah MVP |

| Q-08 | Perlu panel "Aktivitas keluarga" di dasbor (siapa menandai bayar, siapa bergabung, kendaraan ditambah)? PRD baru mengenal riwayat per kendaraan; panel lintas garasi butuh sumber data dan aturan privasi baru | Setelah MVP |

## 5. Cara Mengubah Keputusan

1. Pemilik proyek menambahkan baris baru atau mengubah status baris di dokumen ini, dengan tanggal perubahan di kolom catatan.
2. Dokumen lain (PRD, ARCHITECTURE, DESIGN, TASKS) diperbarui agar konsisten.
3. Agent yang menemukan konflik atau kebutuhan perubahan **berhenti dan bertanya**; agent tidak mengubah dokumen ini sendiri.

## 6. Riwayat Perubahan

| Tanggal | Perubahan |
|---|---|
| 17 Oktober 2026 | Versi 1.0: keputusan awal dari sesi perencanaan PRD |
| 17 Oktober 2026 | Versi 1.1: tambah X-15 (GRANT eksplisit + RLS); ARCHITECTURE bagian 6 dan 15, TASKS T0.3, T2.2, T2.3, T3.4, T3.5 disesuaikan |
| 17 Oktober 2026 | Versi 1.2: tambah X-16 (email gabungan banyak item); PRD bagian 8, ARCHITECTURE bagian 5 dan 9, TASKS T1.7 dan T6.1 disesuaikan |
| 17 Oktober 2026 | Versi 1.3: tambah X-17 (entry point `@garage/shared/crypto` terpisah); ARCHITECTURE bagian 14 dan TASKS T1.8 disesuaikan |
| 17 Oktober 2026 | Versi 1.4: tambah X-18 (`proxy.ts` pengganti `middleware.ts`); ARCHITECTURE bagian 3 dan TASKS T2.4, T3.1 disesuaikan |
| 24 Oktober 2026 | Versi 1.5: tambah X-19 (gaya Soft Modern Minimalis, halaman depan) dan X-20 (pendaftaran `invite_only`), Q-06; PRD 6.1, 6.11, sitemap; DESIGN bagian 3, 10, 11; TASKS T3.6-T3.9 dan T4.6 |
| 24 Oktober 2026 | Versi 1.6: X-20 dikonfirmasi dan naik menjadi D-24 (pendaftaran hanya lewat undangan); Q-06 ditutup |
| 24 Oktober 2026 | Versi 1.7: batas pengguna diubah dari 30 menjadi 20 (D-08), tambah D-25 (kuota akun `MAX_USERS`); PRD bagian 2, 3, 6.1, 6.11; TASKS T4.6; ARCHITECTURE bagian 4 disesuaikan |
| 24 Oktober 2026 | Versi 1.8: batas pengguna dikembalikan dari 20 ke 30 (D-08, D-25, X-10); PRD bagian 2, 3, 6.1, 6.11; ARCHITECTURE bagian 4; TASKS T4.6 disesuaikan |
| 24 Oktober 2026 | Versi 1.9: pendaftaran terbuka untuk umum sampai 30 slot (D-08, D-24, D-25 diperbarui; tambah X-20 dan Q-06); PRD 6.1, 6.11, risiko; ARCHITECTURE bagian 4, 5, 9.1; DESIGN 10.3; TASKS T3.7 dan T4.6 |
| 29 Oktober 2026 | Versi 2.0: DESIGN.md ditulis ulang dari brief GarasiKita Civic Mobility (D-20 diganti, X-19 diganti dengan daftar penyesuaian, tambah Q-07); PRD 6.11 (aturan merek WhatsApp); TASKS T0.4, T3.3, T3.6, T3.7, T5.1, T5.2 disesuaikan |
| 9 Desember 2026 | Versi 2.1: DESIGN.md versi 3.0 (Navy & Kuning) dari prototipe yang disetujui; D-20 dan X-19 diperbarui, tambah Q-08 (panel Aktivitas ditunda); kode web disesuaikan |
