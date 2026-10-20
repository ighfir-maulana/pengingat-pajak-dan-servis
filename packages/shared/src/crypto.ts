import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;

// Membaca kunci base64 dari env dan memvalidasi panjangnya 32 byte.
// Pesan galat hanya menyebut nama env dan panjang, tidak pernah nilainya.
function readKey(envName: string): Buffer {
  const raw = process.env[envName];
  if (!raw) {
    throw new Error(`Env ${envName} belum diatur.`);
  }

  const key = Buffer.from(raw, "base64");
  if (key.length !== KEY_BYTES) {
    throw new Error(
      `Env ${envName} harus base64 dari ${KEY_BYTES} byte (didapat ${key.length} byte).`,
    );
  }

  return key;
}

function currentKeyVersion(): string {
  return process.env.ENC_KEY_CURRENT ?? "v1";
}

// Versi "v1" memilih kunci ENC_KEY_V1 (memungkinkan rotasi kunci).
function keyForVersion(version: string): Buffer {
  if (!/^v\d+$/.test(version)) {
    throw new Error("Versi kunci enkripsi tidak valid.");
  }
  return readKey(`ENC_KEY_${version.toUpperCase()}`);
}

// Format tersimpan: `v1.` + base64url(iv 12 byte + ciphertext + tag 16 byte).
export function encrypt(plain: string, aad: string): string {
  const version = currentKeyVersion();
  const key = keyForVersion(version);

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));

  const ciphertext = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  const payload = Buffer.concat([iv, ciphertext, tag]);
  return `${version}.${payload.toString("base64url")}`;
}

// Melempar galat bila autentikasi gagal (AAD salah, ciphertext/tag diubah,
// kunci salah, atau format rusak).
export function decrypt(stored: string, aad: string): string {
  const separator = stored.indexOf(".");
  if (separator === -1) {
    throw new Error("Format ciphertext tidak valid.");
  }

  const version = stored.slice(0, separator);
  const payload = Buffer.from(stored.slice(separator + 1), "base64url");
  if (payload.length < IV_BYTES + TAG_BYTES) {
    throw new Error("Ciphertext terlalu pendek.");
  }

  const key = keyForVersion(version);
  const iv = payload.subarray(0, IV_BYTES);
  const tag = payload.subarray(payload.length - TAG_BYTES);
  const ciphertext = payload.subarray(IV_BYTES, payload.length - TAG_BYTES);

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(tag);

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString("utf8");
}

// blindIndex = hex(HMAC_SHA256(HMAC_KEY, `${purpose}:${normalized}`))
export function blindIndex(normalized: string, purpose: "wa" | "plat"): string {
  const key = readKey("HMAC_KEY");
  return createHmac("sha256", key)
    .update(`${purpose}:${normalized}`)
    .digest("hex");
}

// Token undangan: 32 byte acak dalam base64url (43 karakter tanpa padding).
export function createInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

// Yang disimpan di database hanya hash SHA-256 (hex) dari token mentah.
export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
