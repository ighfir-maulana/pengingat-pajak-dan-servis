export type CommandName =
  | "sudah"
  | "tunda"
  | "batal"
  | "status"
  | "stop"
  | "mulai"
  | "bantuan";

export type ParsedCommand =
  | { kind: "verif"; code: string }
  | { kind: CommandName; index: number | null }
  | { kind: "unknown" };

const VERIF_PATTERN = /^verif ([a-z0-9]{6})$/;
const COMMAND_PATTERN =
  /^(\d+ )?(sudah|udah|done|selesai|tunda|nanti|besok|batal|status|stop|berhenti|mulai|bantuan|help|menu)$/;

const SYNONYMS = new Map<string, CommandName>([
  ["sudah", "sudah"],
  ["udah", "sudah"],
  ["done", "sudah"],
  ["selesai", "sudah"],
  ["tunda", "tunda"],
  ["nanti", "tunda"],
  ["besok", "tunda"],
  ["batal", "batal"],
  ["status", "status"],
  ["stop", "stop"],
  ["berhenti", "stop"],
  ["mulai", "mulai"],
  ["bantuan", "bantuan"],
  ["help", "bantuan"],
  ["menu", "bantuan"],
]);

// Normalisasi sesuai ARCHITECTURE.md bagian 9.3:
// huruf kecil, buang tanda baca (sisakan huruf, angka, spasi), rapikan spasi.
function normalizeCommandText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseCommand(text: string): ParsedCommand {
  const normalized = normalizeCommandText(text);

  const verif = VERIF_PATTERN.exec(normalized);
  if (verif !== null) {
    return { kind: "verif", code: verif[1] };
  }

  const command = COMMAND_PATTERN.exec(normalized);
  if (command !== null) {
    const commandName = SYNONYMS.get(command[2]);
    if (commandName === undefined) {
      return { kind: "unknown" };
    }

    const indexPart = command[1];
    return {
      kind: commandName,
      index: indexPart ? Number.parseInt(indexPart.trim(), 10) : null,
    };
  }

  return { kind: "unknown" };
}
