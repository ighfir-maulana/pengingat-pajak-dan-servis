# Setup SMTP Brevo di Supabase Auth (T9.4)

Panduan **[MANUAL]** untuk mengaktifkan pengiriman email **verifikasi** dan **reset
password** lewat Brevo SMTP. Ini juga menyiapkan kredensial yang nanti dipakai
worker untuk email fallback (T7.5).

> Normalnya T9.4 berada di Fase 9. Kita kerjakan lebih awal untuk membuka blokir
> verifikasi pendaftaran (T3.2), karena konfirmasi email Supabase masih memakai
> SMTP bawaan yang sangat dibatasi.

## 1. Buat akun Brevo

1. Buka <https://www.brevo.com> dan daftar (gratis).
2. Free tier Brevo cukup untuk proyek ini (ratusan email/hari; kebutuhan
   keluarga maksimal 30 pengguna).

## 2. Verifikasi pengirim (sender)

1. Di dashboard Brevo, buka **Senders, Domains & Dedicated IPs → Senders**.
2. Klik **Add a sender**, isi email dan nama pengirim (mis. `GarasiKita`).
3. Buka email verifikasi dari Brevo dan klik tautannya. Pengirim harus
   terverifikasi sebelum bisa dipakai SMTP.

## 3. Ambil kredensial SMTP

1. Buka **SMTP & API** (bagian *Transactional*) → tab **SMTP**.
2. Catat:
   - **Server**: `smtp-relay.brevo.com`
   - **Port**: `587` (TLS/STARTTLS) atau `465` (SSL)
   - **Login**: alamat login SMTP Brevo (biasanya berakhiran `@smtp-brevo.com`)
   - **Password / SMTP key**: buat atau tampilkan *SMTP key*. **Ini rahasia.**

## 4. Konfigurasi di Supabase Auth

1. Buka project Supabase → **Authentication → SMTP Settings**
   (di sebagian dashboard: **Project Settings → Auth → SMTP**).
2. Aktifkan **custom SMTP** dan isi:
   - Host: `smtp-relay.brevo.com`
   - Port: `587`
   - Username: login SMTP Brevo
   - Password: SMTP key Brevo
   - Sender email: email pengirim yang sudah diverifikasi di Brevo
   - Sender name: `GarasiKita`
3. Simpan.

## 5. Aktifkan konfirmasi email + URL situs

1. **Authentication → Providers → Email** → pastikan **Confirm email = ON**
   (agar ada verifikasi email saat daftar).
2. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` untuk dev (atau URL Vercel saat produksi).
   - **Redirect URLs**: tambahkan `http://localhost:3000/**` (dan URL produksi
     nanti, `https://<domain>/**`).

## 5b. Template email

Ikuti [email-templates/README.md](email-templates/README.md) untuk menempel
template berbahasa Indonesia. Tanpa ini, email memakai template bawaan Supabase
berbahasa Inggris.

## 6. Uji

1. Daftar akun baru dengan **email yang benar-benar bisa kamu buka**.
2. Pastikan email verifikasi sampai; klik tautannya; lalu login.
3. Coba **Lupa password / reset password**; pastikan email reset sampai dan
   tautannya berfungsi.

## 7. Env worker (untuk T7.5, email fallback)

Salin kredensial Brevo yang sama ke `apps/worker/.env`:

```
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=<login SMTP Brevo>
SMTP_PASS=<SMTP key Brevo>
EMAIL_FROM=<email pengirim terverifikasi>
```

## 8. Uji EmailProvider worker (T7.5)

Setelah §7 terisi, kirim email uji ke `ADMIN_EMAIL`:

```bash
pnpm --filter worker test:email
```

Berhasil bila log menampilkan `Email uji terkirim` dan email masuk (cek juga
folder **Spam/Promosi**).

Jika gagal, periksa:

- pengirim sudah terverifikasi di Brevo,
- `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS`/`EMAIL_FROM` benar,
- port `587` (STARTTLS) atau `465` (SSL).

Provider tidak menampilkan detail galat SMTP (agar kredensial tidak bocor).

## Catatan keamanan

- **SMTP key Brevo, password, dan kredensial apa pun tidak boleh di-commit.**
  `.env` dan `.env.local` sudah gitignored.
- Jangan mengirim SMTP key lewat chat/log. Saat meminta saya memverifikasi,
  cukup beri tahu bahwa konfigurasi selesai dan sediakan **alamat email uji yang
  bisa kamu akses** (bukan kredensial SMTP).

## Setelah selesai

Beri tahu saya dan sediakan satu alamat email uji yang bisa kamu akses. Saya akan
mendaftarkan akun lewat UI (T3.2), kamu mengonfirmasi lewat tautan email, lalu
saya memverifikasi bahwa login berhasil.
