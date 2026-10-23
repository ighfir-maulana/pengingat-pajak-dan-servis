import { describe, expect, it } from "vitest";

import {
  EmailProvider,
  type EmailMessage,
  type EmailTransport,
} from "./provider";

const smtp = {
  host: "smtp.test",
  port: 587,
  user: "user",
  pass: "pass",
  from: "Garasi Keluarga <no-reply@test.dev>",
};

describe("EmailProvider", () => {
  it("mengirim lewat transport dengan from/subjek/teks benar", async () => {
    const sent: EmailMessage[] = [];
    const transport: EmailTransport = {
      sendMail: async (message) => {
        sent.push(message);
        return { messageId: "mail-1" };
      },
    };
    const provider = new EmailProvider({ smtp, transport });

    const result = await provider.send({
      to: "user@test.dev",
      subject: "Subjek",
      text: "halo",
    });

    expect(result).toEqual({ ok: true, messageId: "mail-1" });
    expect(sent).toEqual([
      {
        from: smtp.from,
        to: "user@test.dev",
        subject: "Subjek",
        text: "halo",
      },
    ]);
  });

  it("memakai subjek default bila tidak ada", async () => {
    const sent: EmailMessage[] = [];
    const provider = new EmailProvider({
      smtp,
      transport: {
        sendMail: async (message) => {
          sent.push(message);
          return {};
        },
      },
    });

    await provider.send({ to: "user@test.dev", text: "halo" });
    expect(sent[0]?.subject).toBe("Pengingat Garasi Keluarga");
  });

  it("belum siap bila SMTP kosong", async () => {
    const provider = new EmailProvider({ smtp: null });

    expect(provider.isReady()).toBe(false);
    expect(await provider.send({ to: "user@test.dev", text: "x" })).toEqual({
      ok: false,
      error: "Email belum dikonfigurasi",
    });
  });

  it("menolak alamat email tidak valid", async () => {
    const provider = new EmailProvider({
      smtp,
      transport: { sendMail: async () => ({}) },
    });

    expect(await provider.send({ to: "bukan-email", text: "x" })).toEqual({
      ok: false,
      error: "Alamat email tidak valid",
    });
  });

  it("tidak membocorkan detail galat SMTP", async () => {
    const provider = new EmailProvider({
      smtp,
      transport: {
        sendMail: async () => {
          throw new Error("535 Authentication failed: smtp-secret-key");
        },
      },
    });

    const result = await provider.send({ to: "user@test.dev", text: "x" });
    expect(result).toEqual({ ok: false, error: "Gagal mengirim email" });
    expect(JSON.stringify(result)).not.toContain("smtp-secret-key");
  });
});
