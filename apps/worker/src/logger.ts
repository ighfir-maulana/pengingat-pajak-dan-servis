import pino from "pino";

// Field yang tidak boleh muncul di log (ARCHITECTURE.md bagian 7).
const SENSITIVE_FIELDS = [
  "password",
  "secret",
  "token",
  "authorization",
  "cookie",
  "nomor",
  "nomor_wa",
  "nomor_wa_enc",
  "nomor_wa_hash",
  "phone",
  "plat",
  "plat_enc",
  "plat_hash",
  "owner_name",
  "owner_name_enc",
  "text",
  "text_enc",
  "payload",
  "payload_enc",
  "code",
  "sender_hash",
  "email",
  "to",
  // JID/LID WhatsApp yang dicatat Baileys (AGENTS.md aturan 7).
  "jid",
  "addr",
  "from",
  "remoteJid",
  "remoteJidAlt",
  "participant",
  "participantAlt",
  "lid",
  "me",
  "myPN",
  "myLID",
  "key",
];

// Redaksi hingga dua tingkat bersarang (mis. objek pesan atau galat).
const redactPaths = SENSITIVE_FIELDS.flatMap((field) => [
  field,
  `*.${field}`,
  `*.*.${field}`,
]);

export const logger = pino({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  redact: {
    paths: redactPaths,
    censor: "[redacted]",
  },
});

/** Logger untuk Baileys: hanya warn ke atas, dengan redaksi yang sama. */
export const baileysLogger = logger.child({ module: "baileys" }, { level: "warn" });
