import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Kebijakan Privasi · GarasiKita",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2 border-t pt-5 first:border-t-0 first:pt-0">
      <h2 className="text-primary text-lg font-extrabold tracking-tight">{title}</h2>
      <div className="text-muted-foreground space-y-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function PrivacyPage() {
  return (
    <AuthShell
      title="Kebijakan Privasi"
      description="Terakhir diperbarui: 21 Desember 2026"
      wide
      showPrivacyLink={false}
    >
      <div className="space-y-5">

      <Section title="Dasar hukum">
        <p>
          Kebijakan ini disusun mengikuti Undang-Undang No. 27 Tahun 2022
          tentang Pelindungan Data Pribadi (UU PDP). GarasiKita memproses data
          pribadi berdasarkan <strong>persetujuan</strong> yang kamu berikan
          saat mendaftar dan saat memverifikasi nomor WhatsApp, serta untuk
          menjalankan layanan pengingat yang kamu minta.
        </p>
      </Section>

      <Section title="Data yang kami simpan">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Akun:</strong> email, nama tampilan, waktu persetujuan, dan
            preferensi pengingat.
          </li>
          <li>
            <strong>Nomor WhatsApp</strong> (terenkripsi), status verifikasi,
            dan pilihan berhenti menerima pesan.
          </li>
          <li>
            <strong>Kendaraan:</strong> plat dan nama pemilik (terenkripsi),
            label, jenis, tanggal pajak/STNK, jadwal servis, serta riwayat
            perubahan tanggal.
          </li>
          <li>
            <strong>Pesan:</strong> isi pesan WhatsApp yang kamu kirim ke bot
            dan isi pengingat yang kami kirim (terenkripsi).
          </li>
        </ul>
        <p>Foto STNK tidak disimpan.</p>
      </Section>

      <Section title="Mengapa data itu dipakai">
        <p>
          Untuk menampilkan dasbor kendaraan, mengirim pengingat pajak, STNK,
          dan servis lewat WhatsApp atau email, memproses balasan perintah
          seperti SUDAH dan TUNDA, memverifikasi nomor, serta menjaga keamanan
          aplikasi (misalnya membatasi percobaan login). Kami tidak memakai data
          untuk iklan, profiling, atau menjualnya kepada siapa pun.
        </p>
      </Section>

      <Section title="Siapa yang bisa melihat">
        <p>
          Kamu dan anggota garasi yang sama dapat melihat data kendaraan di
          garasi tersebut. Nomor WhatsApp hanya dipakai di server dan tidak
          ditampilkan ke anggota lain. Pengelola aplikasi tidak membuka isi
          pesan; log tidak memuat nomor, plat, nama pemilik, atau isi pesan.
        </p>
      </Section>

      <Section title="Pihak ketiga dan lokasi data">
        <p>
          Kami memakai penyedia layanan berikut untuk menjalankan aplikasi.
          Mereka memproses data hanya sejauh diperlukan untuk layanannya:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Supabase</strong>: database dan autentikasi akun.</li>
          <li><strong>Vercel</strong>: hosting situs web.</li>
          <li><strong>Render</strong>: server pengirim pesan WhatsApp dan email.</li>
          <li><strong>Brevo</strong>: pengiriman email pengingat dan akun.</li>
          <li><strong>WhatsApp (Meta)</strong>: pengiriman pesan ke nomormu.</li>
          <li><strong>Cloudflare Turnstile</strong>: pemeriksaan anti-bot saat login dan mendaftar.</li>
        </ul>
        <p>
          Server penyedia tersebut dapat berada di luar Indonesia (misalnya
          Singapura atau Amerika Serikat). Dengan memakai GarasiKita, kamu
          menyetujui transfer data ke lokasi tersebut. Data sensitif tetap
          terenkripsi dan kuncinya tidak dibagikan ke penyedia.
        </p>
      </Section>

      <Section title="Keamanan">
        <p>
          Data sensitif dienkripsi dengan AES-256-GCM, termasuk kunci sesi
          WhatsApp bot. Pencarian nomor dan plat memakai blind index
          HMAC-SHA256, bukan nilai asli. Akses database dibatasi dengan Row
          Level Security dan hak akses minimal; kunci enkripsi tidak pernah
          dikirim ke browser dan dirotasi secara berkala. Semua koneksi memakai
          HTTPS.
        </p>
      </Section>

      <Section title="Berapa lama disimpan">
        <ul className="list-disc space-y-1 pl-5">
          <li>Pesan masuk dan pengingat yang sudah terkirim: dihapus otomatis setelah 30 hari.</li>
          <li>Kode verifikasi WhatsApp: dihapus setelah kedaluwarsa.</li>
          <li>Akun yang tidak mengonfirmasi email: dihapus setelah 24 jam.</li>
          <li>Data akun, kendaraan, dan riwayat tanggal: selama akun aktif.</li>
          <li>Setelah akun dihapus, data pribadimu dihapus permanen.</li>
        </ul>
      </Section>

      <Section title="Hak kamu">
        <p>Sesuai UU PDP, kamu berhak untuk:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Mengakses dan mendapatkan salinan data:</strong> buka{" "}
            <strong>Pengaturan → Data saya → Unduh data saya</strong> untuk
            mengunduh file JSON berisi datamu.
          </li>
          <li>
            <strong>Memperbaiki data:</strong> ubah nama, nomor WhatsApp,
            preferensi, dan data kendaraan kapan saja.
          </li>
          <li>
            <strong>Menarik persetujuan:</strong> balas <strong>STOP</strong>{" "}
            ke bot untuk berhenti menerima WhatsApp, atau matikan email
            pengingat di Pengaturan.
          </li>
          <li>
            <strong>Menghapus akun:</strong> buka <strong>Pengaturan</strong>,
            ketik <span className="font-mono">HAPUS</span> pada bagian “Hapus
            akun”, lalu konfirmasi. Bila kamu masih Owner sebuah garasi,
            transfer kepemilikan atau hapus garasi tersebut lebih dulu.
          </li>
        </ul>
        <p>
          Data kendaraan milik garasi bersama tetap ada untuk anggota lain;
          referensi pembuat/pengguna undangan dan aktor perubahan tanggal
          dilepas dari akunmu.
        </p>
      </Section>

      <Section title="Bila terjadi kebocoran data">
        <p>
          Bila terjadi kegagalan pelindungan data pribadi, kami akan memberi
          tahu pengguna yang terdampak secara tertulis paling lambat 3 × 24 jam
          sejak kejadian diketahui, beserta data yang terdampak dan langkah
          penanganannya.
        </p>
      </Section>

      <Section title="Pertanyaan">
        <p>
          {CONTACT_EMAIL ? (
            <>
              Pertanyaan atau permintaan terkait data pribadi dapat dikirim ke{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">
                {CONTACT_EMAIL}
              </a>
              .
            </>
          ) : (
            "Pertanyaan atau permintaan terkait data pribadi dapat dikirim dengan membalas email dari GarasiKita."
          )}
        </p>
      </Section>
      </div>
    </AuthShell>
  );
}
