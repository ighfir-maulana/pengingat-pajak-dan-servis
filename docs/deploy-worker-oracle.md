# Deploy Worker di Oracle Cloud Always Free (T9.2)

Panduan khusus untuk menjalankan worker WhatsApp di VM Oracle Cloud Always
Free memakai Docker. Jalur ini gratis (hanya perlu kartu untuk verifikasi)
dan worker selalu hidup, berbeda dari free tier Render yang tidur saat idle.

Ringkasan: VM Ubuntu → Docker → image dari `apps/worker/Dockerfile` → port
`8080` → `/health`.

## 1. Buat instance

1. Masuk <https://cloud.oracle.com> → **Compute → Instances → Create instance**.
2. Isi:
   - **Name**: `garasikita-worker`
   - **Image**: Ubuntu 24.04 (atau 22.04), arsitektur **aarch64** bila memilih
     bentuk Ampere.
   - **Shape**: **VM.Standard.A1.Flex** (Ampere ARM) — Always Free sampai
     4 OCPU / 24 GB total. Untuk worker ini **1 OCPU / 4 GB** sudah lebih dari
     cukup.
   - Alternatif x86: **VM.Standard.E2.1.Micro** (1/8 OCPU, 1 GB RAM). Bisa,
     tetapi lebih sempit; aktifkan swap 1 GB bila memilih ini.
   - **Networking**: biarkan VCN default, pastikan **Assign a public IPv4
     address** dipilih.
   - **SSH keys**: unggah kunci publik Anda atau biarkan Oracle membuat
     pasangan kunci (unduh private key-nya).
3. Klik **Create** dan tunggu status **Running**. Catat **Public IP address**.

> Image `node:22-slim` mendukung ARM64, dan dependensi worker (esbuild,
> Baileys) tersedia untuk ARM64, jadi Ampere aman.

## 2. Buka port 8080 (dua lapis!)

Oracle memakai firewall cloud **dan** firewall di dalam VM. Keduanya harus
dibuka, kalau tidak koneksi dari luar akan timeout.

### 2a. Security List (cloud)

1. Buka instance → **Primary VNIC** → klik **Subnet** → **Security Lists** →
   **Default Security List**.
2. **Add Ingress Rules**:
   - **Source Type**: CIDR
   - **Source CIDR**: `0.0.0.0/0`
   - **IP Protocol**: TCP
   - **Destination Port Range**: `8080`
   - **Description**: `worker health`
3. Simpan.

### 2b. Firewall VM (iptables)

Oracle Ubuntu membawa aturan `REJECT` di akhir rantai INPUT. Sisipkan aturan
sebelum aturan itu.

```bash
sudo apt-get update
sudo apt-get install -y iptables-persistent

# Lihat nomor baris aturan REJECT
sudo iptables -L INPUT -n --line-numbers

# Sisipkan ACCEPT sebelum REJECT (contoh: sebelum baris 6)
sudo iptables -I INPUT 6 -p tcp --dport 8080 -j ACCEPT

# Simpan agar tetap ada setelah reboot
sudo netfilter-persistent save
```

Bila memakai Oracle Linux, gunakan firewalld:

```bash
sudo firewall-cmd --permanent --add-port=8080/tcp
sudo firewall-cmd --reload
```

## 3. Pasang Docker

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker "$USER"
```

Keluar dan masuk SSH lagi agar grup `docker` aktif, lalu cek:

```bash
docker --version
```

## 4. Ambil kode dan siapkan env

```bash
git clone <URL_REPO> ~/garasikita
cd ~/garasikita
```

Buat berkas env produksi (jangan di dalam repo, jangan di-commit):

```bash
sudo install -m 600 /dev/null /etc/garasikita-worker.env
sudo nano /etc/garasikita-worker.env
```

Isi sesuai `docs/deploy-worker.md` bagian 3. Nilai wajib:

```dotenv
SUPABASE_URL=https://hzaabcvwcjknucvwvjhc.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
ENC_KEY_V1=...
ENC_KEY_CURRENT=v1
HMAC_KEY=...
APP_URL=https://garasikita.vercel.app
ADMIN_EMAIL=...
PORT=8080
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
EMAIL_FROM=...
# Opsional: WA_PAIRING_PHONE=628...
```

> `NODE_ENV=production` sudah di-set di image. Worker menolak start bila SMTP
> kosong, jadi selesaikan T9.4 lebih dulu atau isi SMTP Brevo sekarang.

## 5. Build dan jalankan

Dari akar repo:

```bash
docker build -f apps/worker/Dockerfile -t garage-worker .
```

Build pertama di ARM bisa 3–8 menit. Setelah selesai:

```bash
docker run -d \
  --name garage-worker \
  --restart unless-stopped \
  --env-file /etc/garasikita-worker.env \
  -p 8080:8080 \
  garage-worker
