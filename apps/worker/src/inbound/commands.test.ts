import { randomBytes } from "node:crypto";

import { OUTBOX_PAYLOAD_AAD, type Database } from "@garage/shared";
import { encrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

import { executeCommand, type ParsedInboundCommand } from "./commands";

const NOW = new Date("2026-10-24T10:00:00Z");
const PROFILE = "u1";
const SENDER = "6281234567890";

beforeAll(() => {
  process.env.ENC_KEY_V1 = randomBytes(32).toString("base64");
  process.env.ENC_KEY_CURRENT = "v1";
  process.env.HMAC_KEY = randomBytes(32).toString("base64");
});

type Row = Record<string, unknown>;

class FakeQuery {
  private readonly rows: Row[];
  private readonly filters: Array<(row: Row) => boolean> = [];
  private orderBy: { column: string; ascending: boolean } | null = null;
  private limitN: number | null = null;

  constructor(rows: Row[]) {
    this.rows = rows;
  }

  select(): this {
    return this;
  }

  eq(column: string, value: unknown): this {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  in(column: string, values: readonly unknown[]): this {
    this.filters.push((row) => values.includes(row[column]));
    return this;
  }

  is(column: string, value: unknown): this {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  gt(column: string, value: unknown): this {
    this.filters.push((row) => String(row[column]) > String(value));
    return this;
  }

  gte(column: string, value: unknown): this {
    this.filters.push((row) => String(row[column]) >= String(value));
    return this;
  }

  order(column: string, options?: { ascending?: boolean }): this {
    this.orderBy = { column, ascending: options?.ascending ?? true };
    return this;
  }

  limit(count: number): this {
    this.limitN = count;
    return this;
  }

  private apply(): Row[] {
    let result = this.rows.filter((row) =>
      this.filters.every((filter) => filter(row)),
    );

    if (this.orderBy !== null) {
      const { column, ascending } = this.orderBy;
      result = [...result].sort((a, b) => {
        const left = String(a[column] ?? "");
        const right = String(b[column] ?? "");
        const order = left < right ? -1 : left > right ? 1 : 0;
        return ascending ? order : -order;
      });
    }

    if (this.limitN !== null) {
      result = result.slice(0, this.limitN);
    }

    return result;
  }

  async maybeSingle(): Promise<{ data: Row | null; error: null }> {
    return { data: this.apply()[0] ?? null, error: null };
  }

  then(resolve: (value: { data: Row[]; error: null }) => unknown): void {
    resolve({ data: this.apply(), error: null });
  }
}

class FakeUpdate {
  private readonly rows: Row[];
  private readonly values: Row;
  private readonly filters: Array<(row: Row) => boolean> = [];

  constructor(rows: Row[], values: Row) {
    this.rows = rows;
    this.values = values;
  }

  eq(column: string, value: unknown): this {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  in(column: string, values: readonly unknown[]): this {
    this.filters.push((row) => values.includes(row[column]));
    return this;
  }

  then(resolve: (value: { error: null }) => unknown): void {
    for (const row of this.rows) {
      if (this.filters.every((filter) => filter(row))) {
        Object.assign(row, this.values);
      }
    }
    resolve({ error: null });
  }
}

class FakeInsert {
  private readonly rows: Row[];
  private readonly values: Row[];

  constructor(rows: Row[], values: Row | Row[]) {
    this.rows = rows;
    this.values = Array.isArray(values) ? values : [values];
  }

  then(resolve: (value: { data: Row[]; error: null }) => unknown): void {
    for (const value of this.values) {
      this.rows.push({
        id: `id-${this.rows.length + 1}`,
        created_at: NOW.toISOString(),
        undone_at: null,
        ...value,
      });
    }
    resolve({ data: this.values, error: null });
  }
}

class FakeDb {
  tables: Record<string, Row[]> = {
    profiles: [],
    garage_members: [],
    vehicles: [],
    reminders: [],
    message_outbox: [],
    tax_events: [],
  };

  client(): SupabaseClient<Database> {
    return this as unknown as SupabaseClient<Database>;
  }

  from(table: string) {
    const rows = this.tables[table] ?? (this.tables[table] = []);
    return {
      select: () => new FakeQuery(rows),
      insert: (values: unknown) => new FakeInsert(rows, values as Row | Row[]),
      update: (values: unknown) => new FakeUpdate(rows, values as Row),
    };
  }
}

function makeVehicle(overrides: Row = {}): Row {
  return {
    id: "v1",
    garage_id: "g1",
    kind: "mobil",
    label: "Avanza",
    tax_1y_due: "2026-11-12",
    stnk_5y_due: null,
    active: true,
    ...overrides,
  };
}

function makeReminder(overrides: Row = {}): Row {
  return {
    id: "r1",
    user_id: PROFILE,
    vehicle_id: "v1",
    kind: "tax_1y",
    offset_days: 7,
    due_date: "2026-11-12",
    status: "sent",
    snoozed_until: null,
    created_at: NOW.toISOString(),
    ...overrides,
  };
}

function makeOutbox(
  items: Array<{ n: number; reminder_id: string }>,
  overrides: Row = {},
): Row {
  const payload = { text: "Pengingat", items };
  return {
    id: "o1",
    recipient_user_id: PROFILE,
    channel: "whatsapp",
    kind: "reminder",
    payload_enc: encrypt(JSON.stringify(payload), OUTBOX_PAYLOAD_AAD),
    status: "sent",
    attempt: 1,
    next_attempt_at: NOW.toISOString(),
    dedupe_key: "rem:u1:2026-10-24:whatsapp",
    wa_message_id: "wamid-1",
    last_error: null,
    sent_at: NOW.toISOString(),
    created_at: NOW.toISOString(),
    ...overrides,
  };
}

function makeTaxEvent(overrides: Row = {}): Row {
  return {
    id: "e1",
    vehicle_id: "v1",
    kind: "tax_1y",
    old_due: "2026-11-12",
    new_due: "2027-11-12",
    source: "wa",
    actor_user_id: PROFILE,
    created_at: NOW.toISOString(),
    undone_at: null,
    ...overrides,
  };
}

function setup() {
  const db = new FakeDb();
  db.tables.profiles = [
    {
      id: PROFILE,
      display_name: "Uji",
      wa_opt_out: false,
      email_reminders: true,
    },
  ];
  db.tables.garage_members = [
    { garage_id: "g1", user_id: PROFILE, role: "owner" },
  ];
  db.tables.vehicles = [makeVehicle()];
  db.tables.reminders = [makeReminder()];
  db.tables.message_outbox = [makeOutbox([{ n: 1, reminder_id: "r1" }])];
  db.tables.tax_events = [];

  const replies: Array<{ to: string; text: string }> = [];
  const deps = {
    supabase: db.client(),
    reply: async (message: { to: string; text: string }) => {
      replies.push(message);
      return { ok: true };
    },
    now: () => NOW,
  };

  return { db, replies, deps };
}

async function run(
  deps: ReturnType<typeof setup>["deps"],
  parsed: ParsedInboundCommand,
  quotedId: string | null = null,
): Promise<string> {
  return executeCommand(deps, {
    profileId: PROFILE,
    senderPhone: SENDER,
    parsed,
    quotedId,
  });
}

describe("executeCommand SUDAH", () => {
  it("menggeser pajak tahunan +1 tahun dan menandai pengingat selesai", async () => {
    const { db, replies, deps } = setup();

    const result = await run(deps, { kind: "sudah", index: null });

    expect(result).toBe("command:sudah");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2027-11-12");
    expect(db.tables.tax_events).toHaveLength(1);
    expect(db.tables.tax_events[0]).toMatchObject({
      vehicle_id: "v1",
      kind: "tax_1y",
      old_due: "2026-11-12",
      new_due: "2027-11-12",
      source: "wa",
      actor_user_id: PROFILE,
    });
    expect(db.tables.reminders[0]?.status).toBe("done");
    expect(replies).toHaveLength(1);
    expect(replies[0]?.text).toContain("*Avanza* sudah diperpanjang");
    expect(replies[0]?.text).toContain("12 Nov 2027");
  });

  it("menggeser STNK +5 tahun dan pajak +1 tahun bila tanggalnya sama", async () => {
    const { db, replies, deps } = setup();
    db.tables.vehicles = [
      makeVehicle({ tax_1y_due: "2026-11-12", stnk_5y_due: "2026-11-12" }),
    ];
    db.tables.reminders = [
      makeReminder({ kind: "stnk_5y", due_date: "2026-11-12" }),
    ];

    const result = await run(deps, { kind: "sudah", index: 1 });

    expect(result).toBe("command:sudah");
    expect(db.tables.vehicles[0]?.stnk_5y_due).toBe("2031-11-12");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2027-11-12");
    expect(db.tables.tax_events).toHaveLength(2);
    expect(replies[0]?.text).toContain("12 Nov 2031");
  });

  it("memakai konteks pesan yang dikutip walau lebih dari 3 hari", async () => {
    const { db, replies, deps } = setup();
    db.tables.message_outbox = [
      makeOutbox([{ n: 1, reminder_id: "r1" }], {
        sent_at: new Date(
          NOW.getTime() - 4 * 24 * 60 * 60 * 1000,
        ).toISOString(),
      }),
    ];

    const result = await run(deps, { kind: "sudah", index: 1 }, "wamid-1");

    expect(result).toBe("command:sudah");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2027-11-12");
    expect(replies[0]?.text).toContain("*Avanza* sudah diperpanjang");
  });
});

describe("executeCommand target", () => {
  it("meminta nomor urut bila ada lebih dari satu pengingat aktif", async () => {
    const { db, replies, deps } = setup();
    db.tables.vehicles.push(
      makeVehicle({
        id: "v2",
        label: "Beat",
        tax_1y_due: "2026-12-01",
      }),
    );
    db.tables.reminders.push(
      makeReminder({
        id: "r2",
        vehicle_id: "v2",
        due_date: "2026-12-01",
      }),
    );
    db.tables.message_outbox = [
      makeOutbox([
        { n: 1, reminder_id: "r1" },
        { n: 2, reminder_id: "r2" },
      ]),
    ];

    const result = await run(deps, { kind: "sudah", index: null });

    expect(result).toBe("command:ambiguous");
    expect(replies[0]?.text).toContain("sebutkan nomor urutnya");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2026-11-12");
  });

  it("menjawab no_active bila tidak ada konteks pengingat", async () => {
    const { db, replies, deps } = setup();
    db.tables.message_outbox = [];

    const result = await run(deps, { kind: "sudah", index: 1 });

    expect(result).toBe("command:no_active");
    expect(replies[0]?.text).toContain("tidak ada pengingat");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2026-11-12");
  });

  it("menjawab unknown bila nomor urut tidak ada di pesan", async () => {
    const { replies, deps } = setup();

    const result = await run(deps, { kind: "sudah", index: 2 });

    expect(result).toBe("command:unknown");
    expect(replies[0]?.text).toContain("nomor itu tidak ada");
  });

  it("menjawab no_active bila item sudah selesai", async () => {
    const { db, replies, deps } = setup();
    db.tables.reminders = [makeReminder({ status: "done" })];

    const result = await run(deps, { kind: "sudah", index: 1 });

    expect(result).toBe("command:no_active");
    expect(replies[0]?.text).toContain("tidak ada pengingat");
  });
});

describe("executeCommand TUNDA", () => {
  it("menunda pengingat sampai besok", async () => {
    const { db, replies, deps } = setup();

    const result = await run(deps, { kind: "tunda", index: null });

    expect(result).toBe("command:tunda");
    expect(db.tables.reminders[0]?.status).toBe("snoozed");
    expect(db.tables.reminders[0]?.snoozed_until).toBe("2026-10-25");
    expect(replies[0]?.text).toContain("besok pukul 08:00");
  });
});

describe("executeCommand BATAL", () => {
  it("membatalkan SUDAH dalam 10 menit", async () => {
    const { db, replies, deps } = setup();
    db.tables.vehicles = [makeVehicle({ tax_1y_due: "2027-11-12" })];
    db.tables.reminders = [makeReminder({ status: "done" })];
    db.tables.tax_events = [
      makeTaxEvent({
        created_at: new Date(NOW.getTime() - 5 * 60_000).toISOString(),
      }),
    ];

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:batal");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2026-11-12");
    expect(db.tables.tax_events[0]?.undone_at).toBe(NOW.toISOString());
    expect(db.tables.reminders[0]?.status).toBe("sent");
    expect(replies[0]?.text).toContain("Pembatalan berhasil");
    expect(replies[0]?.text).toContain("12 Nov 2026");
  });

  it("menolak BATAL setelah 10 menit", async () => {
    const { db, replies, deps } = setup();
    db.tables.vehicles = [makeVehicle({ tax_1y_due: "2027-11-12" })];
    db.tables.reminders = [makeReminder({ status: "done" })];
    db.tables.tax_events = [
      makeTaxEvent({
        created_at: new Date(NOW.getTime() - 11 * 60_000).toISOString(),
      }),
    ];

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:no_active");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2027-11-12");
    expect(db.tables.tax_events[0]?.undone_at).toBeNull();
    expect(replies[0]?.text).toContain("tidak ada catatan SUDAH");
  });

  it("tidak membatalkan pembayaran yang dicatat lewat web", async () => {
    const { db, replies, deps } = setup();
    db.tables.vehicles = [makeVehicle({ tax_1y_due: "2027-11-12" })];
    db.tables.reminders = [makeReminder({ status: "done" })];
    db.tables.tax_events = [
      makeTaxEvent({
        source: "web",
        created_at: new Date(NOW.getTime() - 2 * 60_000).toISOString(),
      }),
    ];

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:no_active");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2027-11-12");
    expect(db.tables.tax_events[0]?.undone_at).toBeNull();
    expect(replies[0]?.text).toContain("tidak ada catatan SUDAH");
  });

  it("membatalkan pasangan STNK + pajak yang dibuat bersamaan", async () => {
    const { db, deps } = setup();
    const createdAt = new Date(NOW.getTime() - 2 * 60_000).toISOString();
    db.tables.vehicles = [
      makeVehicle({
        tax_1y_due: "2027-11-12",
        stnk_5y_due: "2031-11-12",
      }),
    ];
    db.tables.reminders = [
      makeReminder({ kind: "stnk_5y", status: "done" }),
      makeReminder({
        id: "r2",
        kind: "tax_1y",
        status: "done",
      }),
    ];
    db.tables.tax_events = [
      makeTaxEvent({
        id: "e1",
        kind: "stnk_5y",
        new_due: "2031-11-12",
        created_at: createdAt,
      }),
      makeTaxEvent({
        id: "e2",
        kind: "tax_1y",
        created_at: createdAt,
      }),
    ];

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:batal");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2026-11-12");
    expect(db.tables.vehicles[0]?.stnk_5y_due).toBe("2026-11-12");
    expect(
      db.tables.tax_events.every((event) => Boolean(event.undone_at)),
    ).toBe(true);
    expect(
      db.tables.reminders.every((reminder) => reminder.status === "sent"),
    ).toBe(true);
  });

  it("menjawab no_active bila belum ada SUDAH", async () => {
    const { replies, deps } = setup();

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:no_active");
    expect(replies[0]?.text).toContain("tidak ada catatan SUDAH");
  });
});

