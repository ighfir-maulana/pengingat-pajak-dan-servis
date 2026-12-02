# Deploy Worker (T9.2)

Panduan langkah demi langkah untuk menjalankan worker WhatsApp di produksi
memakai `apps/worker/Dockerfile`.

Worker adalah satu-satunya proses yang mengirim pesan WhatsApp dan menerima
balasan (ARCHITECTURE.md bagian 1). Web tidak boleh dijadikan pengirim pesan.

> **Catatan Koyeb (2026):** setelah bergabung dengan Mistral AI, Koyeb beralih
> ke infrastruktur AI/agentic dan **menghentikan paket Free/Starter** untuk
> deployment aplikasi. Koyeb kini hanya untuk pelanggan Pro/Scale/Enterprise
> atau akses skala besar. Panduan ini karena itu memakai Render (free) atau
> Fly.io/VPS (berbayar murah) sebagai jalur utama.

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
| `PORT` | `8080` (sebagian platform mengisi otomatis) |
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

## 4. Pilihan hosting

Worker butuh proses yang **hidup terus** dan koneksi **WebSocket keluar** ke
WhatsApp. Platform serverless (Vercel, Cloud Run, Lambda) tidak cocok.

| Platform | Biaya | Kelebihan | Kekurangan |
|---|---|---|---|
| **Render** (Web Service, Docker) | Free (750 jam/bulan) | Tanpa kartu, setup cepat | Tidur setelah 15 menit idle; cold start ±50 detik; reconnect WhatsApp setiap bangun |
| **Fly.io** | ±US$2–3/bulan (kartu wajib) | Selalu hidup, WebSocket stabil, region Singapura | Perlu CLI dan kartu |
| **Railway** | ±US$5/bulan (Hobby) | Selalu hidup, Docker mudah | Lebih mahal dari Fly untuk 1 proses kecil |
| **Oracle Cloud Always Free** | Rp0 (kartu verifikasi) | VM ARM selalu hidup, resource besar | Setup manual (SSH, Docker, firewall) |
| **VPS murah** (Hetzner/Contabo/IDCloudHost) | ±Rp20–60 ribu/bulan | Kendali penuh, selalu hidup | Perlu perawatan OS |
| **Perangkat sendiri** (PC/Raspberry Pi) | Rp0 | Tanpa biaya bulanan | Butuh listrik+internet stabil; akses publik lewat Cloudflare Tunnel |
| **Koyeb** | Berbayar (Pro/Scale) | Setup mudah | Free/Starter sudah dihentikan |

Rekomendasi: **Render free** untuk uji coba keluarga (T9.5), lalu pindah ke
**Fly.io** atau **Oracle Always Free** bila ingin selalu hidup tanpa tidur.

## 5. Deploy ke Render (free)

1. Buka <https://dashboard.render.com> → **New → Web Service**.
2. Pilih repo ini.
3. Isi:
   - **Runtime**: Docker.
   - **Dockerfile Path**: `./apps/worker/Dockerfile`.
   - **Docker Context**: `.` (akar repo).
   - **Health Check Path**: kosongkan (lihat catatan bagian 2).
   - **Instance Type**: Free.
4. Tambahkan **Environment Variables** dari tabel bagian 3.
5. Deploy. Catat URL `https://<nama>.onrender.com`.
6. Login WhatsApp (bagian 9).

Free tier tidur setelah 15 menit tanpa trafik masuk. cron-job.org memanggil
`/health` tiap 5 menit (T9.3) untuk menjaganya bangun. Bila tetap tidur,
worker akan reconnect otomatis saat dibangunkan karena sesi tersimpan di
Supabase.

## 6. Deploy ke Fly.io (selalu hidup, murah)

1. Pasang `flyctl`: <https://fly.io/docs/flyctl/install/> lalu `fly auth signup`
   (kartu wajib, ada kuota kecil gratis untuk percobaan).
2. Dari **akar repo**:
   ```bash
   fly launch --no-deploy --dockerfile apps/worker/Dockerfile --name garasikita-worker --region sin
   ```
3. Periksa `fly.toml` yang dibuat. Pastikan:
   ```toml
   [http_service]
     internal_port = 8080
     force_https = true
     auto_stop_machines = false
     auto_start_machines = false
     min_machines_running = 1

   [[vm]]
     size = "shared-cpu-1x"
     memory = "256mb"
   ```
   `auto_stop_machines = false` penting agar WhatsApp tidak putus setiap idle.
