import { randomBytes } from "node:crypto";

import type {
  Database,
  NotificationProvider,
  OutboxPayload,
  OutgoingMessage,
  SendResult,
  Tables,
} from "@garage/shared";
import { OUTBOX_PAYLOAD_AAD } from "@garage/shared";
import { encrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { createOutboxConsumer } from "./consumer";

type OutboxRow = Tables<"message_outbox">;
type ProfileRow = {
  nomor_wa_enc: string | null;
  wa_verified_at: string | null;
  wa_opt_out: boolean;
};

beforeAll(() => {
  process.env.ENC_KEY_V1 = randomBytes(32).toString("base64");
  process.env.ENC_KEY_CURRENT = "v1";
});

function payload(overrides: Partial<OutboxPayload> = {}): string {
  const value: OutboxPayload = {
    text: "teks pengingat",
    items: [{ n: 1, reminder_id: "r1" }],
    ...overrides,
  };
  return encrypt(JSON.stringify(value), OUTBOX_PAYLOAD_AAD);
}

// Client Supabase palsu dengan data di memori.
class FakeDb {
  rows: OutboxRow[] = [];
  reminders: Array<{ id: string; status: string }> = [];
  profiles = new Map<string, ProfileRow>();
  emails = new Map<string, string>();

  private readonly clock: () => Date;

  constructor(clock: () => Date) {
    this.clock = clock;
  }

  auth = {
    admin: {
      getUserById: async (id: string) => ({
        data: { user: { email: this.emails.get(id) ?? null } },
        error: null,
      }),
    },
  };

  client(): SupabaseClient<Database> {
    return this as unknown as SupabaseClient<Database>;
  }

  addOutbox(values: Partial<OutboxRow>): OutboxRow {
    const row: OutboxRow = {
      id: values.id ?? `out-${this.rows.length + 1}`,
      recipient_user_id: values.recipient_user_id ?? "u1",
      channel: values.channel ?? "email",
      kind: values.kind ?? "reminder",
      payload_enc: values.payload_enc ?? "",
      status: values.status ?? "pending",
      attempt: values.attempt ?? 0,
      next_attempt_at: values.next_attempt_at ?? this.clock().toISOString(),
      dedupe_key: values.dedupe_key ?? `key-${this.rows.length + 1}`,
      wa_message_id: values.wa_message_id ?? null,
      last_error: values.last_error ?? null,
      sent_at: values.sent_at ?? null,
      claimed_at: values.claimed_at ?? null,
      created_at: values.created_at ?? this.clock().toISOString(),
    };
    this.rows.push(row);
    return row;
  }

  rpc(name: string, args: { p_channel: string }) {
    if (name !== "claim_outbox") {
      throw new Error(`rpc tak terduga: ${name}`);
    }
    const row = this.rows.find(
      (candidate) =>
        candidate.status === "pending" &&
        candidate.channel === args.p_channel &&
        new Date(candidate.next_attempt_at) <= this.clock(),
    );
    if (!row) {
      return Promise.resolve({ data: [], error: null });
    }
    row.status = "sending";
    row.attempt += 1;
    return Promise.resolve({ data: [{ ...row }], error: null });
  }

  from(table: string) {
    if (table === "profiles") {
      return {
        select: () => ({
          eq: (column: string, id: string) => ({
            maybeSingle: async () => {
              if (column !== "id") {
                throw new Error(`kolom filter tak terduga: ${column}`);
              }
              return { data: this.profiles.get(id) ?? null, error: null };
            },
          }),
        }),
      };
    }

    if (table === "reminders") {
      return {
        update: (values: Record<string, unknown>) =>
          this.updateBuilder(this.reminders, values),
      };
    }

    if (table === "message_outbox") {
      return {
        update: (values: Partial<OutboxRow>) =>
          this.updateBuilder(this.rows, values),
        upsert: (values: Partial<OutboxRow>) => {
          if (
            values.dedupe_key &&
            this.rows.some((row) => row.dedupe_key === values.dedupe_key)
          ) {
            return Promise.resolve({ error: null });
          }
          this.addOutbox(values);
          return Promise.resolve({ error: null });
        },
      };
    }

    throw new Error(`tabel tak terduga: ${table}`);
  }

  private updateBuilder<T extends { id: string }>(list: T[], values: object) {
    const filters: Array<
      | { kind: "eq"; column: string; value: unknown }
      | { kind: "in"; column: string; value: unknown[] }
      | { kind: "lt"; column: string; value: unknown }
      | { kind: "is"; column: string; value: unknown }
    > = [];

    const apply = () => {
      for (const item of list) {
        const record = item as unknown as Record<string, unknown>;
        const match = filters.every((filter) => {
          if (filter.kind === "eq") {
            return record[filter.column] === filter.value;
          }
          if (filter.kind === "in") {
            return filter.value.includes(record[filter.column]);
          }
          if (filter.kind === "is") {
            return record[filter.column] === filter.value;
          }
          return String(record[filter.column] ?? "") < String(filter.value);
        });
        if (match) {
          Object.assign(item, values);
        }
      }
      return { error: null };
    };

    const builder = {
      eq(column: string, value: unknown) {
        filters.push({ kind: "eq", column, value });
        return builder;
      },
      in(column: string, value: unknown[]) {
        filters.push({ kind: "in", column, value });
        return builder;
      },
      lt(column: string, value: unknown) {
        filters.push({ kind: "lt", column, value });
        return builder;
      },
      is(column: string, value: unknown) {
        filters.push({ kind: "is", column, value });
        return builder;
      },
      then(resolve: (result: { error: null }) => void) {
        resolve(apply());
      },
    };

    return builder;
  }
}

class FakeProvider implements NotificationProvider {
  readonly channel: "whatsapp" | "email";
  sent: OutgoingMessage[] = [];
  fail = false;

  constructor(channel: "whatsapp" | "email") {
    this.channel = channel;
  }

  isReady(): boolean {
    return true;
  }

  async send(msg: OutgoingMessage): Promise<SendResult> {
    this.sent.push(msg);
    return this.fail
      ? { ok: false, error: "gagal kirim" }
      : { ok: true, messageId: `msg-${this.sent.length}` };
  }
}

function setup(
  options: {
    waFail?: boolean;
    emailFail?: boolean;
    whatsappReady?: boolean;
    emailReady?: boolean;
  } = {},
) {
  let clock = new Date("2026-10-23T01:00:00Z");
  const now = () => clock;
  const db = new FakeDb(now);
  const wa = new FakeProvider("whatsapp");
  const email = new FakeProvider("email");
  wa.fail = options.waFail ?? false;
  email.fail = options.emailFail ?? false;
  const onDead = vi.fn();

  const consumer = createOutboxConsumer({
    supabase: db.client(),
    whatsapp: wa,
    email,
    whatsappReady: () => options.whatsappReady ?? true,
    whatsappCanSend: () => true,
    emailReady: () => options.emailReady ?? true,
    onDead,
    retryDelaysMs: [1000],
    maxAttempts: 3,
    now,
    pollMs: 100_000,
  });

  const advance = (ms: number) => {
    clock = new Date(clock.getTime() + ms);
  };

  return { db, wa, email, consumer, onDead, advance };
}

function seedRecipient(db: FakeDb): void {
  db.profiles.set("u1", {
    nomor_wa_enc: encrypt("6281234567890", "profiles.nomor_wa"),
    wa_verified_at: "2026-10-01T00:00:00Z",
    wa_opt_out: false,
  });
  db.emails.set("u1", "user@test.dev");
}

describe("createOutboxConsumer", () => {
  it("mengirim WhatsApp, mencatat sent, dan menandai reminder sent", async () => {
    const { db, wa, consumer } = setup();
    seedRecipient(db);
    db.reminders.push({ id: "r1", status: "queued" });
    const row = db.addOutbox({
      recipient_user_id: "u1",
      channel: "whatsapp",
      payload_enc: payload(),
    });

    await consumer.runOnce("whatsapp");

    expect(wa.sent).toHaveLength(1);
    expect(wa.sent[0]?.to).toBe("6281234567890");
    expect(wa.sent[0]?.text).toBe("teks pengingat");
    expect(row.status).toBe("sent");
    expect(row.wa_message_id).toBe("msg-1");
    expect(row.sent_at).toBeTruthy();
    expect(db.reminders[0]?.status).toBe("sent");
  });

  it("retry: gagal sekali menjadi pending dengan jeda", async () => {
    const { db, consumer } = setup({ waFail: true });
    seedRecipient(db);
    const row = db.addOutbox({
      recipient_user_id: "u1",
      channel: "whatsapp",
      payload_enc: payload(),
    });

    await consumer.runOnce("whatsapp");

    expect(row.status).toBe("pending");
    expect(row.attempt).toBe(1);
    expect(row.next_attempt_at).toBe("2026-10-23T01:00:01.000Z");
    expect(row.last_error).toBe("gagal kirim");
    expect(db.rows.filter((item) => item.channel === "email")).toHaveLength(0);
  });

  it("setelah 3 kegagalan WA membuat email fallback dan mengirimnya", async () => {
    const { db, email, consumer } = setup({ waFail: true });
    seedRecipient(db);
    const row = db.addOutbox({
      recipient_user_id: "u1",
      channel: "whatsapp",
      attempt: 2,
      payload_enc: payload({
        email: { subject: "Subjek email", text: "Teks email" },
      }),
    });

    await consumer.runOnce("whatsapp");

    expect(row.status).toBe("failed");
    const emailRow = db.rows.find((item) => item.channel === "email");
    expect(emailRow).toBeDefined();
    expect(emailRow?.dedupe_key).toBe(`${row.dedupe_key}:email`);
    expect(emailRow?.status).toBe("pending");

    await consumer.runOnce("email");

    expect(email.sent).toHaveLength(1);
    expect(email.sent[0]?.to).toBe("user@test.dev");
    expect(email.sent[0]?.subject).toBe("Subjek email");
    expect(email.sent[0]?.text).toBe("Teks email");
    expect(emailRow?.status).toBe("sent");
  });

  it("tidak mengklaim WhatsApp saat koneksi belum siap", async () => {
    const { db, wa, consumer } = setup({ whatsappReady: false });
    seedRecipient(db);
    const row = db.addOutbox({
      recipient_user_id: "u1",
      channel: "whatsapp",
      payload_enc: payload(),
    });

    await consumer.runOnce("whatsapp");

    expect(wa.sent).toHaveLength(0);
    expect(row.status).toBe("pending");
    expect(row.attempt).toBe(0);
  });

  it("tidak mengklaim email saat provider belum siap", async () => {
    const { db, email, consumer } = setup({ emailReady: false });
    seedRecipient(db);
    const row = db.addOutbox({
      recipient_user_id: "u1",
      channel: "email",
      payload_enc: payload({ subject: "S" }),
    });

    await consumer.runOnce("email");

    expect(email.sent).toHaveLength(0);
    expect(row.status).toBe("pending");
    expect(row.attempt).toBe(0);
  });

  it("memulihkan baris sending lama tanpa claimed_at", async () => {
    const { db, consumer } = setup();
    const row = db.addOutbox({ status: "sending", attempt: 1 });

    await consumer.start();
    await consumer.stop();

    expect(row.status).toBe("pending");
  });

  it("tidak memulihkan klaim yang masih baru", async () => {
    const { db, consumer } = setup();
    const row = db.addOutbox({
      status: "sending",
      attempt: 1,
      claimed_at: new Date("2026-10-23T00:55:00Z").toISOString(),
    });

    await consumer.start();
    await consumer.stop();

    expect(row.status).toBe("sending");
  });

  it("memulihkan klaim yang lebih dari 10 menit", async () => {
    const { db, consumer } = setup();
    const row = db.addOutbox({
      status: "sending",
      attempt: 1,
      claimed_at: new Date("2026-10-23T00:45:00Z").toISOString(),
    });

    await consumer.start();
    await consumer.stop();

    expect(row.status).toBe("pending");
  });

  it("payload rusak menjadi dead dan memanggil onDead", async () => {
    const { db, wa, consumer, onDead } = setup();
    seedRecipient(db);
    const row = db.addOutbox({
      recipient_user_id: "u1",
      channel: "whatsapp",
      payload_enc: "v1.bukan-payload",
    });

    await consumer.runOnce("whatsapp");

    expect(row.status).toBe("dead");
    expect(wa.sent).toHaveLength(0);
    expect(onDead).toHaveBeenCalledTimes(1);
    expect(onDead.mock.calls[0]?.[0]?.id).toBe(row.id);
  });
});
