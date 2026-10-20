import { randomBytes } from "node:crypto";

import { beforeAll, describe, expect, it } from "vitest";

import { blindIndex, createInviteToken, decrypt, encrypt, hashInviteToken } from "./crypto";

const validEncKey = randomBytes(32).toString("base64");
const validHmacKey = randomBytes(32).toString("base64");

beforeAll(() => {
  process.env.ENC_KEY_V1 = validEncKey;
  process.env.HMAC_KEY = validHmacKey;
  process.env.ENC_KEY_CURRENT = "v1";
});

describe("encrypt / decrypt", () => {
  it("round trip mengembalikan plaintext semula", () => {
    const stored = encrypt("081234567890", "profiles.nomor_wa");
    expect(decrypt(stored, "profiles.nomor_wa")).toBe("081234567890");
  });

  it("round trip untuk teks unicode", () => {
    const text = "Nama pemilik: Budi — «kutip» ✓";
    const stored = encrypt(text, "vehicles.owner_name");
    expect(decrypt(stored, "vehicles.owner_name")).toBe(text);
  });

  it("menghasilkan format v1. + base64url", () => {
    const stored = encrypt("x", "aad");
    expect(stored.startsWith("v1.")).toBe(true);
    expect(stored.split(".")[1]).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("memakai IV acak sehingga dua enkripsi berbeda", () => {
    expect(encrypt("sama", "aad")).not.toBe(encrypt("sama", "aad"));
  });

  it("gagal bila AAD berbeda", () => {
    const stored = encrypt("rahasia", "profiles.nomor_wa");
    expect(() => decrypt(stored, "vehicles.plat")).toThrow();
  });

  it("gagal bila ciphertext diubah", () => {
    const stored = encrypt("rahasia", "aad");
    const separator = stored.indexOf(".");
    const version = stored.slice(0, separator);
    const payload = Buffer.from(stored.slice(separator + 1), "base64url");
    payload[12] ^= 0xff;
    const tampered = `${version}.${payload.toString("base64url")}`;
    expect(() => decrypt(tampered, "aad")).toThrow();
  });

  it("gagal bila tag autentikasi diubah", () => {
    const stored = encrypt("rahasia", "aad");
    const separator = stored.indexOf(".");
    const version = stored.slice(0, separator);
    const payload = Buffer.from(stored.slice(separator + 1), "base64url");
    payload[payload.length - 1] ^= 0xff;
    const tampered = `${version}.${payload.toString("base64url")}`;
    expect(() => decrypt(tampered, "aad")).toThrow();
  });

  it("gagal bila awalan versi tidak ada", () => {
    expect(() => decrypt("tanpa-titik", "aad")).toThrow();
  });

  it("menolak kunci enkripsi yang bukan 32 byte", () => {
    const original = process.env.ENC_KEY_V1;
    try {
      process.env.ENC_KEY_V1 = Buffer.from("terlalu pendek").toString("base64");
      expect(() => encrypt("x", "aad")).toThrow();
    } finally {
      process.env.ENC_KEY_V1 = original;
    }
  });

  it("menolak bila kunci enkripsi tidak diatur", () => {
    const original = process.env.ENC_KEY_V1;
    try {
      delete process.env.ENC_KEY_V1;
      expect(() => encrypt("x", "aad")).toThrow();
    } finally {
      process.env.ENC_KEY_V1 = original;
    }
  });
});

describe("blindIndex", () => {
  it("deterministik untuk input dan purpose yang sama", () => {
    const first = blindIndex("6281234567890", "wa");
    const second = blindIndex("6281234567890", "wa");
    expect(first).toBe(second);
  });

  it("berbeda antar purpose", () => {
    expect(blindIndex("L1234AB", "wa")).not.toBe(
      blindIndex("L1234AB", "plat"),
    );
  });

  it("berbeda untuk nilai berbeda", () => {
    expect(blindIndex("6281234567890", "wa")).not.toBe(
      blindIndex("6281234567891", "wa"),
    );
  });

  it("berupa hex SHA-256 (64 karakter)", () => {
    expect(blindIndex("6281234567890", "wa")).toMatch(/^[0-9a-f]{64}$/);
  });

  it("menolak bila HMAC_KEY tidak diatur", () => {
    const original = process.env.HMAC_KEY;
    try {
      delete process.env.HMAC_KEY;
      expect(() => blindIndex("x", "wa")).toThrow();
    } finally {
      process.env.HMAC_KEY = original;
    }
  });
});

describe("invite token", () => {
  it("token 32 byte base64url (43 karakter)", () => {
    const token = createInviteToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("token selalu berbeda", () => {
    expect(createInviteToken()).not.toBe(createInviteToken());
  });

  it("hash berupa hex SHA-256 (64 karakter) dan deterministik", () => {
    const token = createInviteToken();
    const hash = hashInviteToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashInviteToken(token)).toBe(hash);
  });

  it("hash tidak sama dengan token mentah", () => {
    const token = createInviteToken();
    expect(hashInviteToken(token)).not.toBe(token);
  });

  it("token berbeda menghasilkan hash berbeda", () => {
    expect(hashInviteToken("a")).not.toBe(hashInviteToken("b"));
  });
});
