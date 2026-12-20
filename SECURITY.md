# Kebijakan Keamanan

## Melaporkan celah keamanan

Mohon **jangan** membuka issue publik untuk celah keamanan.

Laporkan secara pribadi lewat
[GitHub Security Advisories](https://github.com/ighfir-maulana/pengingat-pajak-dan-servis/security/advisories/new)
(tab **Security → Report a vulnerability** di repo ini).

Sertakan:

- Deskripsi celah dan dampaknya.
- Langkah reproduksi (gunakan akun dan data uji milik sendiri).
- Versi atau commit yang diuji.

Laporan akan ditanggapi secepatnya, dan perbaikan dikoordinasikan sebelum
detailnya dipublikasikan.

## Batasan pengujian

- Jangan mengakses, mengubah, atau menghapus data pengguna lain.
- Jangan melakukan uji beban, DoS, atau spam ke nomor WhatsApp bot maupun
  server produksi.
- Jangan melakukan rekayasa sosial terhadap pengguna.

## Praktik keamanan proyek

- Rahasia (kunci Supabase, kunci enkripsi, secret cron) hanya disimpan di
  pengaturan environment platform, tidak pernah di repo.
- Data sensitif dienkripsi AES-256-GCM dan dilindungi Row Level Security.
- Uji keamanan SQL ada di [`supabase/tests`](supabase/tests).
