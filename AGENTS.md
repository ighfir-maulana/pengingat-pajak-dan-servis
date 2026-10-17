# AGENTS

Panduan kerja untuk AI agent (dan manusia) pada proyek **Pengingat Pajak & Servis Kendaraan**.

## Dokumen acuan

Baca dokumen yang relevan sebelum mengerjakan tugas apa pun. Jangan membaca seluruh repo bila tidak perlu.

| Dokumen | Isi |
|---|---|
| `PRD.md` | Kebutuhan produk, alur pengguna, dan kriteria penerimaan |
| `ARCHITECTURE.md` | Stack, skema database, enkripsi, alur teknis, konvensi kode |
| `DESIGN.md` | Desain visual, token warna/radius, mode gelap, wireframe |
| `TASKS.md` | Daftar tugas berurutan (satu tugas per sesi) |
| `DECISIONS.md` | Keputusan yang terkunci — sumber kebenaran tertinggi |

## Aturan kerja

1. Kerjakan **satu tugas per sesi/percakapan**, berurutan sesuai nomor. Jangan loncat dan jangan menggabungkan tugas.
2. Sebelum mulai, baca: tugas itu sendiri, bagian terkait di `ARCHITECTURE.md`, dan `DECISIONS.md`.
3. Selesai bila semua poin **Selesai bila** terpenuhi. Jalankan `pnpm lint`, `pnpm typecheck`, `pnpm test` dan pastikan lulus.
4. Commit per tugas dengan pesan: `T{id}: ringkasan`.
5. Jangan menambah dependency di luar `ARCHITECTURE.md` bagian 2 tanpa alasan tertulis. Pin versi persis (tanpa `^`).
6. Jangan mengubah dokumen keputusan (`DECISIONS.md`, `ARCHITECTURE.md`). Bila ada konflik atau ambiguitas, berhenti dan tulis pertanyaan di akhir jawaban.
7. Jangan pernah mencatat nomor WA, plat, nama pemilik, atau isi pesan ke log. Jangan commit rahasia.
8. Jangan mengerjakan fitur di luar tugas (tanpa kata "sekalian").

Tanda **[MANUAL]** = langkah yang dilakukan manusia (pemilik proyek) di dashboard layanan; agent hanya menyiapkan instruksinya.

## Prinsip penting (rangkuman `ARCHITECTURE.md` dan `DECISIONS.md`)

- Web tidak pernah mengirim pesan; web hanya menulis ke tabel `message_outbox`.
- Worker adalah satu-satunya pengirim pesan dan penerima balasan WhatsApp.
- Logika murni (normalisasi, tanggal, parser, enkripsi, penyusun pesan) ada di `packages/shared` dan wajib punya unit test.
- Data sensitif (`nomor_wa`, `plat`, `nama_pemilik`, isi pesan) terenkripsi (AES-256-GCM) dan didekripsi hanya di server, tidak pernah di browser.
- Dilarang mengekspos `SUPABASE_SERVICE_ROLE_KEY`, `ENC_KEY_*`, `HMAC_KEY`, `CRON_SECRET` ke browser atau repo.
