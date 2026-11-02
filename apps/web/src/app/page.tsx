import {
  CalendarDays,
  Check,
  ChevronDown,
  MessageCircle,
  Shield,
  ShieldCheck,
  Star,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { ChatMockup } from '@/components/landing/chat-mockup';
import { CtaButtons } from '@/components/landing/cta-buttons';
import { Reveal } from '@/components/landing/reveal';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { getSignupStatusCached } from '@/lib/signup-status.server';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';

const TITLE = 'GarasiKita - Pengingat pajak dan servis kendaraan';
const EMERALD = '#006c4a';

const DESCRIPTION =
  'Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu kata, selesai.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'GarasiKita',
    title: TITLE,
    description: DESCRIPTION,
  },
};

const PILLARS = [
  {
    id: 'pkb',
    label: 'Pilar #1 Â· Siklus 1 Tahun',
    icon: CalendarDays,
    title: 'Pajak Kendaraan Bermotor (Tahunan / PKB)',
    description:
      'Deteksi otomatis tanggal jatuh tempo STNK dengan kalkulasi akurat. Dapatkan alert berjenjang pada H-30, H-14, H-7, dan H-1.',
    features: [
      'Panduan bayar via m-Banking terpopuler',
      'Pengingat berjenjang H-30, H-7, H-1',
      'Sinkronisasi Google Calendar',
    ],
    risk: 'Denda 25% + Bunga PKB',
    riskColor: 'text-amber-700',
    badge: null as string | null,
  },
  {
    id: 'plat',
    label: 'Pilar #2 Â· Siklus 5 Tahun',
    icon: Shield,
    title: 'Ganti Pelat Nomor & STNK 5 Tahunan',
    description:
      'Mencegah penghapusan registrasi kendaraan permanen (Pasal 74 UU LLAJ). Diingatkan 60 hari sebelumnya untuk mempersiapkan berkas cek fisik.',
    features: [
      'Checklist berkas KTP, STNK, BPKB lengkap',
      'Panduan alur cek fisik di Samsat Induk',
      'Mencegah status kendaraan bodong permanen',
    ],
    risk: 'Penghapusan Data Regident',
    riskColor: 'text-red-600',
    badge: 'KRUSIAL (UU LLAJ)',
  },
  {
    id: 'servis',
    label: 'Pilar #3 Â· Berbasis Waktu',
    icon: Wrench,
    title: 'Servis Berkala & Penggantian Oli Mesin',
    description:
      'Kondisi performa mesin tetap prima. Log riwayat penggantian oli dan tune-up secara presisi agar nilai jual kembali tetap tinggi.',
    features: [
      'Katalog riwayat servis & garansi bengkel',
      'Pengingat berbasis interval waktu',
      'Menjaga harga jual kembali (Resale Value)',
    ],
    risk: 'Mesin Awet & Resale Prima',
    riskColor: 'text-emerald-700',
    badge: null as string | null,
  },
] as const;

const STEPS = [
  {
    num: '01',
    title: 'Notifikasi WhatsApp Tiba Tepat Waktu',
    description:
      'Pesan otomatis dikirim pada H-30, H-7, dan H-1 sebelum tenggat. Menyajikan identitas plat, estimasi jatuh tempo, dan instruksi ringkas.',
    preview: 'âš ï¸ H-7: Pajak Avanza B 2024 XYZ jatuh tempo tgl 12 Nov.',
  },
  {
    num: '02',
    title: 'Balas Cepat "1 SUDAH" atau "2 TUNDA"',
    description:
      'Tanpa login password rumit. Sistem langsung mengenali konfirmasi kamu, memperbarui status, dan menata pengingat tahun berikutnya.',
    preview: '"1 SUDAH" â†’ Sistem mengesahkan lunas & mematikan alarm.',
  },
  {
    num: '03',
    title: 'Email Backup & Notifikasi Keluarga',
    description:
      'Jika nomor WhatsApp sedang offline, cadangan pengingat diteruskan ke email terdaftar. Seluruh anggota garasi otomatis disinkronkan.',
    preview: '"Email Digest + Broadcast ke keluarga: Mobil sudah lunas."',
  },
];

const FAMILY_BENEFITS = [
  {
    icon: Users,
    title: 'Multi-Penerima Notifikasi',
    description:
      'Notifikasi WA otomatis dikirim serempak ke Suami dan Istri, mencegah lupa akibat kesibukan kerja.',
  },
  {
    icon: MessageCircle,
    title: 'Sinkronisasi Transparan',
    description:
      'Saat Ayah membalas "1 SUDAH", Ibu langsung menerima update instan tentang kendaraan yang sudah selesai.',
  },
  {
    icon: ShieldCheck,
    title: 'Keamanan Peran Garasi',
    description:
      'Admin dapat mengedit data kendaraan, sementara anggota keluarga hanya menerima pengingat operasional.',
  },
];

