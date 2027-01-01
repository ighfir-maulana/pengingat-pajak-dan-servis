import { randomBytes } from "node:crypto";

import type { Database } from "@garage/shared";
import { BufferJSON } from "@whiskeysockets/baileys";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { useSupabaseAuthState } from "./auth-state";

interface FakeRow {
  id: string;
  data: unknown;
  updated_at?: string;
}

// Client Supabase palsu: cukup meniru metode yang dipakai auth state.
class FakeSupabase {
  rows = new Map<string, unknown>();
  upserts: FakeRow[][] = [];
  deletes: string[][] = [];
  failUpserts = 0;

  from(table: string) {
    if (table !== "baileys_auth") {
      throw new Error(`tabel tak terduga: ${table}`);
    }

    return {
      select: (columns: string) => {
        if (columns !== "id, data") {
          throw new Error(`kolom tak terduga: ${columns}`);
        }
        return {
          eq: (column: string, value: string) => {
            if (column !== "id") {
              throw new Error(`kolom filter tak terduga: ${column}`);
            }
            return {
              maybeSingle: async () => ({
                data: this.rows.has(value)
                  ? { id: value, data: this.rows.get(value) }
                  : null,
                error: null,
              }),
            };
          },
          in: (column: string, values: string[]) => {
            if (column !== "id") {
              throw new Error(`kolom filter tak terduga: ${column}`);
            }
            const data = values
              .filter((value) => this.rows.has(value))
              .map((value) => ({ id: value, data: this.rows.get(value) }));
            return Promise.resolve({ data, error: null });
          },
        };
      },
      upsert: (rows: FakeRow | FakeRow[]) => {
        if (this.failUpserts > 0) {
          this.failUpserts -= 1;
          return Promise.resolve({ error: { message: "fetch failed" } });
        }
        const list = Array.isArray(rows) ? rows : [rows];
        this.upserts.push(list);
        for (const row of list) {
          this.rows.set(row.id, row.data);
        }
        return Promise.resolve({ error: null });
      },
      delete: () => ({
        in: async (column: string, values: string[]) => {
          if (column !== "id") {
            throw new Error(`kolom filter tak terduga: ${column}`);
          }
          this.deletes.push(values);
          for (const value of values) {
            this.rows.delete(value);
          }
          return { error: null };
        },
      }),
    };
  }

  client(): SupabaseClient<Database> {
    return this as unknown as SupabaseClient<Database>;
  }
}

const keyPair = {
  public: Buffer.from([1, 2, 3]),
  private: Buffer.from([4, 5, 6]),
};

