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
import type { SupabaseClient } from "@supabase/supabase-js";

const TABLE = "baileys_auth";
const CREDS_ID = "creds";
const DEFAULT_DEBOUNCE_MS = 1500;

export interface SupabaseAuthStateOptions {
  /** Jendela debounce penulisan creds (default 1,5 detik). */
  debounceMs?: number;
}

export interface SupabaseAuthStateResult {
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
  /** Segera tulis creds yang tertunda (dipakai saat shutdown/tes). */
  flush: () => Promise<void>;
}

// Buffer dan typed array diserialisasi lewat BufferJSON sebelum masuk JSONB.
function toStorage(value: unknown): Json {
  return JSON.parse(JSON.stringify(value, BufferJSON.replacer)) as Json;
}

function fromStorage(value: Json): unknown {
  return JSON.parse(JSON.stringify(value), BufferJSON.reviver) as unknown;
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
    ? (fromStorage(credsRow.data) as AuthenticationCreds)
    : initAuthCreds();

  let credsTimer: ReturnType<typeof setTimeout> | undefined;
  let waiters: Array<{
    resolve: () => void;
    reject: (error: unknown) => void;
  }> = [];

  async function writeCreds(): Promise<void> {
    const { error } = await supabase
      .from(TABLE)
      .upsert(
        {
          id: CREDS_ID,
          data: toStorage(creds),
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

  // Debounce: beberapa creds.update berdekatan menghasilkan satu penulisan.
  function saveCreds(): Promise<void> {
    if (credsTimer) {
      clearTimeout(credsTimer);
    }

    const promise = new Promise<void>((resolve, reject) => {
      waiters.push({ resolve, reject });
    });

    credsTimer = setTimeout(() => {
      credsTimer = undefined;
      const pending = waiters;
      waiters = [];
      writeCreds().then(
        () => pending.forEach((waiter) => waiter.resolve()),
        (error: unknown) => pending.forEach((waiter) => waiter.reject(error)),
      );
    }, debounceMs);

    return promise;
  }

  async function flush(): Promise<void> {
    if (!credsTimer) {
      return;
    }
    clearTimeout(credsTimer);
    credsTimer = undefined;

    const pending = waiters;
    waiters = [];
    try {
      await writeCreds();
      pending.forEach((waiter) => waiter.resolve());
    } catch (error) {
      pending.forEach((waiter) => waiter.reject(error));
      throw error;
    }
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

      let value = fromStorage(stored);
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
            data: toStorage(value),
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

  const keys: SignalKeyStore = { get, set };

  return {
    state: { creds, keys },
    saveCreds,
    flush,
  };
}