const TESTIMONIALS = [
  {
    initials: 'AN',
    name: 'Agung Nugroho',
    role: 'Kepala Keluarga â€¢ 2 Mobil, 1 Motor (Bintaro)',
    quote:
      '"Paling suka fitur balas \'1 SUDAH\' di WhatsApp. Dulu tiap tahun pasti telat bayar pajak motor matic istri sampai kena denda 300 ribu. Sekarang selalu on-time!"',
  },
  {
    initials: 'DW',
    name: 'dr. Dian Wulandari',
    role: 'Dokter Gigi â€¢ Pemilik Mazda CX-5 (Surabaya)',
    quote:
      '"Penyelamat pas ganti plat 5 tahunan! GarasiKita ngingetin 2 bulan sebelumnya, lengkap sama dokumen apa aja yang harus dibawa ke Samsat. Sangat rekomen!"',
  },
  {
    initials: 'FK',
    name: 'Ferry Kurniawan',
    role: 'Komunitas Innova Reborn Community (Bandung)',
    quote:
      '"Fitur Garasi Bersama-nya gokil. Saya setting nomor istri, pas saya udah bayar dan balas \'1 SUDAH\', mereka langsung dapat konfirmasi. Nggak ada lagi drama saling lupa bayar pajak."',
  },
];

const WITHOUT_GK = [
  'Denda keterlambatan PKB 25% + bunga (Rp 750rb - Rp 1,5jt+)',
  'Denda SWDKLLJ Jasa Raharja (Rp 35rb - Rp 100rb)',
  'Tilang STNK mati di jalan Pasal 288 UU LLAJ (Rp 500rb / tilang)',
  'Risiko STNK mati 2 tahun â€” data dihapus permanen (Pasal 74)',
];

const WITH_GK = [
  'Denda Pajak PKB & SWDKLLJ: Rp 0 (Pasti Tepat Waktu)',
  'Risiko tilang polisi lalu lintas: 0% (Surat selalu aktif)',
  'Status registrasi kendaraan: Aman & Terverifikasi Legal',
  'Biaya langganan paket dasar GarasiKita: Rp 0 / bulan',
];

