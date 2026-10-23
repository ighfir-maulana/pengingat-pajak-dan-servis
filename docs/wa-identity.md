# Identitas pengirim WhatsApp (LID)

Dokumen ini mencatat spike T7.10: bentuk JID pengirim dari pesan nyata,
pemetaan `wa_identities`, dan cara resolusi pengirim di worker.

## Temuan

1. **Baileys 7 memakai pengalamatan LID.** Pesan langsung dapat memiliki
   `key.remoteJid = "<lid>@lid"` dengan `key.remoteJidAlt = "<nomor>@s.whatsapp.net"`
   (atau sebaliknya). LID adalah identitas internal WhatsApp, bukan nomor telepon.
2. **Pemetaan LID tersimpan di auth state.** Tabel `baileys_auth` berisi kunci
   `lid-mapping:<nomor>` dan `lid-mapping:<lid>_reverse`. Ini bukti bahwa akun
   memang memakai LID.
3. **Gejala bila LID tidak ditangani.** Pesan dari nomor yang benar dihitung
   dengan hash LID, sehingga tidak cocok dengan `profiles.nomor_wa_hash`.
   Pada uji nyata T7.8 hasilnya `verif:wrong_number`, lalu menjadi `verif:ok`
   setelah nomor PN dari `remoteJidAlt` dipakai.
4. **Log bentuk JID** (tanpa nomor lengkap) tersedia di worker (level `debug`):

   ```json
   { "jidKind": "lid", "altAvailable": true, "msg": "wa: pesan masuk" }
   ```

   `jidKind` bernilai `lid` bila pengirim memakai LID; `altAvailable` bernilai
   `true` bila nomor PN tersedia di `remoteJidAlt`.

## Implementasi

| Berkas | Peran |
|---|---|
| `apps/worker/src/wa/incoming.ts` | `from` diisi nomor PN bila tersedia; JID `@lid` disimpan di `lidJid` |
| `apps/worker/src/inbound/verify.ts` | Saat verifikasi berhasil dan ada `lidJid`, upsert `wa_identities (jid, phone_hash)` |
| `apps/worker/src/inbound/handler.ts` | Untuk pengirim `@lid` tanpa PN, cari `phone_hash` di `wa_identities`; balasan dikirim ke nomor profil terverifikasi |
| `supabase/migrations/0003_engine.sql` | Tabel `wa_identities` (`jid` primary key, `phone_hash`, `updated_at`), hanya `service_role` |

Alur resolusi:

1. Pesan dengan `remoteJid` PN → hash nomor langsung.
2. Pesan dengan `remoteJid` `@lid` + `remoteJidAlt` PN → pakai PN.
3. Pesan hanya `@lid` → cari `wa_identities` berdasarkan JID LID.
4. Balasan selalu dikirim ke nomor pada profil terverifikasi
   (`profiles.nomor_wa_enc` didekripsi di server), bukan ke JID mentah.

## Batasan

- Bila pesan hanya `@lid` **dan** belum ada baris `wa_identities`, pengirim
  dianggap asing dan tidak dibalas. Mapping dibuat saat verifikasi berhasil.
- Bila pengguna mengganti nomor, verifikasi ulang akan memperbarui mapping.
- `wa_identities` hanya menyimpan **hash** nomor, bukan nomor atau isi pesan.

## Pemeriksaan

```sql
-- Mapping LID yang tersimpan (jid = LID, bukan nomor)
select jid, phone_hash, updated_at
from wa_identities
order by updated_at desc;

-- Bandingkan dengan profil
select id, nomor_wa_hash, wa_verified_at
from profiles
where nomor_wa_hash = '<phone_hash dari baris di atas>';
```

Jika pesan dari nomor benar tetap `wrong_number`:

1. Pastikan worker memakai kode terbaru (`wa: pesan masuk` menampilkan
   `jidKind`/`altAvailable`).
2. Verifikasi ulang nomor dari `/verify-wa` agar mapping dibuat.
3. Jangan mencatat nomor, LID, atau isi pesan ke log/tiket.