```

Cek status dan log:

```bash
docker ps
docker logs -f garage-worker
```

## 6. Login WhatsApp

1. Di log, cari QR yang dicetak worker (teks).
2. Ponsel nomor bot: **WhatsApp → Perangkat tertaut → Tautkan perangkat** →
   pindai QR. QR berlaku ±20 detik; bila kedaluwarsa:
   `docker restart garage-worker` lalu pindai QR baru.
3. Alternatif: isi `WA_PAIRING_PHONE`, restart container, masukkan kode
   pairing yang muncul di log.

Sesi tersimpan di `baileys_auth` (Supabase), jadi restart container tidak
perlu memindai ulang.

## 7. Verifikasi

Dari komputer Anda:

```bash
curl -i http://<PUBLIC_IP>:8080/health
```

- `200` + `{"wa":"open",...}` → worker sehat.
- `503` + `{"wa":"closed",...}` → container hidup, WhatsApp belum login.

Lalu di Vercel, set:

```
WORKER_HEALTH_URL=http://<PUBLIC_IP>:8080/health
```

Redeploy web, buka `/admin/status`, dan pastikan worker terjangkau. Setelah
itu lanjut T9.3 (cron-job.org memanggil `/health` tiap 5 menit).

## 8. Update worker

```bash
cd ~/garasikita
git pull
docker build -f apps/worker/Dockerfile -t garage-worker .
docker stop garage-worker && docker rm garage-worker
docker run -d --name garage-worker --restart unless-stopped \
  --env-file /etc/garasikita-worker.env -p 8080:8080 garage-worker
```

Sesi WhatsApp tetap tersimpan, jadi tidak perlu scan ulang.

## 9. Operasional

| Kebutuhan | Perintah |
|---|---|
| Lihat log | `docker logs -f --tail 200 garage-worker` |
| Restart | `docker restart garage-worker` |
| Hentikan | `docker stop garage-worker` |
| Cek disk | `df -h` (image + log Docker bisa menumpuk) |
| Bersihkan image lama | `docker image prune -f` |
| Cek memori | `free -h` |

Log Docker dibatasi otomatis oleh driver `json-file`; bila perlu batasi:

```bash
docker run -d --name garage-worker --restart unless-stopped \
  --log-opt max-size=10m --log-opt max-file=3 \
  --env-file /etc/garasikita-worker.env -p 8080:8080 garage-worker
```

## 10. HTTPS (opsional, disarankan bila punya domain)

`cron-job.org` dan Vercel bisa memanggil HTTP, tetapi HTTPS lebih aman.
Dua pilihan:

### Cloudflare Tunnel (tanpa buka port)

1. Tambahkan domain ke Cloudflare.
2. Pasang `cloudflared` di VM, buat tunnel, arahkan hostname
   `worker.domainanda.com` ke `http://localhost:8080`.
3. Tutup port 8080 di Security List setelah tunnel berjalan.

### Caddy (butuh domain mengarah ke IP VM)

```bash
sudo apt-get install -y caddy
```

`/etc/caddy/Caddyfile`:

```
worker.domainanda.com {
  reverse_proxy localhost:8080
}
```

Lalu `sudo systemctl reload caddy`. Port 80/443 tetap perlu dibuka di
Security List dan iptables.

## 11. Catatan penting: reklamasi instance idle

Oracle dapat **mereklamasi instance Always Free yang dianggap idle** (CPU,
jaringan, dan memori rendah selama beberapa hari). Worker WhatsApp memang
sebagian besar idle, jadi ada risiko ini.

Mitigasi:
- Pilih shape kecil (1 OCPU / 4 GB) dan pantau email pemberitahuan Oracle.
- Simpan panduan Fly.io (`docs/deploy-worker.md` bagian 6) sebagai jalur
  pindah cepat bila instance tiba-tiba dimatikan.
- Jangan mencoba "mengakali" dengan beban buatan; risiko tetap ada.

## 12. Troubleshooting khas Oracle

| Gejala | Penyebab | Solusi |
|---|---|---|
| `curl` timeout dari luar | Security List belum dibuka | Bagian 2a |
| Masih timeout setelah Security List | iptables VM menolak | Bagian 2b, simpan dengan netfilter-persistent |
| `docker: permission denied` | Grup `docker` belum aktif | Logout/login SSH |
| Build gagal di ARM | Dependensi tanpa binari ARM64 | Pastikan memakai image resmi; jangan tambah paket native |
| Container langsung berhenti | Env tidak lengkap / SMTP kosong | `docker logs garage-worker` |
| `wa: "closed"` terus | QR kedaluwarsa | `docker restart`, pindai QR baru |
| Instance hilang sendiri | Reklamasi idle Oracle | Pindah ke Fly.io/VPS (bagian 11) |
