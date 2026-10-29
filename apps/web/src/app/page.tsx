import type { LucideIcon } from 'lucide-react';
import {
  BellRing,
  CalendarDays,
  Check,
  ChevronDown,
  Mail,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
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

const TITLE = 'GarasiKita — Pengingat pajak dan servis kendaraan';
const DESCRIPTION =
  'Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu kata, selesai.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // Ikon transparan agar peramban tidak meminta /favicon.ico (404). Tidak
  // membuat logo atau elemen merek baru (DESIGN.md bagian 11).
  icons: {
    icon: [
      {
        url: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E",
        type: "image/svg+xml",
      },
    ],
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'GarasiKita',
    title: TITLE,
    description: DESCRIPTION,
  },
};

const PROBLEMS = [
  'Tanggal tersebar di STNK dan ingatan masing-masing.',
  'Baru sadar setelah lewat, lalu berisiko kena denda.',
  'Semua mengira orang lain yang mengurus.',
];

const STEPS = [
  'Buat garasi dan tambahkan kendaraan.',
  'Undang keluarga lewat satu link.',
  'Terima pengingat di WhatsApp, balas untuk menutupnya.',
];

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  wide?: boolean;
  soon?: boolean;
  whatsapp?: boolean;
  /** Urutan visual bento di desktop; urutan DOM tetap mengikuti PRD 6.11. */
  order: string;
}

const FEATURES: Feature[] = [
  {
    icon: BellRing,
    title: 'Pengingat tiga tahap',
    description:
      'H-30, H-7, dan H-1 pukul 08:00 WIB. Semua kendaraanmu digabung dalam satu pesan, bukan banyak notifikasi.',
    wide: true,
    order: 'lg:order-1',
  },
  {
    icon: MessageCircle,
    title: 'Balas langsung di WhatsApp',
    description: 'Ketik SUDAH, TUNDA, BATAL, atau STATUS. Jatuh tempo berikutnya dihitung otomatis.',
    wide: true,
    whatsapp: true,
    order: 'lg:order-6',
  },
  {
    icon: Users,
    title: 'Garasi bersama keluarga',
    description: 'Owner dan Member, undang lewat link sekali pakai yang berlaku 48 jam.',
    order: 'lg:order-2',
  },
  {
    icon: CalendarDays,
    title: 'Pajak tahunan dan 5 tahunan',
    description: 'Dua siklus dilacak terpisah untuk motor maupun mobil.',
    order: 'lg:order-3',
  },
  {
    icon: Mail,
    title: 'Email cadangan',
    description: 'Bila WhatsApp bermasalah, pengingat tetap sampai lewat email.',
    order: 'lg:order-4',
  },
  {
    icon: ShieldCheck,
    title: 'Privasi dijaga',
    description:
      'Nomor WhatsApp, plat, dan nama pemilik tersimpan terenkripsi; hanya anggota garasi yang melihat datanya.',
    order: 'lg:order-5',
  },
  {
    icon: Smartphone,
    title: 'Tanpa aplikasi tambahan',
    description: 'Berjalan di browser dan WhatsApp yang sudah kamu pakai.',
    order: 'lg:order-7',
  },
  {
    icon: Sparkles,
    title: 'Foto STNK dan servis berkala',
    description:
      'Isi data dari foto STNK (selalu kamu konfirmasi dulu) dan pengingat servis berkala.',
    soon: true,
    order: 'lg:order-8',
  },
];

const PRIVACY_POINTS = [
  'Data terenkripsi.',
  'Kamu bisa berhenti menerima pesan kapan saja dengan membalas STOP.',
  'Kamu bisa menghapus akun dan datamu.',
];