4. Isi secrets (jangan lewat `fly.toml`):
   ```bash
   fly secrets set SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
     ENC_KEY_V1=... ENC_KEY_CURRENT=v1 HMAC_KEY=... \
     APP_URL=https://garasikita.vercel.app ADMIN_EMAIL=... \
     SMTP_HOST=smtp-relay.brevo.com SMTP_PORT=587 \
     SMTP_USER=... SMTP_PASS=... EMAIL_FROM=...
   ```
5. Deploy:
   ```bash
   fly deploy
   ```
6. Cek `https://garasikita-worker.fly.dev/health`, lalu login WhatsApp
   (bagian 9). Log: `fly logs`.

> Satu mesin saja. Jangan menaikkan jumlah mesin; dua worker akan berebut
> pesan dan memicu balasan ganda.

## 7. Deploy ke Oracle Cloud Always Free / VPS

**Oracle Cloud Always Free** punya panduan langkah demi langkah tersendiri:
[`docs/deploy-worker-oracle.md`](./deploy-worker-oracle.md) — mencakup
pembuatan VM Ampere, dua lapis firewall Oracle (Security List + iptables),
Docker, login WhatsApp, update, HTTPS opsional, dan risiko reklamasi instance
idle.

Untuk VPS lain (Hetzner, Contabo, IDCloudHost) langkahnya sama dengan bagian
"Pasang Docker" dan "Build dan jalankan" di panduan Oracle:

```bash
curl -fsSL https://get.docker.com | sh
git clone <repo> && cd <repo>
docker build -f apps/worker/Dockerfile -t garage-worker .
docker run -d --name garage-worker --restart unless-stopped \
  --env-file /etc/garasikita-worker.env -p 8080:8080 garage-worker
```

Buka hanya port yang diperlukan (idealnya di belakang reverse proxy HTTPS),
jangan pernah membuka port database. Untuk perangkat sendiri, gunakan
Cloudflare Tunnel gratis agar `/health` punya URL HTTPS yang bisa dipanggil
cron-job.org.

## 8. Koyeb (opsional, berbayar)

Jika Anda memakai Koyeb Pro/Scale: **Create Service → GitHub**, builder
Dockerfile, path `apps/worker/Dockerfile`, build context akar repo, port HTTP
`8080`, scaling min=max=1, lalu isi env dari tabel bagian 3. Jangan pasang
health check platform (lihat catatan bagian 2).

## 9. Login WhatsApp pertama kali

1. Buka **Logs** service di dashboard platform (Render: **Logs**; Fly:
   `fly logs`; VPS: `docker logs -f garage-worker`).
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

## 10. Verifikasi

- `/health` → `200`, `wa: "open"`, `oldestPendingSec` kecil.
- `/admin/status` di web menampilkan worker terjangkau (isi `WORKER_HEALTH_URL`
  di Vercel dengan `https://<worker-url>/health`).
- Kirim satu pesan uji dari cron harian atau tunggu pengingat berikutnya.
- Balas `BANTUAN` dari nomor terverifikasi; worker harus membalas.

## 11. Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| Container langsung berhenti | Env wajib kosong / SMTP belum diisi | Baca log: `Konfigurasi worker tidak valid` menyebut variabel yang salah |
| `wa: "closed"` terus | QR belum dipindai atau kedaluwarsa | Restart service, pindai QR baru |
| `loggedOut` di log | Sesi WhatsApp dicabut | Login ulang manual (QR/pairing code) |
| Worker restart berulang | Platform health check `/health` | Hapus health check platform; pakai cron-job.org |
| Worker sering reconnect | Free tier tidur (Render) | Tambah ping cron-job.org, atau pindah ke Fly.io/VPS |
| Pesan tidak terkirim | `DAILY_SEND_CAP` habis atau koneksi tertutup | Cek `/health` dan `/admin/status` |
| Dua balasan untuk satu pesan | Lebih dari satu instance worker | Set scaling min=max=1 |
| Data tidak terbaca | `ENC_KEY_*`/`HMAC_KEY` beda dengan web | Samakan nilainya, restart worker |
