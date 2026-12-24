# Template email Supabase Auth

Email akun (verifikasi, reset password, dan lain-lain) dikirim oleh Supabase
Auth, bukan oleh worker. Isinya **harus ditempel manual** di dashboard;
mengubah berkas di folder ini saja tidak mengubah email yang terkirim.

**[MANUAL]** Buka **Authentication → Emails**, pilih template, isi *Subject*,
lalu tempel seluruh isi berkas HTML ke kolom isi dan simpan.

| Berkas | Template di dashboard | Subject |
|---|---|---|
| `confirm-signup.html` | Confirm sign up | Selamat datang di GarasiKita! Yuk, aktifkan akunmu |
| `reset-password.html` | Reset password | Lupa password? Yuk, buat yang baru |
| `change-email.html` | Change email address | Konfirmasi email barumu di GarasiKita |
| `password-changed.html` | Security: Password changed | Password GarasiKita kamu berhasil diubah |
| `email-changed.html` | Security: Email address changed | Email akun GarasiKita kamu berhasil diganti |

Dua notifikasi keamanan (*Security*) nonaktif secara bawaan, jadi nyalakan
sakelarnya juga.

Pengaturan yang diandalkan isi template:

- **URL Configuration → Site URL** = alamat produksi. Tombol di
  `password-changed.html` memakai `{{ .SiteURL }}/forgot-password`.
- **Providers → Email → Secure email change** aktif, sehingga konfirmasi
  dikirim ke email lama dan baru.
- Alamat pengirim adalah kotak masuk yang benar-benar dibaca. Semua template
  mengajak penerima membalas email bila butuh bantuan.

Template lain (Invite user, Magic link, Reauthentication, notifikasi telepon,
MFA, dan identitas) tidak dipakai aplikasi ini.

Email pengingat jatuh tempo berbeda jalur: isinya disusun
`packages/shared/src/messages.ts` dan dikirim worker.
