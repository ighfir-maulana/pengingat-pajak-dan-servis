import { PlateBadge } from "@/components/vehicles/plate-badge";
import { WhatsAppTile } from "@/components/wa/whatsapp-tile";

// Ringkasan pesan bot asli (packages/shared/src/messages.ts), tanpa format
// tebal WhatsApp karena kartu ini menampilkan teks polos.
const BOT_TEXT = [
  "🔔 Halo, pengingat pajak kendaraan garasi Keluarga:",
  "1. Avanza (B 1234 XYZ): pajak tahunan jatuh tempo 12 Nov 2026 (7 hari lagi)",
  "2. Beat (D 88 AB): ganti STNK dan pelat 5 tahunan jatuh tempo 12 Nov 2026 (7 hari lagi)",
].join("\n");

const CONFIRMATION = [
  "Siap, sudah saya catat ✅ Pajak Avanza sudah diperpanjang.",
  "📅 Jatuh tempo berikutnya: 12 Nov 2027",
  "Salah catat? Balas BATAL dalam 10 menit.",
].join("\n");

// Komposisi hero (DESIGN.md bagian 10.1): kartu chat miring, plat melayang,
// dan kartu "H-7". Dekoratif dari HTML/CSS; pembaca layar mendapat ringkasan
// lewat teks sr-only. Tanpa logo atau warna merek WhatsApp.
export function ChatMockup() {
  return (
    <>
      <div aria-hidden="true" className="relative mx-auto w-full max-w-sm py-6">
        <div className="float-slow absolute -top-1 -left-3 z-10 -rotate-[5deg]">
          <PlateBadge
            plate="B1234XYZ"
            stnkDue="2028-08-01"
            variant="light"
            className="border-primary shadow-[0_12px_24px_rgba(0,0,0,0.35)]"
          />
        </div>
        <WhatsAppTile
          botText={BOT_TEXT}
          userText="1 SUDAH"
          confirmationText={CONFIRMATION}
          hint="Contoh tampilan, bukan percakapan pengguna sungguhan."
          className="rotate-2 rounded-3xl p-5 shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5)]"
        />
        <div className="float-slower bg-brand text-brand-foreground absolute right-[-0.5rem] bottom-8 z-10 -rotate-3 rounded-2xl px-4 py-2.5 leading-5 font-extrabold shadow-[0_14px_28px_rgba(0,0,0,0.35)]">
          <span className="block text-[0.6875rem] font-bold tracking-wider opacity-70">
            JATUH TEMPO
          </span>
          <span className="text-[1.75rem] leading-[1.875rem] tracking-tight">H-7</span>
        </div>
      </div>
      <p className="sr-only">
        Contoh percakapan: bot mengirim pengingat dua kendaraan, pengguna
        membalas 1 SUDAH, lalu bot mengonfirmasi jatuh tempo berikutnya.
      </p>
    </>
  );
}
