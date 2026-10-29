import type {
  Database,
  NotificationProvider,
  OutboxChannel,
  OutboxPayload,
  Tables,
} from "@garage/shared";
import { OUTBOX_PAYLOAD_AAD } from "@garage/shared";
import { decrypt, encrypt } from "@garage/shared/crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "../logger";
import { decideFailure } from "./retry";

type OutboxRow = Tables<"message_outbox">;

export interface OutboxConsumerDeps {
  supabase: SupabaseClient<Database>;
  whatsapp: NotificationProvider;
  email: NotificationProvider;
  whatsappReady: () => boolean;
  whatsappCanSend: () => boolean;
  emailReady?: () => boolean;
  onDead?: (row: OutboxRow) => void;
  pollMs?: number;
  retryDelaysMs?: readonly number[];
  maxAttempts?: number;
  now?: () => Date;
}

export interface OutboxConsumer {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  /** Proses satu baris (dipakai loop dan tes). */
  runOnce: (channel: OutboxChannel) => Promise<void>;
}

const DEFAULT_POLL_MS = 10_000;
const STALE_CLAIM_MS = 10 * 60_000;

function parsePayload(encrypted: string): OutboxPayload {
  const parsed = JSON.parse(
    decrypt(encrypted, OUTBOX_PAYLOAD_AAD),
  ) as OutboxPayload;
  if (typeof parsed.text !== "string" || !Array.isArray(parsed.items)) {
    throw new Error("payload tidak valid");
  }
  return parsed;
}

