# Rotasi Kunci Enkripsi

Data sensitif (nomor WhatsApp, plat, nama pemilik, isi pesan, payload outbox,
dan kunci sesi WhatsApp) dienkripsi AES-256-GCM dengan kunci `ENC_KEY_V*`.
Pencarian memakai *blind index* HMAC-SHA256 dengan `HMAC_KEY`.

Rotasi dilakukan **setahun sekali**, atau **segera** bila ada dugaan kunci bocor
(lihat [incident-response.md](incident-response.md)).

Membuat kunci baru (32 byte, base64):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Jangan pernah mengirim kunci lewat chat, email, atau commit. Simpan hanya di
pengaturan environment Vercel dan Render, serta di pengelola kata sandi.

## A. Rotasi kunci enkripsi (tanpa downtime)

1. Buat kunci baru, misalnya `ENC_KEY_V2`.
2. Tambahkan `ENC_KEY_V2` di **Vercel** dan **Render**. `ENC_KEY_V1` tetap ada,
   `ENC_KEY_CURRENT` tetap `v1`. Redeploy keduanya.
3. Ubah `ENC_KEY_CURRENT=v2` di Vercel dan Render, lalu redeploy. Mulai saat
   ini data baru ditulis dengan v2, sedangkan data lama tetap terbaca dengan v1.
4. Di laptop, isi `apps/web/.env.local` dengan URL dan service role key
   produksi, `ENC_KEY_V1`, `ENC_KEY_V2`, `ENC_KEY_CURRENT=v2`, dan `HMAC_KEY`.
5. Uji coba, lalu terapkan:

   ```bash
   pnpm rotate-keys            # uji coba, tidak menulis
   pnpm rotate-keys --apply    # terapkan
   ```

   Kolom `failed` harus 0 semua.
6. Jalankan lagi `pnpm rotate-keys`. Kolom `changed` harus 0, artinya semua data
   sudah memakai v2.
7. Hapus `ENC_KEY_V1` dari Vercel, Render, dan `.env.local`, lalu redeploy.
8. Hapus kunci produksi dari `.env.local` di laptop bila tidak diperlukan lagi.

## B. Rotasi HMAC_KEY (perlu jeda singkat)

Blind index dipakai untuk mencocokkan nomor WhatsApp dan plat, jadi selama
rotasi worker harus berhenti agar tidak ada hash campuran.

1. Buat kunci HMAC baru.
2. Di Render, **Suspend** service worker.
3. Di `.env.local`: `HMAC_KEY_OLD=<kunci lama>`, `HMAC_KEY=<kunci baru>`, plus
   kunci enkripsi yang berlaku.
4. Jalankan `pnpm rotate-keys`, periksa hasilnya, lalu `pnpm rotate-keys --apply`.
5. Ganti `HMAC_KEY` di **Vercel** dan **Render** dengan kunci baru, redeploy web,
   lalu **Resume** worker.
6. Hapus `HMAC_KEY_OLD` dari `.env.local`.

Catatan: hash pengirim pesan dari nomor yang tidak terdaftar di
`inbound_messages` tidak dapat dihitung ulang dan akan terhapus sendiri oleh
housekeeping setelah 30 hari.

## Rotasi kunci lain

| Rahasia | Cara rotasi |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Project Settings → API Keys → buat secret key baru, pasang di Vercel dan Render, lalu cabut yang lama |
| `CRON_SECRET` | Buat nilai baru, ganti di Vercel dan di header job cron-job.org |
| Password SMTP | Buat ulang di Brevo, ganti `SMTP_PASS` di Render |
| Sesi WhatsApp bot | Hapus baris `baileys_auth`, restart worker, pindai ulang kode QR/pairing |
