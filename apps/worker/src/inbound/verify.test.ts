import { randomBytes } from "node:crypto";

import type { Database, OutgoingMessage } from "@garage/shared";
import { encrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { handleVerification } from "./verify";

const NOW = new Date("2026-10-23T10:00:00Z");
const PHONE = "6281234567890";

beforeAll(() => {
  process.env.ENC_KEY_V1 = randomBytes(32).toString("base64");
  process.env.ENC_KEY_CURRENT = "v1";
  process.env.HMAC_KEY = randomBytes(32).toString("base64");
});

interface VerificationRow {
  id: string;
  user_id: string;
  code: string;
  expires_at: string;
  used_at: string | null;
}

interface ProfileRow {
  nomor_wa_hash: string | null;
  nomor_wa_enc: string | null;
  wa_verified_at: string | null;
}

class FakeDb {
  verifications: VerificationRow[] = [];
  profiles = new Map<string, ProfileRow>();
  identities = new Map<string, { jid: string; phone_hash: string }>();

  client(): SupabaseClient<Database> {
    return this as unknown as SupabaseClient<Database>;
  }

  from(table: string) {
    if (table === "wa_verifications") {
      return {
        select: () => ({
          eq: (_column: string, code: string) => ({
            is: () => ({
              maybeSingle: async () => ({
                data:
                  this.verifications.find(
                    (row) => row.code === code && row.used_at === null,
                  ) ?? null,
                error: null,
              }),
            }),
          }),
        }),
        update: (values: Partial<VerificationRow>) =>
          this.updateById(this.verifications, values),
      };
    }

    if (table === "profiles") {
      return {
        select: () => ({
          eq: (_column: string, id: string) => ({
            maybeSingle: async () => ({
              data: this.profiles.get(id) ?? null,
              error: null,
            }),
          }),
        }),
        update: (values: Partial<ProfileRow>) => this.updateProfile(values),
      };
    }

    if (table === "wa_identities") {
      return {
        upsert: async (values: { jid: string; phone_hash: string }) => {
          this.identities.set(values.jid, {
            jid: values.jid,
            phone_hash: values.phone_hash,
          });
          return { error: null };
        },
      };
    }

    throw new Error(`tabel tak terduga: ${table}`);
  }

  private updateById(rows: VerificationRow[], values: Partial<VerificationRow>) {
    const filters: Array<{ column: string; value: unknown }> = [];
    const apply = () => {
      for (const row of rows) {
        if (
          filters.every(
            (filter) =>
              (row as unknown as Record<string, unknown>)[filter.column] ===
              filter.value,
          )
        ) {
          Object.assign(row, values);
        }
      }
      return { error: null };
    };
    const builder = {
      eq(column: string, value: unknown) {
        filters.push({ column, value });
        return builder;
      },
      then(resolve: (result: { error: null }) => void) {
        resolve(apply());
      },
    };
    return builder;
  }

  private updateProfile(values: Partial<ProfileRow>) {
    const filters: Array<{ column: string; value: unknown }> = [];
    const apply = () => {
      for (const [id, row] of this.profiles) {
        if (
          filters.every(
            (filter) => filter.column !== "id" || id === filter.value,
          )
        ) {
          Object.assign(row, values);
        }
      }
      return { error: null };
    };
    const builder = {
      eq(column: string, value: unknown) {
        filters.push({ column, value });
        return builder;
      },
      then(resolve: (result: { error: null }) => void) {
        resolve(apply());
      },
    };
    return builder;
  }
}

function setup() {
  const db = new FakeDb();
  db.profiles.set("u1", {
    nomor_wa_hash: "hash-1",
    nomor_wa_enc: encrypt(PHONE, "profiles.nomor_wa"),
    wa_verified_at: null,
  });
  db.verifications.push({
    id: "v1",
    user_id: "u1",
    code: "ABC234",
    expires_at: new Date(NOW.getTime() + 60_000).toISOString(),
    used_at: null,
  });

  const sent: OutgoingMessage[] = [];
  const deps = {
    supabase: db.client(),
    reply: async (message: OutgoingMessage) => {
      sent.push(message);
      return { ok: true };
    },
    now: () => NOW,
  };

  return { db, sent, deps };
}

describe("handleVerification", () => {
  it("memverifikasi bila kode dan nomor cocok (kode tidak peka huruf)", async () => {
    const { db, sent, deps } = setup();

    const outcome = await handleVerification(deps, {
      code: "abc234",
      senderHash: "hash-1",
      senderPhone: "6281234567890",
    });

    expect(outcome).toBe("ok");
    expect(db.profiles.get("u1")?.wa_verified_at).toBe(NOW.toISOString());
    expect(db.verifications[0]?.used_at).toBe(NOW.toISOString());
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe("6281234567890");
    expect(sent[0]?.text).toContain("terverifikasi");
  });

  it("menolak kode dari nomor lain", async () => {
    const { db, sent, deps } = setup();

    const outcome = await handleVerification(deps, {
      code: "ABC234",
      senderHash: "hash-lain",
      senderPhone: "6289999999999",
    });

    expect(outcome).toBe("wrong_number");
    expect(db.profiles.get("u1")?.wa_verified_at).toBeNull();
    expect(db.verifications[0]?.used_at).toBeNull();
    expect(sent).toHaveLength(0);
  });

  it("menolak kode kedaluwarsa", async () => {
    const { db, deps } = setup();
    db.verifications[0]!.expires_at = new Date(
      NOW.getTime() - 1000,
    ).toISOString();

    expect(
      await handleVerification(deps, {
        code: "ABC234",
        senderHash: "hash-1",
        senderPhone: "6281234567890",
      }),
    ).toBe("invalid");
    expect(db.profiles.get("u1")?.wa_verified_at).toBeNull();
  });

  it("menolak kode tak dikenal atau sudah terpakai", async () => {
    const { db, deps } = setup();

    expect(
      await handleVerification(deps, {
        code: "ZZZ999",
        senderHash: "hash-1",
        senderPhone: "6281234567890",
      }),
    ).toBe("invalid");

    db.verifications[0]!.used_at = NOW.toISOString();
    expect(
      await handleVerification(deps, {
        code: "ABC234",
        senderHash: "hash-1",
        senderPhone: "6281234567890",
      }),
    ).toBe("invalid");
  });

  it("memetakan LID dan membalas ke nomor profil", async () => {
    const { db, sent, deps } = setup();

    const outcome = await handleVerification(deps, {
      code: "ABC234",
      senderHash: "hash-1",
      senderPhone: null,
      lidJid: "235991927361553@lid",
    });

    expect(outcome).toBe("ok");
    expect(db.identities.get("235991927361553@lid")?.phone_hash).toBe(
      "hash-1",
    );
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe(PHONE);
  });
});
