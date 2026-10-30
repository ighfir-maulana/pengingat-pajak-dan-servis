// Tipe domain yang mencerminkan skema database (ARCHITECTURE.md bagian 5).
// - Kunci asing dan id berupa uuid (string).
// - Tanggal (kolom `date`) berupa string YYYY-MM-DD.
// - Kolom timestamptz berupa string ISO 8601.
// - Kolom sensitif (mis. `plat_enc`, `owner_name_enc`, `nomor_wa_enc`) tersimpan
//   terenkripsi; dekripsi hanya di server.

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export interface Profile {
  id: string;
  display_name: string;
  nomor_wa_enc: string | null;
  nomor_wa_hash: string | null;
  wa_verified_at: string | null;
  wa_opt_out: boolean;
  email_reminders: boolean;
  timezone: string;
  created_at: string;
}

export interface WaVerification {
  id: string;
  user_id: string;
  code: string;
  expires_at: string;
  used_at: string | null;
}

export interface Garage {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export type GarageRole = "owner" | "member";

export interface GarageMember {
  garage_id: string;
  user_id: string;
  role: GarageRole;
  joined_at: string;
}

export interface Invite {
  id: string;
  garage_id: string;
  token_hash: string;
  created_by: string;
  expires_at: string;
  used_at: string | null;
  used_by: string | null;
  revoked_at: string | null;
}

export type VehicleKind = "motor" | "mobil";

export interface Vehicle {
  id: string;
  garage_id: string;
  kind: VehicleKind;
  label: string;
  plat_enc: string;
  plat_hash: string;
  owner_name_enc: string | null;
  tax_1y_due: string;
  stnk_5y_due: string | null;
  active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type TaxEventKind = "tax_1y" | "stnk_5y";

export type TaxEventSource = "web" | "wa";

export interface TaxEvent {
  id: string;
  vehicle_id: string;
  kind: TaxEventKind;
  old_due: string | null;
  new_due: string;
  source: TaxEventSource;
  actor_user_id: string | null;
  created_at: string;
  undone_at: string | null;
}

export interface Consent {
  user_id: string;
  kind: string;
  accepted_at: string;
}

export type ReminderKind = "tax_1y" | "stnk_5y" | "service";

export type ReminderStatus =
  | "pending"
  | "queued"
  | "sent"
  | "done"
  | "snoozed"
  | "cancelled";

export interface Reminder {
  id: string;
  user_id: string;
  vehicle_id: string;
  kind: ReminderKind;
  offset_days: number;
  due_date: string;
  status: ReminderStatus;
  snoozed_until: string | null;
  created_at: string;
}

export type OutboxChannel = "whatsapp" | "email";

export type OutboxKind = "reminder" | "system";

export type OutboxStatus = "pending" | "sending" | "sent" | "failed" | "dead";

export interface OutboxEmail {
  subject: string;
  text: string;
}

// Isi `payload_enc` setelah didekripsi (ARCHITECTURE.md bagian 5 dan 9.1).
export interface OutboxPayload {
  text: string;
  subject?: string;
  items: Array<{ n: number; reminder_id: string }>;
  email?: OutboxEmail;
}

export interface MessageOutbox {
  id: string;
  recipient_user_id: string;
  channel: OutboxChannel;
  kind: OutboxKind;
  payload_enc: string;
  status: OutboxStatus;
  attempt: number;
  next_attempt_at: string;
  dedupe_key: string;
  wa_message_id: string | null;
  last_error: string | null;
  sent_at: string | null;
  created_at: string;
}

export interface InboundMessage {
  id: string;
  wa_message_id: string;
  sender_hash: string;
  text_enc: string | null;
  quoted_wa_message_id: string | null;
  result: string | null;
  received_at: string;
}

export interface BaileysAuth {
  id: string;
  data: JsonValue;
  updated_at: string;
}

export interface WaIdentity {
  jid: string;
  phone_hash: string;
  updated_at: string;
}

// AAD kolom message_outbox.payload; dipakai web (pembangkit) dan worker (konsumen).
export const OUTBOX_PAYLOAD_AAD = "message_outbox.payload";
