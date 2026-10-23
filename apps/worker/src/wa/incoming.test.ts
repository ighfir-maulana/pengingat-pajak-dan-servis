import type { WAMessage } from "@whiskeysockets/baileys";
import { describe, expect, it } from "vitest";

import { toIncomingMessage } from "./incoming";

const JID = "6281234567890@s.whatsapp.net";

function message(
  options: {
    id?: string;
    fromMe?: boolean;
    remoteJid?: string;
    remoteJidAlt?: string;
    conversation?: string;
    extended?: string;
    quotedId?: string;
  } = {},
): WAMessage {
  return {
    key: {
      id: options.id ?? "m1",
      fromMe: options.fromMe ?? false,
      remoteJid: options.remoteJid ?? JID,
      remoteJidAlt: options.remoteJidAlt,
    },
    message: {
      conversation: options.conversation,
      extendedTextMessage: options.extended
        ? {
            text: options.extended,
            contextInfo: options.quotedId
              ? { stanzaId: options.quotedId }
              : undefined,
          }
        : undefined,
    },
  } as unknown as WAMessage;
}

describe("toIncomingMessage", () => {
  it("memetakan pesan teks langsung", () => {
    expect(toIncomingMessage(message({ conversation: "halo" }))).toEqual({
      id: "m1",
      from: JID,
      text: "halo",
      quotedId: undefined,
      isGroup: false,
    });
  });

  it("memetakan extendedText dan kutipan", () => {
    expect(
      toIncomingMessage(
        message({ extended: "VERIF ABC234", quotedId: "q1" }),
      ),
    ).toMatchObject({ text: "VERIF ABC234", quotedId: "q1" });
  });

  it("memakai nomor PN dari remoteJidAlt saat pengirim @lid", () => {
    expect(
      toIncomingMessage(
        message({
          remoteJid: "235991927361553@lid",
          remoteJidAlt: JID,
          conversation: "VERIF ABC234",
        }),
      ),
    ).toMatchObject({
      from: JID,
      isGroup: false,
      lidJid: "235991927361553@lid",
    });
  });

  it("menandai pengirim @lid tanpa nomor alternatif", () => {
    expect(
      toIncomingMessage(
        message({
          remoteJid: "235991927361553@lid",
          conversation: "STATUS",
        }),
      ),
    ).toMatchObject({
      from: "235991927361553@lid",
      lidJid: "235991927361553@lid",
    });
  });

  it("menyimpan LID dari remoteJidAlt saat pengirim berupa PN", () => {
    expect(
      toIncomingMessage(
        message({
          remoteJid: JID,
          remoteJidAlt: "235991927361553@lid",
          conversation: "STATUS",
        }),
      ),
    ).toMatchObject({ from: JID, lidJid: "235991927361553@lid" });
  });

  it("mengabaikan pesan dari diri sendiri", () => {
    expect(
      toIncomingMessage(message({ fromMe: true, conversation: "x" })),
    ).toBeNull();
  });

  it("mengabaikan status/broadcast", () => {
    expect(
      toIncomingMessage(
        message({ remoteJid: "status@broadcast", conversation: "x" }),
      ),
    ).toBeNull();
  });

  it("menandai pesan grup", () => {
    expect(
      toIncomingMessage(
        message({ remoteJid: "123456@g.us", conversation: "x" }),
      ),
    ).toMatchObject({ isGroup: true });
  });

  it("mengabaikan pesan non-teks", () => {
    expect(toIncomingMessage(message())).toBeNull();
  });

  it("mengabaikan pesan tanpa id/remoteJid", () => {
    expect(toIncomingMessage(message({ id: "" }))).toBeNull();
    expect(
      toIncomingMessage({
        key: { id: "m2", remoteJid: null },
        message: { conversation: "x" },
      } as unknown as WAMessage),
    ).toBeNull();
  });
});