describe("executeCommand STOP, MULAI, STATUS, BANTUAN", () => {
  it("STOP menghentikan pengingat WA dan MULAI mengaktifkan lagi", async () => {
    const { db, replies, deps } = setup();

    expect(await run(deps, { kind: "stop", index: null })).toBe("command:stop");
    expect(db.tables.profiles[0]?.wa_opt_out).toBe(true);
    expect(replies[0]?.text).toContain("*hentikan*");

    expect(await run(deps, { kind: "mulai", index: null })).toBe(
      "command:mulai",
    );
    expect(db.tables.profiles[0]?.wa_opt_out).toBe(false);
    expect(replies[1]?.text).toContain("aktif kembali");
  });

  it("STATUS merangkum tiga jatuh tempo terdekat", async () => {
    const { db, replies, deps } = setup();
    db.tables.vehicles.push(
      makeVehicle({
        id: "v2",
        label: "Beat",
        tax_1y_due: "2026-10-30",
        stnk_5y_due: "2027-03-01",
      }),
    );

    const result = await run(deps, { kind: "status", index: null });

    expect(result).toBe("command:status");
    expect(replies[0]?.text).toContain("1. *Beat*: pajak tahunan 30 Okt 2026");
    expect(replies[0]?.text).toContain("2. *Avanza*: pajak tahunan 12 Nov 2026");
    expect(replies[0]?.text).toContain(
      "3. *Beat*: ganti STNK dan pelat 5 tahunan 01 Mar 2027",
    );
  });

  it("BANTUAN mengirim daftar perintah", async () => {
    const { replies, deps } = setup();

    const result = await run(deps, { kind: "bantuan", index: null });

    expect(result).toBe("command:bantuan");
    expect(replies[0]?.text).toContain("Membalas pesan pengingat");
    expect(replies[0]?.text).toContain("SUDAH");
  });

  it("teks tak dikenal dibalas dengan petunjuk BANTUAN", async () => {
    const { replies, deps } = setup();

    const result = await run(deps, { kind: "unknown" });

    expect(result).toBe("command:unknown");
    expect(replies[0]?.text).toContain("*BANTUAN*");
  });
});

