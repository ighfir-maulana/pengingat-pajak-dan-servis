// Tujuan redirect setelah login/daftar hanya boleh path internal. Nilai yang
// tidak aman (absolut, protocol-relative, atau memakai backslash) diabaikan.
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/")) {
    return null;
  }
  if (value.startsWith("//") || value.includes("\\")) {
    return null;
  }
  return value;
}
