import type {
  Database,
  DueKind,
  OutboxPayload,
  ParsedCommand,
  StatusReplyItem,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@garage/shared";
import {
  buildHelpReply,
  buildReply,
  buildStatusReply,
  OUTBOX_PAYLOAD_AAD,
  shiftDue,
  todayJakarta,
} from "@garage/shared";
import { decrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "../logger";

type ReminderRow = Tables<"reminders">;
type VehicleRow = Tables<"vehicles">;
type OutboxRow = Tables<"message_outbox">;
type TaxEventRow = Tables<"tax_events">;

/** Perintah selain VERIF; VERIF ditangani verify.ts. */
export type ParsedInboundCommand = Exclude<ParsedCommand, { kind: "verif" }>;

export interface ExecuteDeps {
  supabase: SupabaseClient<Database>;
  reply: (message: { to: string; text: string }) => Promise<{ ok: boolean }>;
  now?: () => Date;
}

export interface ExecuteInput {
  profileId: string;
  senderPhone: string;
  parsed: ParsedInboundCommand;
  quotedId: string | null;
}

interface TargetItem {
  n: number;
  reminder: ReminderRow;
  vehicle: VehicleRow;
}

interface LoadedContext {
  items: TargetItem[];
  /** Nomor urut yang ada di payload, termasuk item yang sudah selesai. */
  payloadNs: Set<number>;
}

const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
const UNDO_WINDOW_MS = 10 * 60 * 1000;

function isDueKind(kind: string): kind is DueKind {
  return kind === "tax_1y" || kind === "stnk_5y";
}

function currentDue(vehicle: VehicleRow, kind: DueKind): string | null {
  return kind === "tax_1y" ? vehicle.tax_1y_due : vehicle.stnk_5y_due;
}

function parsePayload(encrypted: string): OutboxPayload | null {
  try {
    const parsed = JSON.parse(
      decrypt(encrypted, OUTBOX_PAYLOAD_AAD),
    ) as OutboxPayload;
    if (!Array.isArray(parsed.items)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function findOutbox(
  deps: ExecuteDeps,
  profileId: string,
  quotedId: string | null,
  now: Date,
): Promise<OutboxRow | null> {
  let query = deps.supabase
    .from("message_outbox")
    .select("*")
    .eq("recipient_user_id", profileId)
    .eq("kind", "reminder");

  if (quotedId) {
    query = query.eq("wa_message_id", quotedId);
  } else {
    const since = new Date(now.getTime() - THREE_DAYS_MS).toISOString();
    query = query
      .eq("status", "sent")
      .gte("sent_at", since)
      .order("sent_at", { ascending: false });
  }

  const { data, error } = await query.limit(1).maybeSingle();
  if (error) {
    return null;
  }
  return data;
}

// Langkah 6 ARCHITECTURE.md bagian 9.3: konteks dari pesan yang dikutip atau
// baris outbox reminder terkirim terbaru (<= 3 hari).
async function loadContext(
  deps: ExecuteDeps,
  profileId: string,
  quotedId: string | null,
  now: Date,
): Promise<LoadedContext> {
  const empty = { items: [], payloadNs: new Set<number>() };
  const outbox = await findOutbox(deps, profileId, quotedId, now);
  if (!outbox) {
    return empty;
  }

  const payload = parsePayload(outbox.payload_enc);
  if (!payload) {
    return empty;
  }

  const payloadItems = payload.items.filter(
    (item): item is { n: number; reminder_id: string } =>
      typeof item?.n === "number" && typeof item?.reminder_id === "string",
  );
  const payloadNs = new Set(payloadItems.map((item) => item.n));
  const reminderIds = Array.from(
    new Set(payloadItems.map((item) => item.reminder_id)),
  );
  if (reminderIds.length === 0) {
    return { items: [], payloadNs };
  }

  const { data: reminders, error: reminderError } = await deps.supabase
    .from("reminders")
    .select("*")
    .in("id", reminderIds);
  if (reminderError || !reminders) {
    return { items: [], payloadNs };
  }

  const vehicleIds = Array.from(
    new Set(reminders.map((reminder) => reminder.vehicle_id)),
  );
  const { data: vehicles, error: vehicleError } = await deps.supabase
    .from("vehicles")
    .select("*")
    .in("id", vehicleIds);
  if (vehicleError || !vehicles) {
    return { items: [], payloadNs };
  }

  const reminderById = new Map(reminders.map((row) => [row.id, row]));
  const vehicleById = new Map(vehicles.map((row) => [row.id, row]));
  const items: TargetItem[] = [];

  for (const payloadItem of payloadItems) {
    const reminder = reminderById.get(payloadItem.reminder_id);
    if (!reminder || reminder.user_id !== profileId) {
      continue;
    }
    if (!isDueKind(reminder.kind)) {
      continue;
    }
    if (reminder.status === "done" || reminder.status === "cancelled") {
      continue;
    }

    const vehicle = vehicleById.get(reminder.vehicle_id);
    if (!vehicle || !vehicle.active) {
      continue;
    }
    if (currentDue(vehicle, reminder.kind) !== reminder.due_date) {
      continue;
    }

    items.push({ n: payloadItem.n, reminder, vehicle });
  }

  return { items, payloadNs };
}

type PickResult =
  | { kind: "ok"; item: TargetItem }
  | { kind: "ambiguous" }
  | { kind: "none" }
  | { kind: "invalid" };

function pickTarget(
  items: readonly TargetItem[],
  payloadNs: ReadonlySet<number>,
  index: number | null,
): PickResult {
  if (index === null) {
    if (items.length === 0) {
      return { kind: "none" };
    }
    if (items.length === 1) {
      return { kind: "ok", item: items[0] };
    }
    return { kind: "ambiguous" };
  }

  const item = items.find((candidate) => candidate.n === index);
  if (item) {
    return { kind: "ok", item };
  }
  if (payloadNs.size === 0) {
    return { kind: "none" };
  }
  return payloadNs.has(index) ? { kind: "none" } : { kind: "invalid" };
}

async function sendReply(
  deps: ExecuteDeps,
  to: string,
  text: string,
): Promise<void> {
  try {
    const result = await deps.reply({ to, text });
    if (!result.ok) {
      logger.warn("inbound: balasan gagal dikirim");
    }
  } catch {
    logger.warn("inbound: balasan gagal dikirim");
  }
}

async function executeSudah(
  deps: ExecuteDeps,
  item: TargetItem,
  input: ExecuteInput,
  now: Date,
): Promise<string> {
  const { reminder, vehicle } = item;
  if (!isDueKind(reminder.kind)) {
    return "command:no_active";
  }

  const oldDue = currentDue(vehicle, reminder.kind);
  if (!oldDue) {
    return "command:no_active";
  }

  const updates: TablesUpdate<"vehicles"> = {
    updated_at: now.toISOString(),
  };
  const events: TablesInsert<"tax_events">[] = [];
  let replyDate: string;

  if (reminder.kind === "tax_1y") {
    const newDue = shiftDue(oldDue, "tax_1y");
    updates.tax_1y_due = newDue;
    events.push({
      vehicle_id: vehicle.id,
      kind: "tax_1y",
      old_due: oldDue,
      new_due: newDue,
      source: "wa",
      actor_user_id: input.profileId,
    });
    replyDate = newDue;
  } else {
    const newStnk = shiftDue(oldDue, "stnk_5y");
    updates.stnk_5y_due = newStnk;
    events.push({
      vehicle_id: vehicle.id,
      kind: "stnk_5y",
      old_due: oldDue,
      new_due: newStnk,
      source: "wa",
      actor_user_id: input.profileId,
    });
    replyDate = newStnk;

    // PRD 6.6 / X-08: STNK yang tanggalnya sama dengan pajak ikut menggeser
    // pajak tahunan +1 tahun.
    if (vehicle.stnk_5y_due === vehicle.tax_1y_due) {
      const newTax = shiftDue(vehicle.tax_1y_due, "tax_1y");
      updates.tax_1y_due = newTax;
      events.push({
        vehicle_id: vehicle.id,
        kind: "tax_1y",
        old_due: vehicle.tax_1y_due,
        new_due: newTax,
        source: "wa",
        actor_user_id: input.profileId,
      });
    }
  }

  const { error: updateError } = await deps.supabase
    .from("vehicles")
    .update(updates)
    .eq("id", vehicle.id);
  if (updateError) {
    logger.error("inbound: gagal menggeser jatuh tempo");
    return "command:error";
  }

  const { error: eventError } = await deps.supabase
    .from("tax_events")
    .insert(events);
  if (eventError) {
    logger.error("inbound: gagal mencatat tax_events");
    return "command:error";
  }

  for (const event of events) {
    await deps.supabase
      .from("reminders")
      .update({ status: "done" })
      .eq("vehicle_id", vehicle.id)
      .eq("kind", event.kind)
      .eq("due_date", event.old_due)
      .in("status", ["pending", "queued", "sent", "snoozed"]);
  }

  await sendReply(
    deps,
    input.senderPhone,
    buildReply("sudah", { label: vehicle.label, date: replyDate }),
  );
  return "command:sudah";
}

async function executeTunda(
  deps: ExecuteDeps,
  item: TargetItem,
  input: ExecuteInput,
  now: Date,
): Promise<string> {
  const today = todayJakarta(now);
  const snoozedUntil = new Date(
    Date.parse(`${today}T00:00:00Z`) + 24 * 60 * 60 * 1000,
  )
    .toISOString()
    .slice(0, 10);

  const { error } = await deps.supabase
    .from("reminders")
    .update({ status: "snoozed", snoozed_until: snoozedUntil })
    .eq("id", item.reminder.id);
  if (error) {
    logger.error("inbound: gagal menunda pengingat");
    return "command:error";
  }

  await sendReply(deps, input.senderPhone, buildReply("tunda"));
  return "command:tunda";
}

async function executeBatal(
  deps: ExecuteDeps,
  input: ExecuteInput,
  now: Date,
): Promise<string> {
  const { data: latest, error } = await deps.supabase
    .from("tax_events")
    .select("*")
    .eq("actor_user_id", input.profileId)
    .is("undone_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !latest) {
    await sendReply(deps, input.senderPhone, buildReply("no_active"));
    return "command:no_active";
  }

  const ageMs = now.getTime() - new Date(latest.created_at).getTime();
  if (ageMs > UNDO_WINDOW_MS) {
    await sendReply(deps, input.senderPhone, buildReply("no_active"));
    return "command:no_active";
  }

  // Satu SUDAH dapat menghasilkan dua event (STNK + pajak tanggal sama),
  // dicatat dalam satu insert sehingga created_at-nya identik.
  const { data: batch } = await deps.supabase
    .from("tax_events")
    .select("*")
    .eq("vehicle_id", latest.vehicle_id)
    .eq("actor_user_id", input.profileId)
    .eq("created_at", latest.created_at)
    .is("undone_at", null);

  const events: TaxEventRow[] =
    batch && batch.length > 0 ? batch : [latest];

  const { data: vehicle, error: vehicleError } = await deps.supabase
    .from("vehicles")
    .select("*")
    .eq("id", latest.vehicle_id)
    .maybeSingle();

  if (vehicleError || !vehicle) {
    await sendReply(deps, input.senderPhone, buildReply("no_active"));
    return "command:no_active";
  }

  const updates: TablesUpdate<"vehicles"> = {
    updated_at: now.toISOString(),
  };
  for (const event of events) {
    if (event.kind === "tax_1y") {
      updates.tax_1y_due = event.old_due;
    } else if (event.kind === "stnk_5y") {
      updates.stnk_5y_due = event.old_due;
    }
  }

  const { error: restoreError } = await deps.supabase
    .from("vehicles")
    .update(updates)
    .eq("id", vehicle.id);
  if (restoreError) {
    logger.error("inbound: gagal mengembalikan jatuh tempo");
    return "command:error";
  }

  await deps.supabase
    .from("tax_events")
    .update({ undone_at: now.toISOString() })
    .in(
      "id",
      events.map((event) => event.id),
    );

  for (const event of events) {
    await deps.supabase
      .from("reminders")
      .update({ status: "sent" })
      .eq("vehicle_id", vehicle.id)
      .eq("kind", event.kind)
      .eq("due_date", event.old_due)
      .eq("status", "done");
  }

  const primary =
    events.find((event) => event.kind === "tax_1y") ?? events[0];
  await sendReply(
    deps,
    input.senderPhone,
    buildReply("batal", { label: vehicle.label, date: primary.old_due }),
  );
  return "command:batal";
}

async function loadStatusItems(
  deps: ExecuteDeps,
  profileId: string,
): Promise<StatusReplyItem[]> {
  const { data: memberships, error } = await deps.supabase
    .from("garage_members")
    .select("garage_id")
    .eq("user_id", profileId);
  if (error || !memberships) {
    return [];
  }

  const garageIds = Array.from(
    new Set(memberships.map((member) => member.garage_id)),
  );
  if (garageIds.length === 0) {
    return [];
  }

  const { data: vehicles, error: vehicleError } = await deps.supabase
    .from("vehicles")
    .select("*")
    .in("garage_id", garageIds)
    .eq("active", true);
  if (vehicleError || !vehicles) {
    return [];
  }

  const items: StatusReplyItem[] = [];
  for (const vehicle of vehicles) {
    items.push({
      label: vehicle.label,
      kind: "tax_1y",
      dueDate: vehicle.tax_1y_due,
    });
    if (vehicle.stnk_5y_due) {
      items.push({
        label: vehicle.label,
        kind: "stnk_5y",
        dueDate: vehicle.stnk_5y_due,
      });
    }
  }

  items.sort((a, b) => {
    if (a.dueDate !== b.dueDate) {
      return a.dueDate < b.dueDate ? -1 : 1;
    }
    if (a.label !== b.label) {
      return a.label.localeCompare(b.label);
    }
    return a.kind === b.kind ? 0 : a.kind === "tax_1y" ? -1 : 1;
  });

  return items.slice(0, 3);
}

async function setOptOut(
  deps: ExecuteDeps,
  profileId: string,
  optOut: boolean,
): Promise<boolean> {
  const { error } = await deps.supabase
    .from("profiles")
    .update({ wa_opt_out: optOut })
    .eq("id", profileId);
  if (error) {
    logger.error("inbound: gagal mengubah preferensi WhatsApp");
    return false;
  }
  return true;
}

// Langkah 6-8 ARCHITECTURE.md bagian 9.3.
export async function executeCommand(
  deps: ExecuteDeps,
  input: ExecuteInput,
): Promise<string> {
  const now = deps.now?.() ?? new Date();
  const { parsed } = input;

  switch (parsed.kind) {
    case "unknown":
      await sendReply(deps, input.senderPhone, buildReply("unknown"));
      return "command:unknown";

    case "bantuan":
      await sendReply(deps, input.senderPhone, buildHelpReply());
      return "command:bantuan";

    case "status": {
      const items = await loadStatusItems(deps, input.profileId);
      await sendReply(deps, input.senderPhone, buildStatusReply(items));
      return "command:status";
    }

    case "stop": {
      if (!(await setOptOut(deps, input.profileId, true))) {
        return "command:error";
      }
      await sendReply(deps, input.senderPhone, buildReply("stop"));
      return "command:stop";
    }

    case "mulai": {
      if (!(await setOptOut(deps, input.profileId, false))) {
        return "command:error";
      }
      await sendReply(deps, input.senderPhone, buildReply("mulai"));
      return "command:mulai";
    }

    case "batal":
      return executeBatal(deps, input, now);

    case "sudah":
    case "tunda": {
      const { items, payloadNs } = await loadContext(
        deps,
        input.profileId,
        input.quotedId,
        now,
      );
      const picked = pickTarget(items, payloadNs, parsed.index);

      if (picked.kind === "ambiguous") {
        await sendReply(deps, input.senderPhone, buildReply("ambiguous"));
        return "command:ambiguous";
      }
      if (picked.kind === "none") {
        await sendReply(deps, input.senderPhone, buildReply("no_active"));
        return "command:no_active";
      }
      if (picked.kind === "invalid") {
        await sendReply(deps, input.senderPhone, buildReply("unknown"));
        return "command:unknown";
      }

      if (parsed.kind === "sudah") {
        return executeSudah(deps, picked.item, input, now);
      }
      return executeTunda(deps, picked.item, input, now);
    }
  }
}
