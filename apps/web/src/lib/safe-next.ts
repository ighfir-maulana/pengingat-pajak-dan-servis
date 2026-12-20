// Tujuan redirect setelah login/daftar hanya boleh path internal. Nilai yang
// tidak aman (absolut, protocol-relative, backslash, karakter kontrol, atau
// apa pun yang setelah diurai pindah origin) diabaikan.
const BASE = "http://internal.invalid";

export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/")) {
    return null;
  }
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x20\x7f\\]/.test(value) || value.startsWith("//")) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE) {
    return null;
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
