# Prosedur Insiden Kebocoran Data

Panduan ini mengikuti kewajiban **UU No. 27 Tahun 2022 tentang Pelindungan Data
Pribadi (UU PDP)**, khususnya Pasal 46: pemberitahuan tertulis kepada subjek
data dan lembaga pelindungan data pribadi **paling lambat 3 × 24 jam** sejak
kegagalan pelindungan data diketahui.

## 1. Kenali tanda insiden

- Service role key, `ENC_KEY_*`, `HMAC_KEY`, `CRON_SECRET`, atau password SMTP
  terlihat di repo, log, chat, atau tangkapan layar.
- GitHub Secret scanning atau Supabase mengirim peringatan.
- Aktivitas aneh: lonjakan pesan WA keluar, akun admin tak dikenal, data
  berubah tanpa sebab, nomor bot mengirim pesan yang tidak dibuat sistem.
- Laporan dari pengguna atau peneliti keamanan (lihat `SECURITY.md`).

## 2. Batasi kerusakan (jam pertama)

1. Catat waktu insiden diketahui. Batas 3 × 24 jam dihitung dari sini.
2. Cabut rahasia yang bocor (lihat tabel di [key-rotation.md](key-rotation.md)):
   - Service role key bocor: buat key baru, pasang di Vercel/Render, cabut yang lama.
   - Kunci enkripsi/HMAC bocor: lakukan rotasi segera (bagian A/B).
   - Sesi WhatsApp bocor: logout perangkat di aplikasi WhatsApp bot, hapus
     `baileys_auth`, pairing ulang.
3. Bila perlu hentikan layanan sementara: Suspend worker di Render, atau
   aktifkan maintenance di Vercel.
4. Jangan menghapus log atau data yang menjadi bukti.

## 3. Selidiki

- Data apa yang terdampak (nomor WA, plat, nama pemilik, email, riwayat)?
- Berapa pengguna terdampak dan sejak kapan?
- Apakah data terenkripsi ikut bocor **bersama** kuncinya? Bila hanya
  ciphertext tanpa kunci, risiko jauh lebih kecil, tapi tetap dicatat.
- Sumber log: Supabase (Logs → API/Auth/Postgres), Vercel (Logs), Render (Logs),
  GitHub (Security tab).

## 4. Beri tahu (≤ 3 × 24 jam)

Pemberitahuan memuat (UU PDP Pasal 46 ayat 2):

1. Data pribadi yang terungkap.
2. Kapan dan bagaimana data terungkap.
3. Upaya penanganan dan pemulihan yang dilakukan.

Kirim ke:

- **Pengguna terdampak**: lewat email (dan WhatsApp bila aman), dengan saran
  tindakan, misalnya mengganti password.
- **Lembaga pelindungan data pribadi** sesuai ketentuan yang berlaku.
- Bila ada pengguna dari Uni Eropa: otoritas pengawas dalam 72 jam (GDPR Pasal 33).

Templat singkat:

> Subjek: Pemberitahuan insiden keamanan data GarasiKita
>
> Pada [tanggal, jam] kami menemukan [uraian singkat]. Data yang terdampak:
> [jenis data]. Kami telah [tindakan: mencabut kunci, menutup celah, dll.].
> Kami menyarankan Anda [tindakan]. Pertanyaan dapat dikirim ke [kontak].

## 5. Pulihkan dan pelajari

1. Perbaiki penyebab utama, tambahkan test atau pemeriksaan agar tidak terulang.
2. Pastikan rotasi kunci selesai (`pnpm rotate-keys` → `changed` 0, `failed` 0).
3. Tulis catatan insiden: kronologi, dampak, penyebab, perbaikan. Simpan secara
   pribadi, jangan di repo publik.
