import { PlateBadge } from "@/components/vehicles/plate-badge";
import { WhatsAppTile } from "@/components/wa/whatsapp-tile";

const BOT_TEXT = [
  "Halo, pengingat pajak kendaraan garasi Keluarga:",
  "1. Avanza (B 1234 XYZ): pajak tahunan jatuh tempo 12 Nov 2026 (H-7)",
  "2. Beat (D 88 AB): ganti STNK dan pelat 5 tahunan jatuh tempo 12 Nov 2026 (H-7)",
].join("\n");

const CONFIRMATION =
  "Tercatat: Avanza sudah diperpanjang. Jatuh tempo berikutnya 12 Nov 2027. Salah catat? Balas BATAL dalam 10 menit.";

// Mockup dekoratif dari HTML/CSS (DESIGN.md bagian 10.4). Tanpa logo atau
// warna merek WhatsApp; pembaca layar mendapat ringkasan lewat teks sr-only.
export function ChatMockup() {
  return (
    <>
      <div aria-hidden="true" className="w-full max-w-sm">
        <WhatsAppTile
          botText={BOT_TEXT}
          userText="1 SUDAH"
          confirmationText={CONFIRMATION}
          hint="Balas 1 SUDAH untuk konfirmasi."
        >
          <PlateBadge plate="B1234XYZ" stnkDue="2028-08-01" />
        </WhatsAppTile>
      </div>
      <p className="sr-only">
        Contoh percakapan: bot mengirim pengingat dua kendaraan, pengguna
        membalas 1 SUDAH, lalu bot mengonfirmasi jatuh tempo berikutnya.
      </p>
    </>
  );
}