describe("executeCommand servis", () => {
  function setupService() {
    const ctx = setup();
    ctx.db.tables.reminders = [
      makeReminder({
        kind: "service",
        service_item_id: "s1",
        due_date: "2026-10-30",
        offset_days: 7,
      }),
    ];
    ctx.db.tables.service_items = [
      {
        id: "s1",
        vehicle_id: "v1",
        name: "Ganti oli mesin",
        interval_months: 3,
        last_done: "2026-07-30",
        next_due: "2026-10-30",
      },
    ];
    ctx.db.tables.service_logs = [];
    return ctx;
  }

  it("SUDAH mencatat servis hari ini dan menghitung ulang jatuh tempo", async () => {
    const { db, replies, deps } = setupService();

    const result = await run(deps, { kind: "sudah", index: null });

    expect(result).toBe("command:sudah");
    expect(db.tables.service_items[0]).toMatchObject({
      last_done: "2026-10-24",
      next_due: "2027-01-24",
    });
    expect(db.tables.service_logs).toHaveLength(1);
    expect(db.tables.service_logs[0]).toMatchObject({
      old_next_due: "2026-10-30",
      source: "wa",
    });
    expect(db.tables.reminders[0]?.status).toBe("done");
    expect(replies[0]?.text).toContain("sudah diservis");
    expect(replies[0]?.text).toContain("24 Jan 2027");
  });

  it("BATAL mengembalikan servis terakhir", async () => {
    const { db, replies, deps } = setupService();
    await run(deps, { kind: "sudah", index: null });
    replies.length = 0;

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:batal");
    expect(db.tables.service_items[0]).toMatchObject({
      last_done: "2026-07-30",
      next_due: "2026-10-30",
    });
    expect(db.tables.service_logs[0]?.undone_at).toBe(NOW.toISOString());
    expect(db.tables.reminders[0]?.status).toBe("sent");
    expect(replies[0]?.text).toContain("30 Okt 2026");
  });
});

