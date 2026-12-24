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
  applyPaidDue,
  buildHelpReply,
  buildReply,
  buildStatusReply,
  computeServiceNextDue,
  OUTBOX_PAYLOAD_AAD,
  todayJakarta,
} from "@garage/shared";
import { decrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "../logger";

type ReminderRow = Tables<"reminders">;
type VehicleRow = Tables<"vehicles">;
type OutboxRow = Tables<"message_outbox">;
type TaxEventRow = Tables<"tax_events">;
type ServiceItemRow = Tables<"service_items">;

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
  /** Terisi bila pengingat ini untuk item servis. */
  service?: ServiceItemRow;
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

// Hanya anggota garasi saat ini yang boleh mengubah data kendaraannya.
async function memberGarageIds(
  deps: ExecuteDeps,
  profileId: string,
): Promise<Set<string>> {
  const { data, error } = await deps.supabase
    .from("garage_members")
    .select("garage_id")
    .eq("user_id", profileId);
  if (error || !data) {
    return new Set();
  }
  return new Set(data.map((row) => row.garage_id));
}

// Jendela BATAL: 0 <= umur <= 10 menit. created_at di masa depan ditolak.
function withinUndoWindow(createdAt: string, now: Date): boolean {
  const ageMs = now.getTime() - new Date(createdAt).getTime();
  return Number.isFinite(ageMs) && ageMs >= 0 && ageMs <= UNDO_WINDOW_MS;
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

  const serviceIds = Array.from(
    new Set(
      reminders
        .map((reminder) => reminder.service_item_id)
        .filter((id): id is string => typeof id === "string"),
    ),
  );
  const serviceById = new Map<string, ServiceItemRow>();
  if (serviceIds.length > 0) {
    const { data: serviceRows } = await deps.supabase
      .from("service_items")
      .select("*")
      .in("id", serviceIds);
    for (const row of serviceRows ?? []) {
      serviceById.set(row.id, row);
    }
  }

  const garages = await memberGarageIds(deps, profileId);
  const reminderById = new Map(reminders.map((row) => [row.id, row]));
  const vehicleById = new Map(vehicles.map((row) => [row.id, row]));
  const items: TargetItem[] = [];

  for (const payloadItem of payloadItems) {
    const reminder = reminderById.get(payloadItem.reminder_id);
    if (!reminder || reminder.user_id !== profileId) {
      continue;
    }
    if (reminder.status === "done" || reminder.status === "cancelled") {
      continue;
    }

    const vehicle = vehicleById.get(reminder.vehicle_id);
    if (!vehicle || !vehicle.active || !garages.has(vehicle.garage_id)) {
      continue;
    }

    if (reminder.kind === "service") {
      const service = reminder.service_item_id
        ? serviceById.get(reminder.service_item_id)
        : undefined;
      if (!service || service.next_due !== reminder.due_date) {
        continue;
      }
      items.push({ n: payloadItem.n, reminder, vehicle, service });
      continue;
    }

    if (!isDueKind(reminder.kind)) {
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

// SUDAH untuk item servis: servis terakhir = hari ini, jatuh tempo dihitung
// ulang dari interval (PRD 6.10), dicatat di service_logs agar bisa dibatalkan.
async function executeServiceSudah(
  deps: ExecuteDeps,
  service: ServiceItemRow,
  vehicle: VehicleRow,
  input: ExecuteInput,
  now: Date,
): Promise<string> {
  const today = todayJakarta(now);
  const newDue = computeServiceNextDue(today, service.interval_months);
  const oldLastDone = service.last_done;
  const oldNextDue = service.next_due;

  const { error: updateError } = await deps.supabase
    .from("service_items")
    .update({
      last_done: today,
      next_due: newDue,
      updated_at: now.toISOString(),
    })
    .eq("id", service.id);
  if (updateError) {
    logger.error("inbound: gagal memperbarui servis");
    return "command:error";
  }

  const { error: logError } = await deps.supabase.from("service_logs").insert({
    service_item_id: service.id,
    old_last_done: oldLastDone,
    old_next_due: oldNextDue,
    new_last_done: today,
    new_next_due: newDue,
    source: "wa",
    actor_user_id: input.profileId,
  });
  if (logError) {
    logger.error("inbound: gagal mencatat service_logs");
    return "command:error";
  }

  await deps.supabase
    .from("reminders")
    .update({ status: "done" })
    .eq("service_item_id", service.id)
    .eq("due_date", oldNextDue)
    .in("status", ["pending", "queued", "sent", "snoozed"]);

  await sendReply(
    deps,
    input.senderPhone,
    buildReply("sudah_servis", {
      label: `${service.name} (${vehicle.label})`,
      date: newDue,
    }),
  );
  return "command:sudah";
}

// BATAL untuk servis terakhir: kembalikan tanggal lama dan buka lagi pengingat.
async function undoServiceLog(
  deps: ExecuteDeps,
  log: Tables<"service_logs">,
  input: ExecuteInput,
  now: Date,
): Promise<string> {
  const { data: service } = await deps.supabase
    .from("service_items")
    .select("*")
    .eq("id", log.service_item_id)
    .maybeSingle();
  const { data: vehicle } = service
    ? await deps.supabase
        .from("vehicles")
        .select("*")
        .eq("id", service.vehicle_id)
        .maybeSingle()
    : { data: null };
  const garages = await memberGarageIds(deps, input.profileId);
  // Tolak bila bukan anggota lagi, atau data sudah berubah sejak SUDAH ini
  // (ada log lebih baru atau tanggal saat ini bukan hasil SUDAH tersebut).
  const { data: newer } = await deps.supabase
    .from("service_logs")
    .select("id")
    .eq("service_item_id", log.service_item_id)
    .is("undone_at", null)
    .gt("created_at", log.created_at)
    .limit(1)
    .maybeSingle();
  if (
    !service ||
    !vehicle ||
    !garages.has(vehicle.garage_id) ||
    newer ||
    service.next_due !== log.new_next_due ||
    service.last_done !== log.new_last_done
  ) {
    await sendReply(deps, input.senderPhone, buildReply("batal_unavailable"));
    return "command:no_active";
  }

  const { error } = await deps.supabase
    .from("service_items")
    .update({
      last_done: log.old_last_done,
      next_due: log.old_next_due,
      updated_at: now.toISOString(),
    })
    .eq("id", service.id);
  if (error) {
    logger.error("inbound: gagal mengembalikan servis");
    return "command:error";
  }

  await deps.supabase
    .from("service_logs")
    .update({ undone_at: now.toISOString() })
    .eq("id", log.id);
  await deps.supabase
    .from("reminders")
    .update({ status: "sent" })
    .eq("service_item_id", service.id)
    .eq("due_date", log.old_next_due)
    .eq("status", "done");

  await sendReply(
    deps,
    input.senderPhone,
    buildReply("batal", {
      label: `${service.name} (${vehicle.label})`,
      date: log.old_next_due,
    }),
  );
  return "command:batal";
}

async function executeSudah(
  deps: ExecuteDeps,
  item: TargetItem,
  input: ExecuteInput,
  now: Date,
): Promise<string> {
  const { reminder, vehicle } = item;
  if (item.service) {
    return executeServiceSudah(deps, item.service, vehicle, input, now);
  }
  if (!isDueKind(reminder.kind)) {
    return "command:no_active";
  }

  const oldDue = currentDue(vehicle, reminder.kind);
  if (!oldDue) {
    return "command:no_active";
  }

  // Aturan PRD 6.6 di satu tempat bersama web.
  const shift = applyPaidDue({
    kind: reminder.kind,
    taxDue: vehicle.tax_1y_due,
    stnkDue: vehicle.stnk_5y_due,
  });
  const primary = shift.changes.find((change) => change.kind === reminder.kind);
  if (!primary) {
    return "command:no_active";
  }

  const updates: TablesUpdate<"vehicles"> = {
    updated_at: now.toISOString(),
  };
  for (const change of shift.changes) {
    if (change.kind === "tax_1y") {
      updates.tax_1y_due = change.newDue;
    } else {
      updates.stnk_5y_due = change.newDue;
    }
  }

  const events: TablesInsert<"tax_events">[] = shift.changes.map((change) => ({
    vehicle_id: vehicle.id,
    kind: change.kind,
    old_due: change.oldDue,
    new_due: change.newDue,
    source: "wa",
    actor_user_id: input.profileId,
  }));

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
    if (!event.old_due) {
      continue;
    }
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
    buildReply("sudah", {
      label: vehicle.label,
      date: primary.newDue,
      paidKind: reminder.kind,
      taxDate:
        reminder.kind === "stnk_5y"
          ? shift.changes.find((change) => change.kind === "tax_1y")?.newDue
          : undefined,
    }),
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
    .eq("source", "wa")
    .is("undone_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: latestLog } = await deps.supabase
    .from("service_logs")
    .select("*")
    .eq("actor_user_id", input.profileId)
    .eq("source", "wa")
    .is("undone_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Aksi SUDAH terakhir bisa pajak/STNK atau servis; ambil yang lebih baru.
  if (
    latestLog &&
    (!latest || latestLog.created_at > latest.created_at) &&
    withinUndoWindow(latestLog.created_at, now)
  ) {
    return undoServiceLog(deps, latestLog, input, now);
  }

  if (error || !latest) {
    await sendReply(deps, input.senderPhone, buildReply("batal_unavailable"));
    return "command:no_active";
  }

  if (!withinUndoWindow(latest.created_at, now)) {
    await sendReply(deps, input.senderPhone, buildReply("batal_unavailable"));
    return "command:no_active";
  }

  // Satu SUDAH dapat menghasilkan dua event (STNK + pajak tanggal sama),
  // dicatat dalam satu insert sehingga created_at-nya identik.
  const { data: batch } = await deps.supabase
    .from("tax_events")
    .select("*")
    .eq("vehicle_id", latest.vehicle_id)
    .eq("actor_user_id", input.profileId)
    .eq("source", "wa")
    .eq("created_at", latest.created_at)
    .is("undone_at", null);

  const events: TaxEventRow[] = batch && batch.length > 0 ? batch : [latest];

  const { data: vehicle, error: vehicleError } = await deps.supabase
    .from("vehicles")
    .select("*")
    .eq("id", latest.vehicle_id)
    .maybeSingle();

  const garages = await memberGarageIds(deps, input.profileId);
  const { data: newer } = await deps.supabase
    .from("tax_events")
    .select("id")
    .eq("vehicle_id", latest.vehicle_id)
    .is("undone_at", null)
    .gt("created_at", latest.created_at)
    .limit(1)
    .maybeSingle();
  const unchanged =
    vehicle !== null &&
    events.every((event) =>
      event.kind === "tax_1y"
        ? vehicle.tax_1y_due === event.new_due
        : vehicle.stnk_5y_due === event.new_due,
    );

  if (
    vehicleError ||
    !vehicle ||
    !garages.has(vehicle.garage_id) ||
    newer ||
    !unchanged
  ) {
    await sendReply(deps, input.senderPhone, buildReply("batal_unavailable"));
    return "command:no_active";
  }

  const updates: TablesUpdate<"vehicles"> = {
    updated_at: now.toISOString(),
  };
  for (const event of events) {
    if (event.kind === "tax_1y") {
      // Event dari WhatsApp selalu punya tanggal lama.
      if (event.old_due) {
        updates.tax_1y_due = event.old_due;
      }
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
    if (!event.old_due) {
      continue;
    }
    await deps.supabase
      .from("reminders")
      .update({ status: "sent" })
      .eq("vehicle_id", vehicle.id)
      .eq("kind", event.kind)
      .eq("due_date", event.old_due)
      .eq("status", "done");
  }

  const primary = events.find((event) => event.kind === "tax_1y") ?? events[0];
  await sendReply(
    deps,
    input.senderPhone,
    // Event WhatsApp selalu punya old_due; fallback hanya untuk tipe.
    buildReply("batal", {
      label: vehicle.label,
      date: primary.old_due ?? primary.new_due,
    }),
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

  const vehicleIds = vehicles.map((vehicle) => vehicle.id);
  if (vehicleIds.length > 0) {
    const labelById = new Map(
      vehicles.map((vehicle) => [vehicle.id, vehicle.label]),
    );
    const { data: serviceRows } = await deps.supabase
      .from("service_items")
      .select("*")
      .in("vehicle_id", vehicleIds);
    for (const row of serviceRows ?? []) {
      items.push({
        label: labelById.get(row.vehicle_id) ?? "",
        kind: "service",
        serviceName: row.name,
        dueDate: row.next_due,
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
    const rank = { tax_1y: 0, stnk_5y: 1, service: 2 } as const;
    return (
      rank[a.kind] - rank[b.kind] ||
      (a.serviceName ?? "").localeCompare(b.serviceName ?? "")
    );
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
      await sendReply(deps, input.senderPhone, buildStatusReply(items, todayJakarta(now)));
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
        await sendReply(deps, input.senderPhone, buildReply("invalid_number"));
        return "command:unknown";
      }

      if (parsed.kind === "sudah") {
        return executeSudah(deps, picked.item, input, now);
      }
      return executeTunda(deps, picked.item, input, now);
    }
  }
}
