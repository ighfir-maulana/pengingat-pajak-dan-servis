import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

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
    <section className="space-y-2">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      <div className="text-muted-foreground space-y-2 text-sm">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-8 px-4 py-10">
      <div className="space-y-2">
        <Link
          href="/"
          className="text-sm text-slate-500 underline-offset-4 hover:underline"
        >
          ← Kembali
        </Link>
        <p
          className="text-xs font-bold uppercase tracking-wider"
          style={{ color: "#006c4a" }}
        >
          Kebijakan
        </p>
        <h1 className="text-2xl font-bold text-slate-900">
          Kebijakan Privasi
        </h1>
        <p className="text-muted-foreground text-sm">
          Terakhir diperbarui: 24 Oktober 2026
        </p>
      </div>

      <Section title="Data yang kami simpan">
        <p>
          Email dan nama tampilan akun. Nomor WhatsApp dan data kendaraan
          (label, plat, nama pemilik bila diisi, tanggal pajak/STNK, serta
          riwayat perubahan tanggal) disimpan dalam bentuk terenkripsi.
          Pengingat, status pengiriman, dan pesan masuk/keluar juga disimpan
          terenkripsi. Untuk MVP, foto STNK tidak disimpan.
        </p>
      </Section>

      <Section title="Mengapa data itu dipakai">
        <p>
          Untuk menampilkan dasbor kendaraan, mengirim pengingat pajak/STNK
          lewat WhatsApp atau email, memverifikasi nomor, dan menjaga keamanan
          aplikasi. Kami tidak memakai data untuk iklan atau menjualnya.
        </p>
      </Section>

      <Section title="Siapa yang bisa melihat">
        <p>
          Kamu dan anggota garasi yang sama dapat melihat data kendaraan di
          garasi tersebut. Nomor WhatsApp hanya dipakai di server dan tidak
          ditampilkan ke anggota lain. Operator aplikasi tidak membuka isi
          pesan; log tidak memuat nomor, plat, nama pemilik, atau isi pesan.
        </p>
        <p>
          Layanan pendukung: Supabase (database dan autentikasi) dan Brevo
          (pengiriman email).
        </p>
      </Section>

      <Section title="Keamanan">
        <p>
          Data sensitif dienkripsi dengan AES-256-GCM. Pencarian nomor/plat
          memakai blind index, bukan nilai asli. Akses database dibatasi
          dengan RLS dan hak akses minimal; kunci enkripsi tidak pernah
          dikirim ke browser.
        </p>
      </Section>

      <Section title="Berapa lama disimpan">
        <p>
          Selama akun aktif. Pesan masuk dan antrean pesan yang sudah selesai
          dihapus otomatis setelah lebih dari 30 hari; kode verifikasi
          kedaluwarsa dibersihkan. Setelah akun dihapus, data pribadi dihapus.
        </p>
      </Section>

      <Section title="Hak dan penghapusan akun">
        <p>
          Kamu dapat mengubah nama, preferensi email, dan nomor WhatsApp kapan
          saja. Untuk menghapus akun: buka <strong>Pengaturan</strong>, ketik{" "}
          <span className="font-mono">HAPUS</span> pada bagian “Hapus akun”,
          lalu konfirmasi. Bila kamu masih Owner sebuah garasi, transfer
          kepemilikan atau hapus garasi tersebut lebih dulu.
        </p>
        <p>
          Data kendaraan milik garasi bersama tetap ada untuk anggota lain;
          referensi pembuat/pengguna undangan dan aktor perubahan tanggal
          dilepas dari akunmu.
        </p>
      </Section>

      <Section title="Pertanyaan">
        <p>
          Hubungi pemilik aplikasi yang mengundangmu ke garasi untuk
          pertanyaan tentang data pribadi.
        </p>
      </Section>
    </main>
  );
}
