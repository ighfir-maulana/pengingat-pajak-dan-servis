// Pustaka libsignal (dipakai Baileys) menulis langsung ke console, termasuk
// objek sesi yang memuat kunci privat, sehingga melewati redaksi pino.
// Teks tetap dicetak (QR dan galat konfigurasi memakai console); objek tidak.
const METHODS = ["log", "info", "warn", "error", "debug"] as const;
const HIDDEN = "[disembunyikan]";

type ConsoleLike = Pick<Console, (typeof METHODS)[number]>;

function sanitize(value: unknown): unknown {
  const hidden =
    (typeof value === "object" && value !== null) ||
    typeof value === "function";
  return hidden ? HIDDEN : value;
}

export function guardConsole(target: ConsoleLike = console): void {
  for (const method of METHODS) {
    const original = target[method].bind(target);
    target[method] = (...args: unknown[]) => {
      original(...args.map(sanitize));
    };
  }
}
