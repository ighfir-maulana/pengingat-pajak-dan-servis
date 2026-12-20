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
  phone_hash: string | null;
  phone_enc: string | null;
}

interface ProfileRow {
  nomor_wa_hash: string | null;
  nomor_wa_enc: string | null;
  wa_verified_at: string | null;
}

// Tiruan consume_wa_verification (0012_security_hardening.sql).
class FakeDb {
  verifications: VerificationRow[] = [];
  profiles = new Map<string, ProfileRow>();
  identities = new Map<string, string>();

  client(): SupabaseClient<Database> {
    return this as unknown as SupabaseClient<Database>;
  }

  async rpc(
    name: string,
    args: { p_code: string; p_sender_hash: string; p_lid_jid: string | null },
  ) {
    if (name !== "consume_wa_verification") {
      throw new Error(`rpc tak terduga: ${name}`);
    }
    const fail = (message: string) => ({ data: null, error: { message } });
    const ver = this.verifications.find(
      (row) => row.code === args.p_code && row.used_at === null,
    );
    if (!ver || new Date(ver.expires_at) <= NOW) {
      return fail("invalid");
    }
    if (ver.phone_hash !== args.p_sender_hash) {
      return fail("wrong_number");
    }
    for (const [id, profile] of this.profiles) {
      if (id !== ver.user_id && profile.nomor_wa_hash === args.p_sender_hash) {
        if (profile.wa_verified_at === null) {
          profile.nomor_wa_hash = null;
          profile.nomor_wa_enc = null;
        } else {
          return fail("wrong_number");
        }
      }
    }
    const old = this.profiles.get(ver.user_id)?.nomor_wa_hash;
    for (const [jid, hash] of this.identities) {
      if (hash === args.p_sender_hash || hash === old) {
        this.identities.delete(jid);
      }
    }
    if (args.p_lid_jid) {
      this.identities.set(args.p_lid_jid, args.p_sender_hash);
    }
    const profile = this.profiles.get(ver.user_id)!;
    profile.nomor_wa_hash = ver.phone_hash;
    profile.nomor_wa_enc = ver.phone_enc;
    profile.wa_verified_at = NOW.toISOString();
    ver.used_at = NOW.toISOString();
    return {
      data: [{ user_id: ver.user_id, phone_enc: ver.phone_enc }],
      error: null,
    };
  }
}

function setup() {
  const db = new FakeDb();
  db.profiles.set("u1", {
    nomor_wa_hash: null,
    nomor_wa_enc: null,
    wa_verified_at: null,
  });
  db.verifications.push({
    id: "v1",
    user_id: "u1",
    code: "ABC234",
    expires_at: new Date(NOW.getTime() + 60_000).toISOString(),
    used_at: null,
    phone_hash: "hash-1",
    phone_enc: encrypt(PHONE, "profiles.nomor_wa"),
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
    expect(db.profiles.get("u1")?.nomor_wa_hash).toBe("hash-1");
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

  it("memetakan LID, menghapus LID lama nomor itu, dan membalas ke nomor baru", async () => {
    const { db, sent, deps } = setup();
    db.identities.set("111@lid", "hash-1");

    const outcome = await handleVerification(deps, {
      code: "ABC234",
      senderHash: "hash-1",
      senderPhone: null,
      lidJid: "235991927361553@lid",
    });

    expect(outcome).toBe("ok");
    expect(db.identities.get("235991927361553@lid")).toBe("hash-1");
    expect(db.identities.has("111@lid")).toBe(false);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe(PHONE);
  });
});
