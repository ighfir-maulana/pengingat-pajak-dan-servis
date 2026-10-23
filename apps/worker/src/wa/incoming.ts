import type { IncomingMessage } from "@garage/shared";
import type { WAMessage } from "@whiskeysockets/baileys";

function messageText(message: WAMessage): string | null {
  const content = message.message;
  if (!content) {
    return null;
  }

  const conversation = content.conversation;
  if (typeof conversation === "string" && conversation.trim().length > 0) {
    return conversation;
  }

  const extended = content.extendedTextMessage?.text;
  if (typeof extended === "string" && extended.trim().length > 0) {
    return extended;
  }

  return null;
}

// Memetakan pesan Baileys ke bentuk domain (ARCHITECTURE.md bagian 9.3
// langkah 1): abaikan fromMe, status/broadcast, dan non-teks.
export function toIncomingMessage(message: WAMessage): IncomingMessage | null {
  const key = message.key;
  if (!key?.id || key.fromMe) {
    return null;
  }

  const remoteJid = key.remoteJid;
  if (
    !remoteJid ||
    remoteJid === "status@broadcast" ||
    remoteJid.endsWith("@broadcast")
  ) {
    return null;
  }

  const text = messageText(message);
  if (!text) {
    return null;
  }

  const quotedId =
    message.message?.extendedTextMessage?.contextInfo?.stanzaId ?? undefined;

  // Baileys 7 memakai pengalamatan LID. Ambil JID `@lid` dari sisi mana pun
  // (remoteJid atau remoteJidAlt); `from` tetap nomor PN bila tersedia.
  const lidJid = remoteJid.endsWith("@lid")
    ? remoteJid
    : key.remoteJidAlt?.endsWith("@lid")
      ? key.remoteJidAlt
      : undefined;

  const senderJid =
    remoteJid.endsWith("@lid") &&
    key.remoteJidAlt?.endsWith("@s.whatsapp.net")
      ? key.remoteJidAlt
      : remoteJid;

  return {
    id: key.id,
    from: senderJid,
    text,
    quotedId,
    isGroup: remoteJid.endsWith("@g.us"),
    ...(lidJid ? { lidJid } : {}),
  };
}
