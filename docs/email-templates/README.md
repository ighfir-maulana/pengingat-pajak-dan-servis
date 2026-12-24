# Template email Supabase Auth

Email akun (verifikasi, reset password, dan lain-lain) dikirim oleh Supabase
Auth, bukan oleh worker. Isinya **harus ditempel manual** di dashboard;
mengubah berkas di folder ini saja tidak mengubah email yang terkirim.

**[MANUAL]** Buka **Authentication → Emails**, pilih template, isi *Subject*,
lalu tempel seluruh isi berkas HTML ke kolom isi dan simpan.

| Berkas | Template di dashboard | Subject |
|---|---|---|
| `confirm-signup.html` | Confirm sign up | Verifikasi email akun GarasiKita kamu |
| `reset-password.html` | Reset password | Atur ulang password GarasiKita |
| `change-email.html` | Change email address | Konfirmasi perubahan email GarasiKita |
| `password-changed.html` | Security: Password changed | Password GarasiKita kamu telah diubah |
| `email-changed.html` | Security: Email address changed | Email akun GarasiKita kamu telah diubah |

Dua notifikasi keamanan (*Security*) nonaktif secara bawaan, jadi nyalakan
sakelarnya juga.

Pengaturan yang diandalkan isi template:

- **URL Configuration → Site URL** = alamat produksi. Tombol di
  `password-changed.html` memakai `{{ .SiteURL }}/forgot-password`.
- **Providers → Email → Secure email change** aktif, sehingga konfirmasi
  dikirim ke email lama dan baru.
- Alamat pengirim bisa menerima balasan, karena `email-changed.html` meminta
  pemilik akun membalas bila perubahan itu bukan darinya.

Template lain (Invite user, Magic link, Reauthentication, notifikasi telepon,
MFA, dan identitas) tidak dipakai aplikasi ini.

Email pengingat jatuh tempo berbeda jalur: isinya disusun
`packages/shared/src/messages.ts` dan dikirim worker.
