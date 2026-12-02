# Deploy Worker (T9.2)

Panduan langkah demi langkah untuk menjalankan worker WhatsApp di produksi
(Koyeb atau Render) memakai `apps/worker/Dockerfile`.

Worker adalah satu-satunya proses yang mengirim pesan WhatsApp dan menerima
balasan (ARCHITECTURE.md bagian 1). Web tidak boleh dijadikan pengirim pesan.

## 1. Prasyarat

- Migrasi Supabase `0001`–`0009` sudah diterapkan di project produksi.
- Kunci `ENC_KEY_V1`, `ENC_KEY_CURRENT`, dan `HMAC_KEY` **sama persis** dengan
  yang dipakai web. Bila berbeda, worker tidak bisa mendekripsi data.
- SMTP Brevo sudah dibuat (T9.4). Di `NODE_ENV=production`, worker menolak
  start bila `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, dan
  `EMAIL_FROM` kosong.
- Nomor bot WhatsApp khusus (bukan nomor pribadi utama), dalam format `62...`.

## 2. Uji image secara lokal

Build dari **akar repo** (bukan dari `apps/worker`):

```bash
docker build -f apps/worker/Dockerfile -t garage-worker .
docker run --rm --env-file apps/worker/.env -p 8080:8080 garage-worker
```

Buka <http://localhost:8080/health>. Selama WhatsApp belum login, respons
`503` dengan `{"wa":"closed",...}` adalah **normal**. Setelah QR dipindai,
respons berubah menjadi `200` dengan `{"wa":"open",...}`.

> Jangan menambahkan `HEALTHCHECK` di Dockerfile: `/health` sengaja `503`
> sebelum WhatsApp terhubung, sehingga platform akan me-restart container
> terus-menerus. Pemantauan dilakukan cron-job.org (T9.3).

## 3. Environment Variables (wajib)

Isi di dashboard platform (bukan di image). Jangan commit nilai asli.

| Variabel | Keterangan |
|---|---|
| `SUPABASE_URL` | `https://hzaabcvwcjknucvwvjhc.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key (RAHASIA) |
| `ENC_KEY_V1` | base64 32 byte, sama dengan web |
| `ENC_KEY_CURRENT` | `v1` |
| `HMAC_KEY` | base64 32 byte, sama dengan web |
| `APP_URL` | `https://garasikita.vercel.app` |
| `ADMIN_EMAIL` | email penerima alert worker |
| `PORT` | `8080` (Koyeb/Render biasanya mengisi otomatis) |
| `SMTP_HOST` | `smtp-relay.brevo.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | login SMTP Brevo |
| `SMTP_PASS` | SMTP key Brevo |
| `EMAIL_FROM` | alamat pengirim yang terverifikasi di Brevo |
| `WA_PAIRING_PHONE` | opsional, nomor bot `62...` untuk login pairing code |
| `SEND_DELAY_MIN_SEC` / `SEND_DELAY_MAX_SEC` | opsional, default 30 / 60 |
| `DAILY_SEND_CAP` | opsional, default 100 |

`NODE_ENV=production` sudah di-set di image. Jangan menimpanya dengan nilai lain
di platform, kecuali Anda memang ingin melewati validasi SMTP (tidak disarankan).

## 4. Deploy ke Koyeb

1. Buka <https://app.koyeb.com> → **Create Service** → **GitHub**.
2. Pilih repo ini.
3. Isi:
   - **Builder**: Dockerfile.
   - **Dockerfile location**: `apps/worker/Dockerfile`.
   - **Build context / Work directory**: kosongkan (akar repo).
   - **Instance**: Free / Nano.
   - **Port**: `8080` (HTTP).
   - **Health check path**: `/health` (opsional; lihat catatan di bagian 2).
   - **Scaling**: min `1`, max `1` (jangan lebih dari satu worker; dua worker
     akan berebut pesan dan memicu balasan ganda).
4. Tambahkan **Environment Variables** dari tabel bagian 3.
5. Deploy dan tunggu status **Healthy** (boleh tetap *Starting* selama WhatsApp
   belum login; lihat log).
6. Buka URL publik worker + `/health`.

## 5. Deploy ke Render

1. Buka <https://dashboard.render.com> → **New → Web Service**.
2. Pilih repo ini.
3. Isi:
   - **Runtime**: Docker.
   - **Dockerfile Path**: `./apps/worker/Dockerfile`.
   - **Docker Context**: `.` (akar repo).
   - **Health Check Path**: `/health` (opsional).
   - **Instance Type**: Free.
4. Tambahkan **Environment Variables** dari tabel bagian 3.
5. Deploy. Catat URL `https://<nama>.onrender.com`.

> Free tier Render/Koyeb dapat tidur saat idle. cron-job.org memanggil
> `/health` tiap 5 menit (T9.3) untuk menjaganya tetap hidup dan mengirim email
> bila gagal.

## 6. Login WhatsApp pertama kali

1. Buka **Logs** service di dashboard platform.
2. Cari kode QR yang dicetak worker (teks, bukan gambar).
3. Di ponsel nomor bot: **WhatsApp → Perangkat tertaut → Tautkan perangkat**,
   lalu pindai QR. QR berlaku sekitar 20 detik; bila kedaluwarsa, restart
   service untuk mencetak QR baru.
4. Alternatif tanpa QR: set `WA_PAIRING_PHONE` ke nomor bot, lalu baca kode
   pairing di log dan masukkan di **Perangkat tertaut → Tautkan dengan nomor
   telepon**.
5. Verifikasi: `GET https://<worker-url>/health` mengembalikan `200` dan
   `{"wa":"open",...}`.

Sesi WhatsApp disimpan di tabel `baileys_auth` (Supabase), jadi tidak perlu
volume persisten. Worker yang di-restart tetap terhubung tanpa memindai ulang.

## 7. Verifikasi

- `/health` → `200`, `wa: "open"`, `oldestPendingSec` kecil.
- `/admin/status` di web menampilkan worker terjangkau (isi `WORKER_HEALTH_URL`
  di Vercel dengan `https://<worker-url>/health`).
- Kirim satu pesan uji dari cron harian atau tunggu pengingat berikutnya.
- Balas `BANTUAN` dari nomor terverifikasi; worker harus membalas.

## 8. Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| Container langsung berhenti | Env wajib kosong / SMTP belum diisi | Baca log: `Konfigurasi worker tidak valid` menyebut variabel yang salah |
| `wa: "closed"` terus | QR belum dipindai atau kedaluwarsa | Restart service, pindai QR baru |
| `loggedOut` di log | Sesi WhatsApp dicabut | Login ulang manual (QR/pairing code) |
| Worker restart berulang | Platform health check `/health` | Hapus health check platform; pakai cron-job.org |
| Pesan tidak terkirim | `DAILY_SEND_CAP` habis atau koneksi tertutup | Cek `/health` dan `/admin/status` |
| Dua balasan untuk satu pesan | Lebih dari satu instance worker | Set scaling min=max=1 |
| Data tidak terbaca | `ENC_KEY_*`/`HMAC_KEY` beda dengan web | Samakan nilainya, restart worker |
