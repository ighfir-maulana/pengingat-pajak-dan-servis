# Setup cron-job.org (T9.3)

Panduan **[MANUAL]** untuk dua job di <https://cron-job.org> (gratis).

| Job | Tujuan | Syarat |
|---|---|---|
| 1. Pengingat harian | `POST {APP_URL}/api/cron/daily` | Web sudah live di Vercel (T9.1) |
| 2. Health check worker | `GET {worker_url}/health` tiap 5 menit | Worker online (T9.2, **ditunda**) |

> T9.2 (deploy worker) ditunda. Kerjakan **Job 1** sekarang; **Job 2** menyusul
> setelah worker punya URL publik. Tanpa worker, pesan hanya menumpuk di
> `message_outbox` dan belum terkirim.

## Persiapan

1. `CRON_SECRET` sudah diisi di env Vercel (string acak panjang, mis.
   `openssl rand -hex 32`). Setelah mengubahnya, redeploy web.
2. Siapkan `APP_URL` (mis. `https://nama-app.vercel.app`, tanpa `/` di akhir).
3. Daftar akun di cron-job.org dan verifikasi email.

## Job 1: pengingat harian

1. **Create cronjob**.
   - Title: `Pengingat harian`
   - URL: `{APP_URL}/api/cron/daily`
2. Tab **Common**: Execution schedule → **Custom**, jam `8`, menit `0`, semua hari.
   Time zone akun: **Asia/Jakarta** (Settings → Timezone).
3. Tab **Advanced**:
   - Request method: **POST**
   - Headers: `Authorization` = `Bearer {CRON_SECRET}`
   - Request timeout: 30 detik
4. Centang **Save responses in job history** (opsional, bantu debugging).
   Notifikasi: aktifkan *failure* ke email Anda.
5. Simpan, lalu **Test run**.

**Hasil benar:** HTTP 200 dengan body `{"ok":true,"created":N}`.

Uji tambahan:

- Tanpa header / secret salah → HTTP 401.
- `CRON_SECRET` belum diisi di Vercel → HTTP 500.

Uji dari terminal (ganti nilai; jangan menempel secret ke chat atau repo):

```powershell
curl.exe -i -X POST "$env:APP_URL/api/cron/daily" -H "Authorization: Bearer $env:CRON_SECRET"
```

## Job 2: health check worker (setelah T9.2)

1. **Create cronjob**.
   - Title: `Health worker`
   - URL: `{worker_url}/health`
   - Schedule: tiap 5 menit.
   - Method: GET.
2. Tab **Notifications**: aktifkan *When the cronjob fails* (dan *recovers*).
3. Uji: matikan worker sementara, pastikan notifikasi gagal masuk, lalu nyalakan lagi.

## Selesai bila

- Job 1 memberi respons sukses (200) pada test run dan terjadwal 08:00 WIB.
- Job 2 (nanti): notifikasi terkirim saat worker dimatikan.

Catatan: kriteria Job 2 belum bisa dipenuhi sampai T9.2 selesai.
