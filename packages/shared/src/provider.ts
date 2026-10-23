export interface OutgoingMessage {
  to: string; // nomor 62... atau alamat email
  text: string;
  subject?: string; // hanya email
}

export interface SendResult {
  ok: boolean;
  messageId?: string;
  error?: string;
}

export interface IncomingMessage {
  id: string;
  from: string;
  text: string;
  quotedId?: string;
  isGroup: boolean;
  /** JID `@lid` pengirim bila ada (untuk pemetaan wa_identities). */
  lidJid?: string;
}

export interface NotificationProvider {
  readonly channel: "whatsapp" | "email";
  send(msg: OutgoingMessage): Promise<SendResult>;
  onIncoming?(handler: (m: IncomingMessage) => Promise<void>): void;
  isReady(): boolean;
}
