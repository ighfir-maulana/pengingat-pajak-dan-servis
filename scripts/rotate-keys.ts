// Rotasi kunci enkripsi (ENC_KEY_*) dan, bila diminta, kunci blind index
// (HMAC_KEY). Panduan lengkap: docs/key-rotation.md.
//
//   pnpm rotate-keys            -> uji coba (dry run), tidak menulis apa pun
//   pnpm rotate-keys --apply    -> tulis perubahan ke database
//
// Env yang dibaca (dari apps/web/.env.local atau environment proses):
//   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
//   ENC_KEY_CURRENT      versi tujuan, mis. "v2"
//   ENC_KEY_V1, ENC_KEY_V2, ...  semua versi yang masih dipakai data lama
//   HMAC_KEY             kunci blind index yang BARU (atau satu-satunya)
//   HMAC_KEY_OLD         (opsional) kunci blind index lama; bila diisi,
//                        semua hash dihitung ulang dengan HMAC_KEY.
//
// Skrip hanya mencetak jumlah baris, tidak pernah mencetak isi data.

import { createHmac } from "node:crypto";
import { dirname, resolve } from "node:path";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";

import { OUTBOX_PAYLOAD_AAD } from "@garage/shared";
import { decrypt, encrypt } from "@garage/shared/crypto";
import { createClient } from "@supabase/supabase-js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
try {
  loadEnvFile(resolve(repoRoot, "apps/web/.env.local"));
} catch {
  // Memakai environment proses.
}

const APPLY = process.argv.includes("--apply");
const PAGE = 500;

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const current = process.env.ENC_KEY_CURRENT;
if (!supabaseUrl || !serviceRoleKey || !current) {
  console.error(
    "Wajib: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ENC_KEY_CURRENT.",
  );
  process.exit(1);
}

function readKey(name: string): Buffer | null {
  const raw = process.env[name];
  if (!raw) {
    return null;
  }
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    console.error(`${name} harus base64 dari 32 byte.`);
    process.exit(1);
  }
  return key;
}

const hmacNew = readKey("HMAC_KEY");
const hmacOld = readKey("HMAC_KEY_OLD");
if (!hmacNew) {
  console.error("HMAC_KEY wajib diisi.");
  process.exit(1);
}
const rotateHmac = hmacOld !== null;

function hmac(key: Buffer, normalized: string, purpose: "wa" | "plat"): string {
  return createHmac("sha256", key).update(`${purpose}:${normalized}`).digest("hex");
}

const admin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Peta hash nomor lama -> baru, untuk kolom yang hanya menyimpan hash
// (wa_identities.phone_hash, inbound_messages.sender_hash).
const phoneHashMap = new Map<string, string>();

const stats: Record<string, { scanned: number; changed: number; failed: number }> = {};
function stat(name: string) {
  return (stats[name] ??= { scanned: 0, changed: 0, failed: 0 });
}

function needsReencrypt(value: string | null): boolean {
  return value !== null && !value.startsWith(`${current}.`);
}

function reencrypt(value: string, aad: string): string {
  return encrypt(decrypt(value, aad), aad);
}

async function forEachPage<T>(
  table: string,
  columns: string,
  orderBy: string,
  handle: (rows: T[]) => Promise<void>,
): Promise<void> {
  let from = 0;
  for (;;) {
    const { data, error } = await admin
      .from(table)
      .select(columns)
      .order(orderBy)
      .range(from, from + PAGE - 1);
    if (error) {
      throw new Error(`${table}: ${error.message}`);
    }
    const rows = (data ?? []) as T[];
    if (rows.length === 0) {
      return;
    }
    await handle(rows);
    if (rows.length < PAGE) {
      return;
    }
    from += PAGE;
  }
}

async function write(
  table: string,
  key: string,
  id: string,
  values: Record<string, unknown>,
): Promise<void> {
  if (!APPLY) {
    return;
  }
  const { error } = await admin.from(table).update(values).eq(key, id);
  if (error) {
    throw new Error(`${table}: ${error.message}`);
  }
}