describe("executeCommand STATUS dengan servis", () => {
  it("menyertakan servis terdekat", async () => {
    const { db, replies, deps } = setup();
    db.tables.service_items = [
      {
        id: "s1",
        vehicle_id: "v1",
        name: "Ganti oli mesin",
        interval_months: 3,
        last_done: "2026-07-30",
        next_due: "2026-10-30",
      },
    ];

    const result = await run(deps, { kind: "status", index: null });

    expect(result).toBe("command:status");
    expect(replies[0]?.text).toContain("*Avanza*: ganti oli mesin 30 Okt 2026");
    expect(replies[0]?.text).toContain("pajak tahunan 12 Nov 2026");
  });
});

describe("executeCommand keamanan keanggotaan", () => {
  it("SUDAH ditolak bila pengirim sudah dikeluarkan dari garasi", async () => {
    const { db, deps } = setup();
    db.tables.garage_members = [];

    const result = await run(deps, { kind: "sudah", index: null }, "wamid-1");

    expect(result).toBe("command:no_active");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2026-11-12");
  });

  it("BATAL ditolak bila pengirim sudah dikeluarkan dari garasi", async () => {
    const { db, deps } = setup();
    db.tables.garage_members = [];
    db.tables.vehicles = [makeVehicle({ tax_1y_due: "2027-11-12" })];
    db.tables.tax_events = [
      makeTaxEvent({
        created_at: new Date(NOW.getTime() - 60_000).toISOString(),
      }),
    ];

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:no_active");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2027-11-12");
  });

  it("BATAL menolak event dengan created_at di masa depan", async () => {
    const { db, deps } = setup();
    db.tables.vehicles = [makeVehicle({ tax_1y_due: "2027-11-12" })];
    db.tables.tax_events = [
      makeTaxEvent({ created_at: "2100-01-01T00:00:00.000Z" }),
    ];

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:no_active");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2027-11-12");
  });

  it("BATAL tidak menimpa perubahan yang lebih baru", async () => {
    const { db, deps } = setup();
    db.tables.vehicles = [makeVehicle({ tax_1y_due: "2028-01-01" })];
    db.tables.tax_events = [
      makeTaxEvent({
        created_at: new Date(NOW.getTime() - 60_000).toISOString(),
      }),
    ];

    const result = await run(deps, { kind: "batal", index: null });

    expect(result).toBe("command:no_active");
    expect(db.tables.vehicles[0]?.tax_1y_due).toBe("2028-01-01");
  });
});
