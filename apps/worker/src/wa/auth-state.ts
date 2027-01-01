import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationCreds,
  type AuthenticationState,
  type SignalDataSet,
  type SignalDataTypeMap,
  type SignalKeyStore,
} from "@whiskeysockets/baileys";
import type { Database, Json } from "@garage/shared";
import { decrypt, encrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { reconnectDelayMs } from "./backoff";

const TABLE = "baileys_auth";
const CREDS_ID = "creds";
const DEFAULT_DEBOUNCE_MS = 1500;
const MAX_RETRY_MS = 30_000;

export interface SupabaseAuthStateOptions {
  /** Jendela debounce penulisan creds (default 1,5 detik). */
  debounceMs?: number;
  /** Dipanggil tiap penulisan creds gagal, sebelum dicoba lagi. */
  onSaveFailed?: (retryMs: number) => void;
}

export interface SupabaseAuthStateResult {
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
  /** Segera tulis creds yang tertunda (dipakai saat shutdown/tes). */
  flush: () => Promise<void>;
}

// Kunci sesi WhatsApp setara kata sandi nomor bot, jadi disimpan terenkripsi
// AES-256-GCM. AAD memuat id baris agar ciphertext tidak bisa dipindah ke
// baris lain. Bentuk JSONB: { "enc": "v1.<...>" }.
export function baileysAad(id: string): string {
  return `baileys_auth:${id}`;
}

function isEncrypted(value: Json): value is { enc: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    typeof (value as { enc?: unknown }).enc === "string"
  );
}

// Buffer dan typed array diserialisasi lewat BufferJSON sebelum dienkripsi.
export function toStorage(id: string, value: unknown): Json {
  const json = JSON.stringify(value, BufferJSON.replacer);
  return { enc: encrypt(json, baileysAad(id)) };
}

// Baris lama (sebelum enkripsi) masih dibaca apa adanya; akan terenkripsi
// saat ditulis ulang atau lewat skrip rotasi kunci.
export function fromStorage(id: string, value: Json): unknown {
  const json = isEncrypted(value)
    ? decrypt(value.enc, baileysAad(id))
    : JSON.stringify(value);
  return JSON.parse(json, BufferJSON.reviver) as unknown;
}

function keyId(type: string, id: string): string {
  return `${type}:${id}`;
}