// Kolom terenkripsi biasa + (opsional) blind index dari nilai yang sama.
async function rotateColumn(opts: {
  table: string;
  key: string;
  encColumn: string;
  aad: string;
  hashColumn?: string;
  purpose?: "wa" | "plat";
}): Promise<void> {
  const name = `${opts.table}.${opts.encColumn}`;
  const columns = [opts.key, opts.encColumn, opts.hashColumn].filter(Boolean).join(", ");
  await forEachPage<Record<string, string | null>>(
    opts.table,
    columns,
    opts.key,
    async (rows) => {
      for (const row of rows) {
        const s = stat(name);
        s.scanned += 1;
        const enc = row[opts.encColumn] ?? null;
        if (!enc) {
          continue;
        }
        try {
          const values: Record<string, unknown> = {};
          const plain = decrypt(enc, opts.aad);
          if (needsReencrypt(enc)) {
            values[opts.encColumn] = encrypt(plain, opts.aad);
          }
          if (rotateHmac && opts.hashColumn && opts.purpose) {
            const newHash = hmac(hmacNew!, plain, opts.purpose);
            const oldHash = row[opts.hashColumn];
            if (opts.purpose === "wa" && oldHash) {
              phoneHashMap.set(oldHash, newHash);
            }
            if (oldHash !== newHash) {
              values[opts.hashColumn] = newHash;
            }
          }
          if (Object.keys(values).length > 0) {
            await write(opts.table, opts.key, row[opts.key] as string, values);
            s.changed += 1;
          }
        } catch {
          s.failed += 1;
        }
      }
    },
  );
}

async function rotatePlainHashColumn(table: string, key: string, column: string) {
  if (!rotateHmac) {
    return;
  }
  const name = `${table}.${column}`;
  await forEachPage<Record<string, string>>(table, `${key}, ${column}`, key, async (rows) => {
    for (const row of rows) {
      const s = stat(name);
      s.scanned += 1;
      const mapped = phoneHashMap.get(row[column]);
      if (!mapped) {
        continue;
      }
      try {
        await write(table, key, row[key], { [column]: mapped });
        s.changed += 1;
      } catch {
        s.failed += 1;
      }
    }
  });
}

async function rotateBaileys(): Promise<void> {
  await forEachPage<{ id: string; data: unknown }>(
    "baileys_auth",
    "id, data",
    "id",
    async (rows) => {
      for (const row of rows) {
        const s = stat("baileys_auth.data");
        s.scanned += 1;
        const aad = `baileys_auth:${row.id}`;
        try {
          const enc =
            row.data && typeof row.data === "object" && "enc" in row.data
              ? String((row.data as { enc: unknown }).enc)
              : null;
          let next: string | null = null;
          if (enc === null) {
            next = encrypt(JSON.stringify(row.data), aad); // baris lama, belum terenkripsi
          } else if (needsReencrypt(enc)) {
            next = reencrypt(enc, aad);
          }
          if (next) {
            await write("baileys_auth", "id", row.id, { data: { enc: next } });
            s.changed += 1;
          }
        } catch {
          s.failed += 1;
        }
      }
    },
  );
}

async function main(): Promise<void> {
  console.log(
    `${APPLY ? "MENERAPKAN" : "UJI COBA (tanpa --apply)"}: enkripsi ke ${current}` +
      (rotateHmac ? ", hitung ulang blind index" : ""),
  );

  await rotateColumn({ table: "profiles", key: "id", encColumn: "nomor_wa_enc", aad: "profiles.nomor_wa", hashColumn: "nomor_wa_hash", purpose: "wa" });
  await rotateColumn({ table: "wa_verifications", key: "id", encColumn: "phone_enc", aad: "profiles.nomor_wa", hashColumn: "phone_hash", purpose: "wa" });
  await rotateColumn({ table: "vehicles", key: "id", encColumn: "plat_enc", aad: "vehicles.plat", hashColumn: "plat_hash", purpose: "plat" });
  await rotateColumn({ table: "vehicles", key: "id", encColumn: "owner_name_enc", aad: "vehicles.owner_name" });
  await rotateColumn({ table: "message_outbox", key: "id", encColumn: "payload_enc", aad: OUTBOX_PAYLOAD_AAD });
  await rotateColumn({ table: "inbound_messages", key: "id", encColumn: "text_enc", aad: "inbound_messages.text" });
  await rotatePlainHashColumn("wa_identities", "jid", "phone_hash");
  await rotatePlainHashColumn("inbound_messages", "id", "sender_hash");
  await rotateBaileys();

  console.table(stats);
  const failed = Object.values(stats).reduce((sum, s) => sum + s.failed, 0);
  if (failed > 0) {
    console.error(
      `${failed} baris gagal didekripsi. Jangan hapus kunci lama sebelum ini 0.`,
    );
    process.exit(2);
  }
  if (!APPLY) {
    console.log("Tidak ada yang ditulis. Jalankan lagi dengan --apply.");
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Gagal.");
  process.exit(1);
});