beforeAll(() => {
  process.env.ENC_KEY_V1 = randomBytes(32).toString("base64");
  process.env.ENC_KEY_CURRENT = "v1";
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSupabaseAuthState", () => {
  it("memakai initAuthCreds dan menulis creds setelah debounce", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 1000,
    });

    expect(Buffer.isBuffer(result.state.creds.noiseKey.private)).toBe(true);

    const saved = result.saveCreds();
    expect(fake.upserts).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1000);
    await saved;

    expect(fake.upserts).toHaveLength(1);
    expect(fake.upserts[0][0]?.id).toBe("creds");
    expect(typeof fake.upserts[0][0]?.updated_at).toBe("string");
  });

  it("menggabungkan beberapa saveCreds menjadi satu penulisan", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 1000,
    });

    const first = result.saveCreds();
    const second = result.saveCreds();

    await vi.advanceTimersByTimeAsync(1000);
    await Promise.all([first, second]);

    expect(fake.upserts).toHaveLength(1);
  });

  it("flush menulis creds segera tanpa menunggu debounce", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 1000,
    });

    const saved = result.saveCreds();
    await result.flush();
    await saved;

    expect(fake.upserts).toHaveLength(1);
  });

  it("mengulang penulisan creds yang gagal sampai berhasil", async () => {
    const fake = new FakeSupabase();
    const onSaveFailed = vi.fn();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 1000,
      onSaveFailed,
    });
    fake.failUpserts = 2;

    const saved = result.saveCreds();
    await vi.advanceTimersByTimeAsync(1000);
    expect(fake.rows.has("creds")).toBe(false);

    await vi.advanceTimersByTimeAsync(1000 + 2000);
    await saved;

    expect(onSaveFailed.mock.calls).toEqual([[1000], [2000]]);
    expect(fake.rows.has("creds")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("menyimpan perubahan terbaru yang datang selama gangguan", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 1000,
    });
    fake.failUpserts = 1;

    const first = result.saveCreds();
    await vi.advanceTimersByTimeAsync(1000);
    result.state.creds.accountSyncCounter = 7;
    const second = result.saveCreds();
    await vi.advanceTimersByTimeAsync(1000);
    await Promise.all([first, second]);

    const reloaded = await useSupabaseAuthState(fake.client());
    expect(reloaded.state.creds.accountSyncCounter).toBe(7);
  });

  it("flush menulis creds yang sedang menunggu percobaan ulang", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 1000,
    });
    fake.failUpserts = 1;

    void result.saveCreds();
    await vi.advanceTimersByTimeAsync(1000);
    await result.flush();

    expect(fake.rows.has("creds")).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("menyimpan lalu membaca kunci dengan Buffer utuh", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 10,
    });

    await result.state.keys.set({ "pre-key": { "1": keyPair } });
    expect(fake.rows.has("pre-key:1")).toBe(true);
    expect(fake.upserts).toHaveLength(1);
    expect(fake.upserts[0]).toHaveLength(1);

    const got = await result.state.keys.get("pre-key", ["1", "2"]);
    expect(Buffer.isBuffer(got["1"]?.public)).toBe(true);
    expect(Array.from(got["1"]!.public)).toEqual([1, 2, 3]);
    expect(got["2"]).toBeNull();
  });

  it("satu upsert batch untuk banyak kunci dan hapus null secara batch", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 10,
    });

    await result.state.keys.set({
      "pre-key": { "1": keyPair, "2": keyPair },
      session: { "3": null, "4": null },
    });

    expect(fake.upserts).toHaveLength(1);
    expect(fake.upserts[0].map((row) => row.id).sort()).toEqual([
      "pre-key:1",
      "pre-key:2",
    ]);
    expect(
      fake.upserts[0].every((row) => typeof row.updated_at === "string"),
    ).toBe(true);
    expect(fake.deletes).toEqual([["session:3", "session:4"]]);
  });

  it("memuat creds tersimpan pada instance berikutnya", async () => {
    const fake = new FakeSupabase();
    const first = await useSupabaseAuthState(fake.client(), {
      debounceMs: 10,
    });
    const registrationId = first.state.creds.registrationId;

    const saved = first.saveCreds();
    await vi.advanceTimersByTimeAsync(10);
    await saved;

    const second = await useSupabaseAuthState(fake.client(), {
      debounceMs: 10,
    });
    expect(second.state.creds.registrationId).toBe(registrationId);
    expect(Buffer.isBuffer(second.state.creds.noiseKey.private)).toBe(true);
  });

  it("menyimpan kunci terenkripsi, tanpa materi kunci terbuka", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 10,
    });

    await result.state.keys.set({ "pre-key": { "1": keyPair } });
    const stored = fake.rows.get("pre-key:1") as { enc?: string };
    expect(typeof stored.enc).toBe("string");
    expect(stored.enc!.startsWith("v1.")).toBe(true);
    expect(JSON.stringify(stored)).not.toContain("public");
  });

  it("menolak ciphertext yang dipindah ke baris lain", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 10,
    });
    await result.state.keys.set({ "pre-key": { "1": keyPair } });
    fake.rows.set("pre-key:2", fake.rows.get("pre-key:1"));

    await expect(result.state.keys.get("pre-key", ["2"])).rejects.toThrow();
  });

  it("membaca baris lama tak terenkripsi dan mengenkripsi ulang creds", async () => {
    const fake = new FakeSupabase();
    const first = await useSupabaseAuthState(fake.client(), { debounceMs: 10 });
    const plainCreds = JSON.parse(
      JSON.stringify(first.state.creds, BufferJSON.replacer),
    ) as unknown;
    fake.rows.set("creds", plainCreds);
    fake.rows.set(
      "pre-key:9",
      JSON.parse(JSON.stringify(keyPair, BufferJSON.replacer)) as unknown,
    );

    const second = await useSupabaseAuthState(fake.client(), { debounceMs: 10 });
    expect(second.state.creds.registrationId).toBe(
      first.state.creds.registrationId,
    );
    expect(typeof (fake.rows.get("creds") as { enc?: string }).enc).toBe(
      "string",
    );
    const got = await second.state.keys.get("pre-key", ["9"]);
    expect(Array.from(got["9"]!.public)).toEqual([1, 2, 3]);
  });

  it("mengembalikan objek kosong untuk daftar id kosong", async () => {
    const fake = new FakeSupabase();
    const result = await useSupabaseAuthState(fake.client(), {
      debounceMs: 10,
    });

    const got = await result.state.keys.get("pre-key", []);
    expect(got).toEqual({});
  });
});
