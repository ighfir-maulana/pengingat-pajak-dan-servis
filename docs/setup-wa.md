# Setup WhatsApp Bot (Baileys)

Login bot WhatsApp cukup **sekali**. Kredensial disimpan di tabel Supabase
`baileys_auth` (khusus `service_role`), sehingga worker yang di-restart tidak
meminta QR lagi.

## Prasyarat

- `apps/worker/.env` terisi (Supabase, kunci enkripsi, `PORT`).
- Nomor khusus untuk bot (disarankan bukan nomor pribadi).
- WhatsApp di ponsel bot: **Setelan → Perangkat tertaut**.

## Opsi A — QR di log

1. Jalankan worker:

   ```bash
   pnpm --filter worker dev
   ```

2. Log akan menampilkan QR berbentuk teks (ASCII) dan pesan
   `wa: pindai QR di atas`.
3. Di ponsel bot: **Perangkat tertaut → Tautkan perangkat**, pindai QR
   terbaru.
4. Setelah berhasil, log menampilkan `wa: terhubung` dan
   `GET http://localhost:8080/health` mengembalikan **200** dengan
   `"wa":"open"`.
5. Restart worker: QR **tidak** muncul lagi dan `/health` tetap 200.

## Opsi B — Pairing code

1. Isi nomor bot di `apps/worker/.env` (format `62...`, tanpa `+`/spasi):

   ```dotenv
   WA_PAIRING_PHONE=62812xxxxxxx
   ```

2. Jalankan worker. Log menampilkan `pairingCode` (8 karakter).
3. Di ponsel bot: **Perangkat tertaut → Tautkan dengan nomor telepon**, masukkan
   kode tersebut.
4. Verifikasi `/health` kembali 200.

Pairing code hanya diminta saat sesi belum terdaftar; setelah login, variabel
boleh dibiarkan.

## Verifikasi cepat

```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/health
# 200 saat wa=open, 503 saat connecting/closed
```

## Jika sesi tidak valid (`loggedOut`, 401)

Worker berhenti mencoba dan mencatat `wa: sesi loggedOut`. Login ulang:

1. Hentikan worker.
2. Hapus kredensial lama (SQL, service role):

   ```sql
   delete from baileys_auth;
   ```

3. Jalankan worker lagi, lalu login lewat QR atau pairing code seperti di atas.

## Catatan

- QR dan pairing code adalah **rahasia login sekali pakai**; jangan bagikan
  log worker.
- `connectionReplaced` (440) berarti nomor bot dipakai di sesi lain; putuskan
  sesi tersebut lalu login ulang.
- Tabel `baileys_auth` tidak dapat diakses `anon`/`authenticated`.