// Konsumen outbox (ARCHITECTURE.md bagian 9.2). Mengirim lewat abstraksi
// NotificationProvider; tidak pernah menyentuh Baileys secara langsung.
export function createOutboxConsumer(
  deps: OutboxConsumerDeps,
): OutboxConsumer {
  const now = deps.now ?? (() => new Date());
  const pollMs = deps.pollMs ?? DEFAULT_POLL_MS;
  const busy: Record<OutboxChannel, boolean> = {
    whatsapp: false,
    email: false,
  };

  let stopped = false;
  let timers: Array<ReturnType<typeof setInterval>> = [];

  async function claim(channel: OutboxChannel): Promise<OutboxRow | null> {
    const { data, error } = await deps.supabase.rpc("claim_outbox", {
      p_channel: channel,
    });
    if (error) {
      logger.error({ channel }, "outbox: gagal klaim baris");
      return null;
    }
    return ((data ?? [])[0] as OutboxRow | undefined) ?? null;
  }

  async function resolveWhatsApp(userId: string): Promise<string | null> {
    const { data, error } = await deps.supabase
      .from("profiles")
      .select("nomor_wa_enc, wa_verified_at, wa_opt_out")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data?.nomor_wa_enc || !data.wa_verified_at || data.wa_opt_out) {
      return null;
    }

    try {
      return decrypt(data.nomor_wa_enc, "profiles.nomor_wa");
    } catch {
      return null;
    }
  }

  async function resolveEmail(userId: string): Promise<string | null> {
    const { data, error } =
      await deps.supabase.auth.admin.getUserById(userId);
    if (error) {
      return null;
    }
    return data.user?.email ?? null;
  }

  async function markDead(row: OutboxRow, reason: string): Promise<void> {
    await deps.supabase
      .from("message_outbox")
      .update({ status: "dead", last_error: reason })
      .eq("id", row.id)
      .eq("status", "sending");

    logger.error({ channel: row.channel }, "outbox: pesan dead");
    deps.onDead?.(row);
  }

  async function markSent(
    row: OutboxRow,
    channel: OutboxChannel,
    payload: OutboxPayload,
    messageId: string | undefined,
  ): Promise<void> {
    await deps.supabase
      .from("message_outbox")
      .update({
        status: "sent",
        sent_at: now().toISOString(),
        wa_message_id: channel === "whatsapp" ? (messageId ?? null) : null,
        last_error: null,
      })
      .eq("id", row.id)
      .eq("status", "sending");

    const reminderIds = payload.items
      .map((item) => item.reminder_id)
      .filter((id): id is string => typeof id === "string");

    if (reminderIds.length > 0) {
      await deps.supabase
        .from("reminders")
        .update({ status: "sent" })
        .in("id", reminderIds)
        .eq("status", "queued");
    }

    logger.info({ channel }, "outbox: pesan terkirim");
  }

  async function createEmailFallback(
    row: OutboxRow,
    payload: OutboxPayload,
  ): Promise<void> {
    const fallback = payload.email;
    if (!fallback) {
      return;
    }

    const email = await resolveEmail(row.recipient_user_id);
    if (!email) {
      return;
    }

    const fallbackPayload: OutboxPayload = {
      text: fallback.text,
      subject: fallback.subject,
      items: payload.items,
    };

    const { error } = await deps.supabase.from("message_outbox").upsert(
      {
        recipient_user_id: row.recipient_user_id,
        channel: "email",
        kind: row.kind,
        payload_enc: encrypt(JSON.stringify(fallbackPayload), OUTBOX_PAYLOAD_AAD),
        status: "pending",
        next_attempt_at: now().toISOString(),
        dedupe_key: `${row.dedupe_key}:email`,
      },
      { onConflict: "dedupe_key", ignoreDuplicates: true },
    );

    if (error) {
      logger.error("outbox: gagal membuat email fallback");
    }
  }

  async function handleFailure(
    row: OutboxRow,
    channel: OutboxChannel,
    payload: OutboxPayload,
    message: string,
  ): Promise<void> {
    const decision = decideFailure(row.attempt, channel, {
      maxAttempts: deps.maxAttempts,
      retryDelaysMs: deps.retryDelaysMs,
    });

    const nextAttemptAt =
      decision.delayMs === null
        ? row.next_attempt_at
        : new Date(now().getTime() + decision.delayMs).toISOString();

    await deps.supabase
      .from("message_outbox")
      .update({
        status: decision.status,
        next_attempt_at: nextAttemptAt,
        last_error: message,
      })
      .eq("id", row.id)
      .eq("status", "sending");

    logger.warn(
      { channel, attempt: row.attempt, status: decision.status },
      "outbox: gagal mengirim",
    );

    if (decision.status === "failed" && channel === "whatsapp") {
      await createEmailFallback(row, payload);
    }

    if (decision.status === "dead") {
      deps.onDead?.(row);
    }
  }

  async function processRow(
    row: OutboxRow,
    channel: OutboxChannel,
  ): Promise<void> {
    let payload: OutboxPayload;
    try {
      payload = parsePayload(row.payload_enc);
    } catch {
      await markDead(row, "Payload tidak valid");
      return;
    }

    const to =
      channel === "whatsapp"
        ? await resolveWhatsApp(row.recipient_user_id)
        : await resolveEmail(row.recipient_user_id);

    if (!to) {
      await handleFailure(row, channel, payload, "Penerima tidak tersedia");
      return;
    }

    const provider = channel === "whatsapp" ? deps.whatsapp : deps.email;
    const result = await provider.send({
      to,
      text: payload.text,
      subject: channel === "email" ? payload.subject : undefined,
    });

    if (!result.ok) {
      await handleFailure(
        row,
        channel,
        payload,
        result.error ?? "Gagal mengirim",
      );
      return;
    }

    await markSent(row, channel, payload, result.messageId);
  }

  async function runOnce(channel: OutboxChannel): Promise<void> {
    if (stopped || busy[channel]) {
      return;
    }

    if (channel === "whatsapp") {
      if (!deps.whatsappReady() || !deps.whatsappCanSend()) {
        return;
      }
    } else if (deps.emailReady && !deps.emailReady()) {
      return;
    }

    busy[channel] = true;
    try {
      const row = await claim(channel);
      if (!row) {
        return;
      }
      await processRow(row, channel);
    } catch {
      logger.error({ channel }, "outbox: kesalahan saat memproses");
    } finally {
      busy[channel] = false;
    }
  }

  async function recoverSending(): Promise<void> {
    // Hanya baris 'sending' yang klaimnya lebih dari 10 menit yang dianggap
    // yatim (ARCHITECTURE.md bagian 9.2). Baris tanpa claimed_at berasal dari
    // sebelum kolom ini ada, jadi tetap dipulihkan.
    const cutoff = new Date(now().getTime() - STALE_CLAIM_MS).toISOString();

    const { error: staleError } = await deps.supabase
      .from("message_outbox")
      .update({ status: "pending" })
      .eq("status", "sending")
      .lt("claimed_at", cutoff);

    if (staleError) {
      logger.error("outbox: gagal memulihkan baris sending");
      return;
    }

    const { error: legacyError } = await deps.supabase
      .from("message_outbox")
      .update({ status: "pending" })
      .eq("status", "sending")
      .is("claimed_at", null);

    if (legacyError) {
      logger.error("outbox: gagal memulihkan baris sending lama");
    }
  }

  return {
    async start() {
      await recoverSending();
      if (stopped) {
        return;
      }
      timers = [
        setInterval(() => {
          void runOnce("whatsapp");
        }, pollMs),
        setInterval(() => {
          void runOnce("email");
        }, pollMs),
      ];
    },
    async stop() {
      stopped = true;
      for (const timer of timers) {
        clearInterval(timer);
      }
      timers = [];
    },
    runOnce,
  };
}
