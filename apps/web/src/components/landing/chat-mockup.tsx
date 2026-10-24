import { cn } from "@/lib/utils";

interface Bubble {
  from: "bot" | "user";
  text: string;
}

// Teks mengikuti PRD bagian 8 (pengingat dua item, balasan, konfirmasi).
const BUBBLES: Bubble[] = [
  {
    from: "bot",
    text: [
      "Halo, pengingat pajak kendaraan garasi Keluarga:",
      "1. Avanza (B 1234 XY): pajak tahunan jatuh tempo 12 Nov 2026 (H-7)",
      "2. Beat (D 5678 Z): ganti STNK dan pelat 5 tahunan jatuh tempo 12 Nov 2026 (H-7)",
      "",
      "Balas 1 SUDAH bila sudah dibayar, atau 1 TUNDA untuk diingatkan besok.",
    ].join("\n"),
  },
  { from: "user", text: "1 SUDAH" },
  {
    from: "bot",
    text: "Tercatat: Avanza sudah diperpanjang. Jatuh tempo berikutnya 12 Nov 2027. Salah catat? Balas BATAL dalam 10 menit.",
  },
];

// Mockup dekoratif dari HTML/CSS (DESIGN.md bagian 10.4). Tanpa logo atau
// warna merek WhatsApp; pembaca layar mendapat ringkasan lewat teks sr-only.
export function ChatMockup() {
  return (
    <>
      <div
        aria-hidden="true"
        className="bg-card w-full max-w-sm rounded-2xl border p-4 shadow-sm"
      >
        <div className="space-y-3">
          {BUBBLES.map((bubble, index) => (
            <div
              key={index}
              className={cn(
                "flex",
                bubble.from === "user" ? "justify-end" : "justify-start",
              )}
            >
              <p
                className={cn(
                  "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed whitespace-pre-line",
                  bubble.from === "user"
                    ? "bg-accent-soft text-foreground"
                    : "bg-muted text-foreground",
                )}
              >
                {bubble.text}
              </p>
            </div>
          ))}
        </div>
      </div>
      <p className="sr-only">
        Contoh percakapan: bot mengirim pengingat dua kendaraan, pengguna
        membalas 1 SUDAH, lalu bot mengonfirmasi jatuh tempo berikutnya.
      </p>
    </>
  );
}