// Bentuk yang sama dengan useMultiFileAuthState, tetapi tersimpan di tabel
// baileys_auth (ARCHITECTURE.md bagian 11).
export async function useSupabaseAuthState(
  supabase: SupabaseClient<Database>,
  options: SupabaseAuthStateOptions = {},
): Promise<SupabaseAuthStateResult> {
  const debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;

  const { data: credsRow, error: credsError } = await supabase
    .from(TABLE)
    .select("id, data")
    .eq("id", CREDS_ID)
    .maybeSingle();
  if (credsError) {
    throw new Error(`auth state: ${credsError.message}`);
  }

  const creds: AuthenticationCreds = credsRow
    ? (fromStorage(CREDS_ID, credsRow.data) as AuthenticationCreds)
    : initAuthCreds();

  let credsTimer: ReturnType<typeof setTimeout> | undefined;
  let waiters: Array<() => void> = [];
  let writing: Promise<void> | undefined;
  let failures = 0;

  async function writeCreds(): Promise<void> {
    const { error } = await supabase
      .from(TABLE)
      .upsert(
        {
          id: CREDS_ID,
          data: toStorage(CREDS_ID, creds),
          // Diperbarui setiap tulis agar housekeeping tidak menghapus sesi
          // yang masih aktif (ARCHITECTURE.md bagian 12).
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );
    if (error) {
      throw new Error(`auth state: ${error.message}`);
    }
  }

  async function writePending(): Promise<void> {
    const pending = waiters;
    waiters = [];
    try {
      await writeCreds();
    } catch (error) {
      waiters = [...pending, ...waiters];
      throw error;
    }
    failures = 0;
    pending.forEach((resolve) => resolve());
  }

  function scheduleWrite(delayMs: number): void {
    clearTimeout(credsTimer);
    credsTimer = setTimeout(() => {
      credsTimer = undefined;
      // Satu penulisan pada satu waktu, agar creds lama tidak menimpa yang baru.
      if (writing) {
        scheduleWrite(debounceMs);
        return;
      }
      writing = writePending()
        .catch(() => {
          const retryMs = Math.min(reconnectDelayMs(failures), MAX_RETRY_MS);
          failures += 1;
          options.onSaveFailed?.(retryMs);
          // Perubahan yang lebih baru mungkin sudah menjadwalkan penulisan.
          if (!credsTimer) {
            scheduleWrite(retryMs);
          }
        })
        .finally(() => {
          writing = undefined;
        });
    }, delayMs);
  }

  // Debounce: beberapa creds.update berdekatan menghasilkan satu penulisan.
  // Promise selesai setelah tersimpan dan tidak pernah gagal: Baileys tidak
  // menangani kegagalan listener, sehingga galat di sini mematikan worker.
  function saveCreds(): Promise<void> {
    const saved = new Promise<void>((resolve) => {
      waiters.push(resolve);
    });
    scheduleWrite(debounceMs);
    return saved;
  }

  async function flush(): Promise<void> {
    await writing;
    if (!credsTimer) {
      return;
    }
    clearTimeout(credsTimer);
    credsTimer = undefined;
    await writePending();
  }

  async function get<T extends keyof SignalDataTypeMap>(
    type: T,
    ids: string[],
  ): Promise<{ [id: string]: SignalDataTypeMap[T] }> {
    const data: Record<string, unknown> = {};
    if (ids.length === 0) {
      return data as { [id: string]: SignalDataTypeMap[T] };
    }

    const { data: rows, error } = await supabase
      .from(TABLE)
      .select("id, data")
      .in(
        "id",
        ids.map((id) => keyId(type, id)),
      );
    if (error) {
      throw new Error(`auth state: ${error.message}`);
    }

    const byId = new Map((rows ?? []).map((row) => [row.id, row.data]));
    for (const id of ids) {
      const stored = byId.get(keyId(type, id));
      if (stored === undefined) {
        data[id] = null;
        continue;
      }

      let value = fromStorage(keyId(type, id), stored);
      if (type === "app-state-sync-key" && value) {
        value = proto.Message.AppStateSyncKeyData.fromObject(
          value as Parameters<
            typeof proto.Message.AppStateSyncKeyData.fromObject
          >[0],
        );
      }
      data[id] = value;
    }

    return data as { [id: string]: SignalDataTypeMap[T] };
  }

  async function set(dataSet: SignalDataSet): Promise<void> {
    const upserts: Array<{ id: string; data: Json; updated_at: string }> = [];
    const deletes: string[] = [];
    const updatedAt = new Date().toISOString();

    for (const type of Object.keys(dataSet) as Array<
      keyof SignalDataTypeMap
    >) {
      const entries = dataSet[type];
      if (!entries) {
        continue;
      }
      for (const [id, value] of Object.entries(entries)) {
        const idInDb = keyId(type, id);
        if (value === null || value === undefined) {
          deletes.push(idInDb);
        } else {
          upserts.push({
            id: idInDb,
            data: toStorage(idInDb, value),
            updated_at: updatedAt,
          });
        }
      }
    }

    // Satu upsert batch untuk semua kunci pada pemanggilan ini.
    if (upserts.length > 0) {
      const { error } = await supabase
        .from(TABLE)
        .upsert(upserts, { onConflict: "id" });
      if (error) {
        throw new Error(`auth state: ${error.message}`);
      }
    }

    if (deletes.length > 0) {
      const { error } = await supabase
        .from(TABLE)
        .delete()
        .in("id", deletes);
      if (error) {
        throw new Error(`auth state: ${error.message}`);
      }
    }
  }

  // Creds lama yang belum terenkripsi langsung ditulis ulang terenkripsi.
  if (credsRow && !isEncrypted(credsRow.data)) {
    await writeCreds();
  }

  const keys: SignalKeyStore = { get, set };

  return {
    state: { creds, keys },
    saveCreds,
    flush,
  };
}
