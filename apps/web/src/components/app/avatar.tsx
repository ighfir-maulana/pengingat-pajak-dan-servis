import { cn } from "@/lib/utils";

// Avatar inisial sesuai DESIGN.md bagian 5.8: lingkaran 32 px, `label-md`.
export function Avatar({
  name,
  className,
  tone = "muted",
}: {
  name: string;
  className?: string;
  /** `inverse` untuk latar navy (header), `muted` untuk daftar anggota. */
  tone?: "muted" | "inverse";
}) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <span
      aria-hidden
      className={cn(
        "label-md flex size-8 shrink-0 items-center justify-center rounded-full",
        tone === "inverse"
          ? "bg-brand text-brand-foreground font-extrabold"
          : "bg-primary text-brand",
        className,
      )}
    >
      {initial}
    </span>
  );
}
