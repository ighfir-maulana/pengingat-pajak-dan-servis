import type {
  NotificationProvider,
  OutgoingMessage,
  SendResult,
} from "@garage/shared";
import { createTransport } from "nodemailer";

import type { SmtpConfig } from "../config";

export interface EmailMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
}

export interface EmailTransport {
  sendMail: (message: EmailMessage) => Promise<{ messageId?: string }>;
}

export interface EmailProviderOptions {
  smtp: SmtpConfig | null;
  /** Untuk tes; default membuat transport SMTP dari konfigurasi. */
  transport?: EmailTransport;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_SUBJECT = "Pengingat Garasi Keluarga";

function createSmtpTransport(smtp: SmtpConfig): EmailTransport {
  const transporter = createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: { user: smtp.user, pass: smtp.pass },
    connectionTimeout: 15_000,
    socketTimeout: 20_000,
  });

  return {
    sendMail: async (message) => {
      const info = await transporter.sendMail(message);
      return { messageId: info.messageId };
    },
  };
}

// EmailProvider (ARCHITECTURE.md bagian 10). Galat SMTP tidak pernah
// dikembalikan/di-log apa adanya agar kredensial tidak bocor.
export class EmailProvider implements NotificationProvider {
  readonly channel = "email" as const;
  private readonly transport: EmailTransport | null;
  private readonly from: string;

  constructor(options: EmailProviderOptions) {
    this.transport =
      options.transport ??
      (options.smtp ? createSmtpTransport(options.smtp) : null);
    this.from = options.smtp?.from ?? "";
  }

  isReady(): boolean {
    return this.transport !== null;
  }

  async send(msg: OutgoingMessage): Promise<SendResult> {
    if (!this.transport) {
      return { ok: false, error: "Email belum dikonfigurasi" };
    }

    if (!EMAIL_PATTERN.test(msg.to)) {
      return { ok: false, error: "Alamat email tidak valid" };
    }

    try {
      const info = await this.transport.sendMail({
        from: this.from,
        to: msg.to,
        subject: msg.subject ?? DEFAULT_SUBJECT,
        text: msg.text,
      });
      return { ok: true, messageId: info.messageId };
    } catch {
      return { ok: false, error: "Gagal mengirim email" };
    }
  }
}
