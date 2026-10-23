// Uji manual T7.5: kirim email uji ke ADMIN_EMAIL memakai SMTP di .env.
// Jalankan: pnpm --filter worker test:email
import "../env";

import { config } from "../config";
import { EmailProvider } from "./provider";

async function main(): Promise<void> {
  if (!config.smtp) {
    console.error(
      "SMTP belum diatur di apps/worker/.env (lihat docs/setup-brevo-smtp.md).",
    );
    process.exit(1);
  }

  const provider = new EmailProvider({ smtp: config.smtp });
  const result = await provider.send({
    to: config.ADMIN_EMAIL,
    subject: "Uji email worker Garasi Keluarga",
    text: "Ini email uji dari worker. Jika kamu menerimanya, konfigurasi SMTP Brevo sudah benar.",
  });

  if (!result.ok) {
    console.error("Email uji gagal dikirim.");
    process.exit(1);
  }

  console.log("Email uji terkirim. Periksa kotak masuk (dan folder Spam).");
}

main().catch(() => {
  console.error("Email uji gagal dikirim.");
  process.exit(1);
});
