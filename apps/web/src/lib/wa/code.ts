import { randomInt } from "node:crypto";

// Tanpa karakter membingungkan: 0, O, 1, I (PRD 6.2).
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

export function generateWaCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CHARSET[randomInt(CHARSET.length)];
  }
  return code;
}