const FAQ = [
  {
    question: 'Apakah berbayar?',
    answer:
      'Paket Dasar gratis selamanya untuk 1â€“2 kendaraan. Kuota akun saat ini 30 pengguna; bila penuh, pendaftaran ditutup sementara.',
  },
  {
    question: 'Apakah terhubung ke Samsat?',
    answer: 'Tidak. Tanggal kamu isi sendiri, dan sistem tidak mengecek status pajak ke Samsat.',
  },
  {
    question: 'Bagaimana kalau WhatsApp bermasalah?',
    answer: 'Pengingat dikirim lewat email sebagai cadangan agar tidak ada yang terlewat.',
  },
  {
    question: 'Siapa yang bisa melihat data kendaraan?',
    answer: 'Hanya anggota garasi yang sama. Nomor WA, plat, dan nama tersimpan terenkripsi.',
  },
  {
    question: 'Bisakah berhenti menerima pesan?',
    answer: 'Bisa. Balas STOP kapan saja dari WhatsApp, pengingat langsung berhenti.',
  },
  {
    question: 'Apakah nomor WhatsApp saya aman?',
    answer: 'Disimpan terenkripsi AES-256 dan tidak dibagikan ke pihak lain.',
  },
];

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isLoggedIn = user !== null;

  const signupStatus = await getSignupStatusCached();
  const quotaOpen =
    signupStatus === null || (signupStatus.open && signupStatus.used < signupStatus.max);
  const showCounter = signupStatus !== null && quotaOpen;

  return (
    <div className="min-h-dvh">
      <a
        href="#konten"
        className="focus:bg-background focus:ring-ring sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-offset-2"
      >
        Lewati ke konten
      </a>

      {/* â”€â”€ Header â”€â”€ */}
      <header className="bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] sticky top-0 z-50 w-full">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 md:px-8">
          <Link href="/" className="flex items-center gap-2">
            <span
              className="flex size-9 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ background: EMERALD }}
            >
              <Shield className="size-5" aria-hidden />
            </span>
            <div className="flex flex-col leading-none">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">
                GarasiKita
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                Automasi Pajak & Servis
              </span>
            </div>
          </Link>
          <nav className="hidden items-center gap-1 xl:flex">
            {[
              { href: '#fitur-utama', label: 'Fitur' },
              { href: '#cara-kerja', label: 'Cara Kerja' },
              { href: '#harga', label: 'Harga' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          {isLoggedIn ? (
            <Link
              href="/garages"
              className={cn(
                buttonVariants({ variant: 'default', size: 'sm' }),
                'h-10 px-4',
              )}
              style={{ background: EMERALD }}
            >
              Buka garasi
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'sm' }),
                  'h-10 px-4',
                )}
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: 'default', size: 'sm' }),
                  'h-10 px-4 text-white',
                )}
                style={{ background: EMERALD }}
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </header>

      <main id="konten">
        {/* â”€â”€ Hero â”€â”€ */}
        <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-slate-100/60 to-white pt-8 pb-16 md:pt-12 md:pb-24">
          <div
            className="pointer-events-none absolute -top-24 left-1/4 size-96 rounded-full blur-3xl"
            style={{ background: 'rgba(0,108,74,0.15)' }}
            aria-hidden
          />
          <div
            className="pointer-events-none absolute top-16 right-10 size-96 rounded-full blur-3xl"
            style={{ background: 'rgba(203,213,225,0.4)' }}
            aria-hidden
          />
          <div className="relative mx-auto max-w-7xl px-4 md:px-8">
            <div className="mx-auto max-w-4xl space-y-5 text-center">
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-5xl">
                Jangan Sampai Kena Denda atau Ditilang.{' '}
                <span style={{ color: EMERALD }}>Pajak &amp; Servis Kendaraan</span> Anda Selalu Tepat
                Waktu.
              </h1>
              <p className="mx-auto max-w-2xl text-base leading-relaxed text-slate-600 md:text-lg">
                Notifikasi otomatis langsung ke WhatsApp seluruh anggota keluarga. Pengingat Pajak
                Tahunan (PKB), Ganti Pelat 5 Tahunan, hingga Servis &amp; Ganti Oli. Cukup balas{' '}
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-900">
                  &ldquo;1 SUDAH&rdquo;
                </span>{' '}
                untuk menyelesaikan tugas.
              </p>

              {!isLoggedIn && !quotaOpen && signupStatus ? (
                <div className="mx-auto max-w-sm rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    {signupStatus.open
                      ? 'Kuota penuh untuk saat ini.'
                      : 'Pendaftaran ditutup sementara.'}
                  </p>
                  <Link
                    href="/login"
                    className={cn(buttonVariants({ variant: 'default', size: 'sm' }), 'mt-3 h-11 w-full')}
                    style={{ background: EMERALD }}
                  >
                    Masuk
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <CtaButtons isLoggedIn={isLoggedIn} quotaOpen={quotaOpen} tone="light" />
                  <Link
                    href="#simulasi-wa"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <MessageCircle className="size-5" style={{ color: EMERALD }} aria-hidden />
                    Lihat Simulasi Notifikasi
                  </Link>
                </div>
              )}

              {!isLoggedIn && showCounter && signupStatus ? (
                <div className="mx-auto max-w-sm space-y-1.5">
                  <p className="text-sm text-slate-500">
                    {signupStatus.used} dari {signupStatus.max} tempat terisi
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Kuota pendaftaran"
                    aria-valuemin={0}
                    aria-valuemax={signupStatus.max}
                    aria-valuenow={signupStatus.used}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (signupStatus.used / signupStatus.max) * 100)}%`,
                        background: EMERALD,
                      }}
                    />
                  </div>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-sm text-slate-500">
                <span className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
                  ))}
                </span>
                <span className="font-bold text-slate-900">Dipercaya keluarga Indonesia</span>
              </div>

              <p className="mx-auto max-w-xl text-sm text-slate-500">
                Tanggal diisi sendiri dan sistem tidak mengecek status ke Samsat. Bila WhatsApp
                bermasalah, email menjadi cadangan.
              </p>
            </div>

            {/* Hero Mockup: 2-panel grid */}
            <div
              id="simulasi-wa"
              className="mt-12 grid grid-cols-1 items-stretch gap-6 scroll-mt-20 lg:grid-cols-2"
            >
              {/* LEFT: Dashboard mockup */}
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-10 items-center justify-center rounded-xl text-white"
                      style={{ background: EMERALD }}
                    >
                      <Shield className="size-5" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Garasi Keluarga Ridwan</h3>
                      <p className="text-xs text-slate-500">Jakarta Selatan Â· 3 Kendaraan Aktif</p>
                    </div>
                  </div>
                  <div className="flex -space-x-1.5">
                    <span className="flex size-8 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: EMERALD }}>R</span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">S</span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">D</span>
                  </div>
                </div>

                {/* Vehicle 1 â€” Mendesak */}
                <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="absolute bottom-0 left-0 top-0 w-1 rounded-l-xl bg-amber-500" />
                  <div className="flex flex-wrap items-center justify-between gap-2 pl-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-extrabold tracking-wider text-white">
                        B 1982 KZZ
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Honda HR-V SE 2022</p>
                        <p className="text-xs text-slate-500">Ridwan</p>
                      </div>
                    </div>
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                      H-14 Jatuh Tempo
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 pl-3 text-center">
                    <div className="rounded-md bg-amber-50 p-1.5">
                      <p className="text-[10px] font-bold text-amber-700">Pajak PKB</p>
                      <p className="text-xs font-bold text-amber-900">28 Okt 2025</p>
                    </div>
                    <div className="rounded-md bg-slate-100 p-1.5">
                      <p className="text-[10px] text-slate-500">Plat 5 Thn</p>
                      <p className="text-xs font-semibold text-slate-700">Okt 2027</p>
                    </div>
                    <div className="rounded-md bg-slate-100 p-1.5">
                      <p className="text-[10px] text-slate-500">Servis</p>
                      <p className="text-xs font-semibold text-slate-700">Aman</p>
                    </div>
                  </div>
                </div>

                {/* Vehicle 2 â€” Segera */}
                <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="absolute bottom-0 left-0 top-0 w-1 rounded-l-xl" style={{ background: EMERALD }} />
                  <div className="flex flex-wrap items-center justify-between gap-2 pl-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-extrabold tracking-wider text-white">
                        B 4321 STN
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Yamaha NMAX 2021</p>
                        <p className="text-xs text-slate-500">Sarah</p>
                      </div>
                    </div>
                    <span className="rounded-md px-2 py-0.5 text-xs font-bold" style={{ background: '#ecfdf5', color: '#065f46' }}>
                      Plat 5 Thn: Sisa 45 Hari
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 pl-3 text-center">
                    <div className="rounded-md bg-slate-100 p-1.5">
                      <p className="text-[10px] text-slate-500">Pajak PKB</p>
                      <p className="text-xs font-semibold text-slate-700">Lunas 2024</p>
                    </div>
                    <div className="rounded-md p-1.5" style={{ background: '#ecfdf5' }}>
                      <p className="text-[10px] font-bold" style={{ color: '#065f46' }}>Cek Fisik 5 Th</p>
                      <p className="text-xs font-bold" style={{ color: '#065f46' }}>15 Nov 2025</p>
                    </div>
                    <div className="rounded-md bg-slate-100 p-1.5">
                      <p className="text-[10px] text-slate-500">Ganti Oli</p>
                      <p className="text-xs font-semibold text-slate-700">Sisa 800 km</p>
                    </div>
                  </div>
                </div>

                {/* Vehicle 3 â€” Aman */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-extrabold tracking-wider text-white">
                        B 8899 AB
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Toyota Innova Zenix 2023</p>
                        <p className="text-xs text-slate-500">Kendaraan Utama</p>
                      </div>
                    </div>
                    <span className="rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      Semua Berkas Aman
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-md bg-slate-100 p-1.5">
                      <p className="text-[10px] text-slate-500">Pajak PKB</p>
                      <p className="text-xs font-semibold text-slate-700">Maret 2026</p>
                    </div>
                    <div className="rounded-md bg-slate-100 p-1.5">
                      <p className="text-[10px] text-slate-500">Plat 5 Thn</p>
                      <p className="text-xs font-semibold text-slate-700">Maret 2028</p>
                    </div>
                    <div className="rounded-md bg-slate-100 p-1.5">
                      <p className="text-[10px] text-slate-500">Servis</p>
                      <p className="text-xs font-semibold text-slate-700">Aman</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <svg className="size-3.5" style={{ color: EMERALD }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="M21 2H3v16h5l3 3 3-3h7V2z" />
                    </svg>
                    Sinkron otomatis ke Google Calendar
                  </span>
                </div>
              </div>

              {/* RIGHT: WhatsApp Chat mockup */}
              <div className="flex justify-center lg:justify-end">
                <ChatMockup />
              </div>
            </div>
          </div>
        </section>

        {/* â”€â”€ 3 Pilar â”€â”€ */}
        <Reveal>
          <section id="fitur-utama" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 md:px-8 md:py-24">
            <div className="mx-auto mb-10 max-w-3xl space-y-2 text-center">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                Cakupan Kepatuhan Kendaraan Total
              </p>
              <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                3 Pilar Pengingat yang Sering Terlewatkan Pemilik Kendaraan
              </h2>
              <p className="text-base text-slate-600">
                Dari pajak tahunan hingga regulasi ketat penghapusan data Samsat. GarasiKita menjaga
                legalitas &amp; keandalan mesin seluruh armada keluarga Anda.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <article
                    key={pillar.id}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-md transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    {pillar.badge && (
                      <div className="absolute right-0 top-0 rounded-bl-lg bg-amber-500 px-3 py-0.5 text-[10px] font-bold text-white">
                        {pillar.badge}
                      </div>
                    )}
                    <div className="space-y-4">
                      <div className="flex size-12 items-center justify-center rounded-xl bg-slate-100">
                        <Icon className="size-6" style={{ color: EMERALD }} aria-hidden />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                          {pillar.label}
                        </p>
                        <h3 className="text-lg font-bold text-slate-900">{pillar.title}</h3>
                        <p className="text-sm leading-relaxed text-slate-600">{pillar.description}</p>
                      </div>
                      <ul className="space-y-1.5">
                        {pillar.features.map((f) => (
                          <li key={f} className="flex items-center gap-2 text-sm text-slate-700">
                            <Check className="size-4 shrink-0" style={{ color: EMERALD }} aria-hidden />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-[10px] text-slate-500">Status Risiko:</span>
                      <span className={cn('text-[10px] font-bold', pillar.riskColor)}>{pillar.risk}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ Cara Kerja â”€â”€ */}
        <Reveal>
          <section id="cara-kerja" className="scroll-mt-20 bg-slate-50">
            <div className="mx-auto max-w-7xl space-y-10 px-4 py-16 md:px-8 md:py-24">
              <div className="max-w-3xl space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                  Interaksi Tanpa Beban Instalasi
                </p>
                <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                  Tak Perlu Buka Aplikasi Baru. Cukup Balas Pesan WhatsApp Seperti Mengobrol.
                </h2>
                <p className="text-base text-slate-600">
                  Kebanyakan orang malas mendownload aplikasi baru. GarasiKita hidup di tempat kamu
                  beraktivitas setiap hari: WhatsApp.
                </p>
              </div>
              <ol className="grid list-none grid-cols-1 gap-5 md:grid-cols-3">
                {STEPS.map((step) => (
                  <li
                    key={step.num}
                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-900">
                        {step.num}
                      </span>
                      <MessageCircle className="size-5" style={{ color: EMERALD }} aria-hidden />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                    <p className="text-sm text-slate-600">{step.description}</p>
                    <div className="rounded-lg bg-slate-100 p-3 font-mono text-xs text-slate-700">
                      {step.preview}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ Garasi Keluarga â”€â”€ */}
        <Reveal>
          <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Users className="size-5" style={{ color: EMERALD }} aria-hidden />
                    <h3 className="text-base font-bold text-slate-900">Hak Akses Anggota Garasi</h3>
                  </div>
                  <Badge variant="secondary" className="text-xs">Maks. 5 Anggota</Badge>
                </div>
                {[
                  { initials: 'R', name: 'Ridwan (Ayah)', sub: '+62 812-8899-**** Â· ridwan@keluarga.id', role: 'Admin Garasi', bg: 'text-white' },
                  { initials: 'S', name: 'Sarah (Ibu)', sub: '+62 813-2211-**** Â· Pengguna NMAX & HR-V', role: 'Penerima Notifikasi WA', bg: 'text-white' },
                  { initials: 'D', name: 'Dimas (Anak)', sub: '+62 856-7788-**** Â· Pengguna Motor Beat', role: 'Penerima Notifikasi WA', bg: 'text-slate-600' },
                ].map((member) => (
                  <div key={member.name} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="flex size-9 items-center justify-center rounded-full text-xs font-bold"
                        style={{
                          background: member.initials === 'R' ? EMERALD : member.initials === 'S' ? '#059669' : '#e2e8f0',
                          color: member.initials === 'D' ? '#475569' : '#fff',
                        }}
                      >
                        {member.initials}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{member.name}</p>
                        <p className="text-xs text-slate-500">{member.sub}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0 text-xs">{member.role}</Badge>
                  </div>
                ))}
                <div className="flex items-center gap-2 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">
                  <Users className="size-4 shrink-0" style={{ color: EMERALD }} aria-hidden />
                  <span>Semua orang dalam keluarga tahu kapan motor/mobil harus ganti oli dan diperpanjang pajaknya.</span>
                </div>
              </div>

              <div className="space-y-5">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                  Kolaborasi Rumah Tangga
                </p>
                <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                  Satu Garasi, Dipantau Bersama Pasangan &amp; Anak
                </h2>
                <p className="text-base leading-relaxed text-slate-600">
                  Sering terjadi: Suami mengira istri sudah bayar pajak motor, istri mengira suami
                  yang mengurus, akhirnya STNK mati berbulan-bulan dan kena tilang saat antar anak
                  sekolah.
                </p>
                <ul className="space-y-4">
                  {FAMILY_BENEFITS.map((b) => {
                    const Icon = b.icon;
                    return (
                      <li key={b.title} className="flex items-start gap-3">
                        <Icon className="mt-0.5 size-5 shrink-0" style={{ color: EMERALD }} aria-hidden />
                        <div>
                          <strong className="text-sm font-bold text-slate-900">{b.title}:</strong>{' '}
                          <span className="text-sm text-slate-600">{b.description}</span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ Kalkulator Risiko â”€â”€ */}
        <Reveal>
          <section className="bg-slate-50">
            <div className="mx-auto max-w-7xl space-y-10 px-4 py-16 md:px-8 md:py-24">
              <div className="mx-auto max-w-3xl space-y-2 text-center">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                  Simulasi Biaya Kelalaian
                </p>
                <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                  Berapa Biaya yang Terbuang Jika Telat Bayar Pajak 1 Hari Saja?
                </h2>
                <p className="text-base text-slate-600">
                  Bandingkan biaya GarasiKita vs denda resmi Samsat, biaya tilang manual, hingga
                  risiko fatal kendaraan bodong permanen.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="space-y-4 rounded-2xl border-l-4 border-red-600 bg-white p-5 shadow-md">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-lg font-bold text-red-600">
                      <X className="size-5" aria-hidden />
                      <span>Tanpa Sistem Pengingat</span>
                    </div>
                    <Badge className="text-xs" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' }}>
                      Rugi Finansial
                    </Badge>
                  </div>
                  <ul className="space-y-3 text-sm">
                    {WITHOUT_GK.map((item) => (
                      <li key={item} className="flex items-start gap-2 border-b border-slate-100 py-2 last:border-0">
                        <X className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />
                        <span className="text-slate-600">{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
                    <span>Estimasi Kerugian per Keluarga:</span>
                    <span className="text-base font-bold">Rp 1,5jt - Rp 3jt+</span>
                  </div>
                </div>

                <div className="space-y-4 rounded-2xl border-l-4 bg-white p-5 shadow-md" style={{ borderLeftColor: EMERALD }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-lg font-bold" style={{ color: EMERALD }}>
                      <ShieldCheck className="size-5" aria-hidden />
                      <span>Dengan GarasiKita Keluarga</span>
                    </div>
                    <Badge className="text-xs" style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0' }}>
                      Hemat 100%
                    </Badge>
                  </div>
                  <ul className="space-y-3 text-sm">
                    {WITH_GK.map((item) => (
                      <li key={item} className="flex items-start gap-2 border-b border-slate-100 py-2 last:border-0">
                        <Check className="mt-0.5 size-4 shrink-0" style={{ color: EMERALD }} aria-hidden />
                        <span className="text-slate-600">{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div
                    className="flex items-center justify-between rounded-xl p-3 text-sm font-semibold"
                    style={{ background: '#ecfdf5', color: '#065f46' }}
                  >
                    <span>Ketenangan Pikiran &amp; Nilai Mobil:</span>
                    <span className="text-base font-bold">Hemat Jutaan Rupiah!</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ Cara Mulai â”€â”€ */}
        <Reveal>
          <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
            <div className="mx-auto max-w-3xl space-y-2 text-center">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                Registrasi Kilat
              </p>
              <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                Mulai dalam 2 Menit. Cukup Lewat HP Anda.
              </h2>
              <p className="text-base text-slate-600">Tanpa proses verifikasi dokumen yang berbelit-belit.</p>
            </div>
            <ol className="mt-10 grid list-none grid-cols-1 gap-5 md:grid-cols-3">
              {[
                { n: '1', title: 'Input Nomor Plat & Tanggal STNK', desc: 'Ketik nomor plat mobil/motor Anda (misal: B 1234 XYZ) dan masukkan tanggal jatuh tempo yang tertera di lembar pajak STNK.' },
                { n: '2', title: 'Masukkan Nomor WhatsApp Keluarga', desc: 'Tautkan nomor WhatsApp Anda dan pasangan. Tambahkan alamat email cadangan untuk garansi pesan darurat tak pernah terlewat.' },
                { n: '3', title: 'Santai, Kami Ingatkan Tepat Waktu', desc: 'Tidur nyenyak dan berkendara bebas was-was. Notifikasi resmi akan menyapa Anda di waktu yang paling tepat sebelum jatuh tempo.' },
              ].map((step) => (
                <li
                  key={step.n}
                  className="flex flex-col items-center space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-md"
                >
                  <div
                    className="flex size-14 items-center justify-center rounded-full text-2xl font-bold text-white"
                    style={{ background: EMERALD }}
                  >
                    {step.n}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                  <p className="text-sm text-slate-600">{step.desc}</p>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>

        {/* â”€â”€ Testimoni â”€â”€ */}
        <Reveal>
          <section className="bg-slate-50">
            <div className="mx-auto max-w-7xl space-y-10 px-4 py-16 md:px-8 md:py-24">
              <div className="mx-auto max-w-3xl space-y-2 text-center">
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                  Cerita Pengguna Nyata
                </p>
                <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                  Disukai Keluarga Urban &amp; Pemilik Komunitas Otomotif
                </h2>
                <p className="text-base text-slate-600">
                  Simak bagaimana ribuan pemilik mobil dan motor terbebas dari kepanikan denda
                  tahunan.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {TESTIMONIALS.map((t) => (
                  <figure
                    key={t.name}
                    className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-md"
                  >
                    <div className="space-y-3">
                      <div className="flex gap-0.5" aria-label="5 bintang">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="size-4 fill-amber-400 text-amber-400" aria-hidden />
                        ))}
                      </div>
                      <blockquote className="text-sm italic leading-relaxed text-slate-700">
                        {t.quote}
                      </blockquote>
                    </div>
                    <figcaption className="flex items-center gap-3 border-t border-slate-100 pt-3">
                      <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                        {t.initials}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{t.name}</p>
                        <p className="text-xs text-slate-500">{t.role}</p>
                      </div>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ Harga â”€â”€ */}
        <Reveal>
          <section id="harga" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 md:px-8 md:py-24">
            <div className="mx-auto max-w-3xl space-y-2 text-center">
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: EMERALD }}>
                Pilihan Paket Sederhana
              </p>
              <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">
                Mulai Gratis. Upgrade Jika Armada Keluarga Bertambah.
              </h2>
              <p className="text-base text-slate-600">
                Pilih sesuai kebutuhan garasi rumah Anda. Tanpa komitmen jangka panjang.
              </p>
            </div>

            <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 items-stretch gap-5 md:grid-cols-2">
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
                <div className="space-y-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-500">Paket Dasar</p>
                    <h3 className="mt-1 text-xl font-bold text-slate-900">Gratis Selamanya</h3>
                    <p className="text-xs text-slate-500">Cukup untuk pemilik 1â€“2 kendaraan pribadi.</p>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">Rp 0</span>
                    <span className="text-xs text-slate-500">/ bulan</span>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {['Hingga 2 Kendaraan (Mobil / Motor)', 'Pengingat Pajak PKB via WhatsApp', 'Alert Ganti Plat 5 Tahunan'].map((f) => (
                      <li key={f} className="flex items-center gap-2 text-slate-700">
                        <Check className="size-4 shrink-0" style={{ color: EMERALD }} aria-hidden />
                        {f}
                      </li>
                    ))}
                    {['1 Nomor WhatsApp Utama saja', 'Tanpa Email Backup Darurat'].map((f) => (
                      <li key={f} className="flex items-center gap-2 text-slate-400">
                        <X className="size-4 shrink-0" aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pt-5">
                  <Link
                    href={quotaOpen ? '/register' : '/login'}
                    className={cn(buttonVariants({ variant: 'outline' }), 'h-11 w-full')}
                  >
                    Pilih Paket Gratis
                  </Link>
                </div>
              </div>

              <div
                className="relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-white p-5 shadow-lg"
                style={{ borderColor: EMERALD }}
              >
                <div
                  className="absolute right-0 top-0 rounded-bl-xl px-3 py-1 text-[10px] font-bold text-white"
                  style={{ background: EMERALD }}
                >
                  PALING POPULER
                </div>
                <div className="space-y-4 pt-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase" style={{ color: EMERALD }}>
                      Garasi Keluarga Pro
                    </p>
                    <h3 className="mt-1 text-xl font-bold text-slate-900">Keluarga Terlindungi</h3>
                    <p className="text-xs text-slate-500">Solusi komplit untuk seluruh anggota rumah.</p>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-slate-900">Rp 19.000</span>
                    <span className="text-xs text-slate-500">/ bulan</span>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {[
                      'Hingga 5 Kendaraan Aktif',
                      'Multi-WhatsApp: Suami, Istri, & Anak',
                      'Garansi Pengiriman WhatsApp + Email Backup',
                      'Tracking Riwayat Servis Berkala',
                      'Penyimpanan Berkas Digital',
                    ].map((f) => (
                      <li key={f} className="flex items-center gap-2 text-slate-700">
                        <Check className="size-4 shrink-0" style={{ color: EMERALD }} aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="pt-5">
                  <Link
                    href={quotaOpen ? '/register' : '/login'}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold text-white shadow-md transition-transform active:scale-95"
                    style={{ background: EMERALD }}
                  >
                    <MessageCircle className="size-4" aria-hidden />
                    Coba Pro Gratis 14 Hari
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ Privasi â”€â”€ */}
        <Reveal>
          <section className="bg-slate-50">
            <div className="mx-auto max-w-7xl space-y-8 px-4 py-16 md:px-8 md:py-24">
              <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">Privasi dan kendali</h2>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md">
                <ul className="grid list-none gap-4 md:grid-cols-3">
                  {[
                    'Data terenkripsi AES-256.',
                    'Kamu bisa berhenti menerima pesan kapan saja dengan membalas STOP.',
                    'Kamu bisa menghapus akun dan datamu.',
                  ].map((point) => (
                    <li key={point} className="flex gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-slate-100">
                        <Check className="size-4 text-slate-900" aria-hidden />
                      </span>
                      <span className="text-sm text-slate-700">{point}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-slate-500">Saat OCR aktif nanti, foto STNK tidak disimpan.</p>
              </div>
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ FAQ â”€â”€ */}
        <Reveal>
          <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
            <h2 className="text-2xl font-bold text-slate-900 md:text-3xl">FAQ</h2>
            <div className="mt-8 space-y-3">
              {FAQ.map((item) => (
                <details
                  key={item.question}
                  className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-md md:p-5"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md text-sm font-bold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown
                      className="size-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <p className="mt-2 text-sm text-slate-600">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </Reveal>

        {/* â”€â”€ CTA Penutup â”€â”€ */}
        <Reveal>
          <section className="mx-auto max-w-7xl px-4 pb-16 md:px-8 md:pb-24">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-md md:p-12">
              <h2 className="mx-auto max-w-2xl text-balance text-2xl font-bold text-slate-900 md:text-3xl">
                Lindungi Kendaraan Keluarga Anda Hari Ini.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base text-slate-600">
                Hanya butuh 60 detik untuk mendaftarkan plat nomor pertama Anda. Tanpa kartu kredit,
                langsung terhubung ke WhatsApp.
              </p>
              <CtaButtons
                isLoggedIn={isLoggedIn}
                quotaOpen={quotaOpen}
                className="mt-6 items-center justify-center"
              />
              <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="size-3.5" style={{ color: EMERALD }} aria-hidden />
                  Data kendaraan dienkripsi end-to-end
                </span>
                <span>Bantuan Teknis WhatsApp CS Tersedia</span>
              </div>
            </div>
          </section>
        </Reveal>
      </main>

      {/* â”€â”€ Footer â”€â”€ */}
      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
          <div className="grid grid-cols-1 gap-8 pb-8 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3 lg:col-span-2">
              <p className="text-lg font-extrabold text-slate-900">GarasiKita</p>
              <p className="max-w-sm text-sm leading-relaxed text-slate-600">
                Platform tata kelola kepemilikan dan kepatuhan pajak kendaraan keluarga berbasis
                otomasi pesan instan Indonesia.
              </p>
            </div>
            <div>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-900">
                Produk &amp; Fitur
              </h3>
              <ul className="space-y-2 text-sm">
                {['Pengingat Pajak Tahunan (PKB)', 'Ganti Pelat 5 Tahunan', 'Multi-Kontak WhatsApp'].map((link) => (
                  <li key={link}>
                    <Link href="#fitur-utama" className="text-slate-600 transition-colors hover:text-slate-900">
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-900">
                Legalitas &amp; Kontak
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link href="/privacy" className="text-slate-600 underline-offset-4 transition-colors hover:text-slate-900 hover:underline">
                    Kebijakan Privasi
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="text-slate-600 transition-colors hover:text-slate-900">
                    Masuk ke Akun
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
            Â© 2025 PT Garasi Digital Nusantara. Seluruh Hak Cipta Dilindungi.
          </div>
        </div>
      </footer>
    </div>
  );
}
