import { randomBytes } from "node:crypto";

import type {
  Database,
  IncomingMessage,
  OutgoingMessage,
} from "@garage/shared";
import { blindIndex } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { createInboundHandler } from "./handler";

const NOW = new Date("2026-10-23T10:00:00Z");
const PHONE = "6281234567890";
let hash: string;

beforeAll(() => {
  process.env.ENC_KEY_V1 = randomBytes(32).toString("base64");
  process.env.ENC_KEY_CURRENT = "v1";
  process.env.HMAC_KEY = randomBytes(32).toString("base64");
  hash = blindIndex(PHONE, "wa");
});

interface InboundRow {
  id: string;
  wa_message_id: string;
  sender_hash: string;
  text_enc: string | null;
  quoted_wa_message_id: string | null;
  result: string | null;
}

interface VerificationRow {
  id: string;
  user_id: string;
  code: string;
  expires_at: string;
  used_at: string | null;
}

interface ProfileRow {
  id: string;
  nomor_wa_hash: string | null;
  wa_verified_at: string | null;
}

class FakeDb {
  inbound: InboundRow[] = [];
  verifications: VerificationRow[] = [];
  profiles = new Map<string, ProfileRow>();

  client(): SupabaseClient<Database> {
    return this as unknown as SupabaseClient<Database>;
  }

  from(table: string) {
    if (table === "inbound_messages") {
      return {
        insert: (values: {
          wa_message_id: string;
          sender_hash: string;
          text_enc: string | null;
          quoted_wa_message_id: string | null;
        }) => ({
          select: () => ({
            single: async () => {
              if (
                this.inbound.some(
                  (row) => row.wa_message_id === values.wa_message_id,
                )
              ) {
                return { data: null, error: { code: "23505" } };
              }
              const row: InboundRow = {
                id: `in-${this.inbound.length + 1}`,
                result: null,
                ...values,
              };
              this.inbound.push(row);
              return { data: { id: row.id }, error: null };
            },
          }),
        }),
        update: (values: Partial<InboundRow>) =>
          this.updateById(this.inbound, values),
      };
    }

    if (table === "profiles") {
      return {
        select: () => ({
          eq: (column: string, value: string) => ({
            maybeSingle: async () => {
              if (column === "nomor_wa_hash") {
                const found =
                  [...this.profiles.values()].find(
                    (profile) => profile.nomor_wa_hash === value,
                  ) ?? null;
                return { data: found, error: null };
              }
              return { data: this.profiles.get(value) ?? null, error: null };
            },
          }),
        }),
        update: (values: Partial<ProfileRow>) =>
          this.updateById([...this.profiles.values()], values),
      };
    }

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

    throw new Error(`tabel tak terduga: ${table}`);
  }

  private updateById<T extends { id: string }>(
    rows: T[],
    values: Partial<T>,
  ) {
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
}

function incoming(overrides: Partial<IncomingMessage> = {}): IncomingMessage {
  return {
    id: "m1",
    from: `${PHONE}@s.whatsapp.net`,
    text: "STATUS",
    isGroup: false,
    ...overrides,
  };
}

function setup() {
  const db = new FakeDb();
  db.profiles.set("u1", {
    id: "u1",
    nomor_wa_hash: hash,
    wa_verified_at: null,
  });
  const sent: OutgoingMessage[] = [];
  const executed: string[] = [];
  const handler = createInboundHandler({
    supabase: db.client(),
    reply: async (message: OutgoingMessage) => {
      sent.push(message);
      return { ok: true };
    },
    now: () => NOW,
    execute: async (input) => {
      executed.push(input.parsed.kind);
      return "command:stub";
    },
  });
  return { db, sent, executed, handler };
}

describe("createInboundHandler", () => {
  it("mengabaikan pesan grup", async () => {
    const { db, handler } = setup();
    await handler.handle(incoming({ isGroup: true }));
    expect(db.inbound).toHaveLength(0);
  });

  it("meneruskan perintah pengirim dikenal ke eksekutor", async () => {
    const { db, handler } = setup();
    await handler.handle(incoming({ text: "STATUS" }));
    expect(db.inbound).toHaveLength(1);
    expect(db.inbound[0]?.result).toBe("command:stub");
  });

  it("tidak mengeksekusi perintah dari pengirim tak dikenal", async () => {
    const { db, sent, executed, handler } = setup();
    await handler.handle(
      incoming({ from: "6289999999999@s.whatsapp.net", text: "STATUS" }),
    );
    expect(db.inbound[0]?.result).toBe("ignored:unknown");
    expect(sent).toHaveLength(0);
    expect(executed).toHaveLength(0);
  });

  it("memverifikasi kode dari nomor benar", async () => {
    const { db, sent, handler } = setup();
    db.verifications.push({
      id: "v1",
      user_id: "u1",
      code: "ABC234",
      expires_at: new Date(NOW.getTime() + 60_000).toISOString(),
      used_at: null,
    });

    await handler.handle(incoming({ text: "VERIF abc234" }));

    expect(db.inbound[0]?.result).toBe("verif:ok");
    expect(db.profiles.get("u1")?.wa_verified_at).toBe(NOW.toISOString());
    expect(db.verifications[0]?.used_at).toBe(NOW.toISOString());
    expect(sent).toHaveLength(1);
  });

  it("menolak kode dari nomor lain tanpa membalas", async () => {
    const { db, sent, handler } = setup();
    db.verifications.push({
      id: "v1",
      user_id: "u1",
      code: "ABC234",
      expires_at: new Date(NOW.getTime() + 60_000).toISOString(),
      used_at: null,
    });

    await handler.handle(
      incoming({
        from: "6289999999999@s.whatsapp.net",
        text: "VERIF abc234",
      }),
    );

    expect(db.inbound[0]?.result).toBe("verif:wrong_number");
    expect(db.profiles.get("u1")?.wa_verified_at).toBeNull();
    expect(sent).toHaveLength(0);
  });

  it("memproses pesan duplikat hanya sekali", async () => {
    const { db, handler } = setup();
    await handler.handle(incoming());
    await handler.handle(incoming());
    expect(db.inbound).toHaveLength(1);
    expect(db.inbound[0]?.result).toBe("command:stub");
  });
});