const FAQ = [
  {
    question: 'Apakah berbayar?',
    answer: 'Gratis. Kuota saat ini 30 pengguna; bila penuh, pendaftaran ditutup sementara.',
  },
  {
    question: 'Apakah terhubung ke Samsat?',
    answer: 'Tidak. Tanggal kamu isi sendiri, dan sistem tidak mengecek status pajak.',
  },
  {
    question: 'Bagaimana kalau WhatsApp bermasalah?',
    answer: 'Pengingat dikirim lewat email sebagai cadangan.',
  },
  {
    question: 'Siapa yang bisa melihat data kendaraan?',
    answer: 'Hanya anggota garasi yang sama.',
  },
  {
    question: 'Bisakah berhenti menerima pesan?',
    answer: 'Bisa. Balas STOP kapan saja.',
  },
  {
    question: 'Apakah nomor WhatsApp saya aman?',
    answer: 'Disimpan terenkripsi dan tidak dibagikan ke pihak lain.',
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

      <header className="bg-card sticky top-0 z-40 h-14 border-b">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-4 md:px-8 lg:px-12">
          <Link
            href="/"
            className="text-primary truncate rounded-sm text-lg font-extrabold tracking-tight focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            GarasiKita
          </Link>
          <Link
            href={isLoggedIn ? '/garages' : '/login'}
            className={cn(
              buttonVariants({
                variant: isLoggedIn ? 'default' : 'outline',
                size: 'sm',
              }),
              'h-11 px-4',
            )}
          >
            {isLoggedIn ? 'Buka garasi' : 'Masuk'}
          </Link>
        </div>
      </header>

      <main id="konten">
        <section className="bg-hero-bg text-hero-fg [&_a:focus-visible]:ring-white [&_a:focus-visible]:ring-offset-hero-bg">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-8 md:py-24 lg:grid-cols-2 lg:items-center lg:px-12">
            <div className="space-y-6">
              <h1 className="headline-xl text-balance">
                Pajak dan servis kendaraan keluarga, tak lagi terlewat.
              </h1>
              <p className="text-hero-muted body-lg max-w-xl">
                Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu
                kata, selesai.
              </p>

              {!isLoggedIn && !quotaOpen && signupStatus ? (
                <div className="border-hero-muted/30 bg-hero-track max-w-sm rounded-xl border p-4">
                  <p className="text-hero-fg body-sm font-semibold">
                    {signupStatus.open
                      ? 'Kuota penuh untuk saat ini.'
                      : 'Pendaftaran ditutup sementara.'}
                  </p>
                  <Link
                    href="/login"
                    className={cn(
                      buttonVariants({ variant: 'inverse' }),
                      'mt-3 h-11',
                    )}
                  >
                    Masuk
                  </Link>
                </div>
              ) : (
                <CtaButtons isLoggedIn={isLoggedIn} quotaOpen={quotaOpen} tone="dark" />
              )}

              {!isLoggedIn && showCounter && signupStatus ? (
                <div className="max-w-sm space-y-1.5">
                  <p className="text-hero-muted body-sm">
                    {signupStatus.used} dari {signupStatus.max} tempat terisi
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Kuota pendaftaran"
                    aria-valuemin={0}
                    aria-valuemax={signupStatus.max}
                    aria-valuenow={signupStatus.used}
                    className="bg-hero-track h-1.5 w-full overflow-hidden rounded-full"
                  >
                    <div
                      className="bg-whatsapp-graphic h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (signupStatus.used / signupStatus.max) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ) : null}

              <p className="text-hero-muted body-sm max-w-xl">
                Tanggal diisi sendiri dan sistem tidak mengecek status ke Samsat. Bila WhatsApp
                bermasalah, email menjadi cadangan.
              </p>
            </div>

            <div className="flex justify-center lg:justify-end">
              <ChatMockup />
            </div>
          </div>
        </section>

        <Reveal>
          <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24 lg:px-12">
            <h2 className="headline-lg text-primary">Masalah</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {PROBLEMS.map((problem) => (
                <div
                  key={problem}
                  className="bg-card body-lg rounded-2xl border p-4 shadow-elev-1 md:p-6"
                >
                  {problem}
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section
            id="cara-kerja"
            className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 md:px-8 md:py-24 lg:px-12"
          >
            <h2 className="headline-lg text-primary">Cara kerja</h2>
            <ol className="mt-8 grid list-none gap-4 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li
                  key={step}
                  className="bg-card rounded-2xl border p-4 shadow-elev-1 md:p-6"
                >
                  <span
                    aria-hidden
                    className="bg-muted text-primary label-md flex size-8 items-center justify-center rounded-full"
                  >
                    {index + 1}
                  </span>
                  <p className="body-lg text-muted-foreground mt-3">{step}</p>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24 lg:px-12">
            <h2 className="headline-lg text-primary">Kelebihan</h2>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className={cn(
                      'bg-card flex flex-col rounded-2xl border p-4 shadow-elev-1 transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-elev-2 md:p-6 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
                      feature.wide && 'sm:col-span-2',
                      feature.order,
                    )}
                  >
                    <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-full">
                      <Icon
                        className={cn(
                          'size-5',
                          feature.whatsapp ? 'text-whatsapp-graphic' : 'text-primary',
                        )}
                        aria-hidden
                      />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <h3 className="headline-sm text-primary">{feature.title}</h3>
                      {feature.soon ? (
                        <Badge variant="secondary" className="label-md">
                          Segera hadir
                        </Badge>
                      ) : null}
                    </div>
                    <p className="body-md text-muted-foreground mt-1">{feature.description}</p>
                  </article>
                );
              })}
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24 lg:px-12">
            <h2 className="headline-lg text-primary">Privasi dan kendali</h2>
            <div className="bg-card mt-8 rounded-2xl border p-4 shadow-elev-1 md:p-6">
              <ul className="grid list-none gap-4 md:grid-cols-3">
                {PRIVACY_POINTS.map((point) => (
                  <li key={point} className="flex gap-3">
                    <span className="bg-muted flex size-6 shrink-0 items-center justify-center rounded-full">
                      <Check className="text-primary size-4" aria-hidden />
                    </span>
                    <span className="body-md">{point}</span>
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground body-sm mt-4">
                Saat OCR aktif nanti, foto STNK tidak disimpan.
              </p>
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24 lg:px-12">
            <h2 className="headline-lg text-primary">FAQ</h2>
            <div className="mt-8 space-y-3">
              {FAQ.map((item) => (
                <details
                  key={item.question}
                  className="group bg-card rounded-2xl border p-4 shadow-elev-1 md:p-5"
                >
                  <summary className="label-lg text-primary flex cursor-pointer list-none items-center justify-between gap-3 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown
                      className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </summary>
                  <p className="body-md text-muted-foreground mt-2">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-7xl px-4 pb-16 md:px-8 md:pb-24 lg:px-12">
            <div className="bg-card rounded-2xl border p-8 text-center shadow-elev-1 md:p-12">
              <h2 className="headline-lg text-primary mx-auto max-w-2xl text-balance">
                Pajak dan servis kendaraan keluarga, tak lagi terlewat.
              </h2>
              <CtaButtons
                isLoggedIn={isLoggedIn}
                quotaOpen={quotaOpen}
                className="mt-6 items-center justify-center"
              />
            </div>
          </section>
        </Reveal>
      </main>

      <footer className="border-t">
        <div className="body-sm mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 md:flex-row md:px-8 lg:px-12">
          <p className="text-muted-foreground">© 2026 GarasiKita</p>
          <Link
            href="/privacy"
            className="text-muted-foreground rounded-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
