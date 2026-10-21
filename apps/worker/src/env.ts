// Dev: muat apps/worker/.env (cwd = paket worker). Di produksi variabel
// lingkungan datang dari platform dan berkas ini tidak ada.
try {
  process.loadEnvFile();
} catch {
  // Tidak ada .env; config akan memvalidasi process.env.
}
