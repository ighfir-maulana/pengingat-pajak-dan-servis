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
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';

const TITLE = 'Garasi Keluarga — Pengingat pajak dan servis kendaraan';
const DESCRIPTION =
  'Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu kata, selesai.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'Garasi Keluarga',
    title: TITLE,
    description: DESCRIPTION,
  },
};

// Data contoh hanya untuk development sampai signup_status() tersedia (T4.6).
const DEV_SIGNUP_STATUS = { used: 12, max: 30, open: true } as const;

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
  title?: string;
  description: string;
  wide?: boolean;
  soon?: boolean;
}

const FEATURES: Feature[] = [
  {
    icon: BellRing,
    title: 'Pengingat tiga tahap',
    description:
      'H-30, H-7, dan H-1 pukul 08:00 WIB. Semua kendaraanmu digabung dalam satu pesan, bukan banyak notifikasi.',
    wide: true,
  },
  {
    icon: MessageCircle,
    title: 'Balas langsung di WhatsApp',
    description:
      'Ketik SUDAH, TUNDA, BATAL, atau STATUS. Jatuh tempo berikutnya dihitung otomatis.',
    wide: true,
  },
  {
    icon: Users,
    title: 'Garasi bersama keluarga',
    description: 'Owner dan Member, undang lewat link sekali pakai yang berlaku 48 jam.',
  },
  {
    icon: CalendarDays,
    title: 'Pajak tahunan dan 5 tahunan',
    description: 'Dua siklus dilacak terpisah untuk motor maupun mobil.',
  },
  {
    icon: Mail,
    title: 'Email cadangan',
    description: 'Bila WhatsApp bermasalah, pengingat tetap sampai lewat email.',
  },
  {
    icon: ShieldCheck,
    title: 'Privasi dijaga',
    description:
      'Nomor WhatsApp, plat, dan nama pemilik tersimpan terenkripsi; hanya anggota garasi yang melihat datanya.',
  },
  {
    icon: Smartphone,
    title: 'Tanpa aplikasi tambahan',
    description: 'Berjalan di browser dan WhatsApp yang sudah kamu pakai.',
  },
  {
    icon: Sparkles,
    description:
      'Isi data dari foto STNK (selalu kamu konfirmasi dulu) dan pengingat servis berkala.',
    soon: true,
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

  const signupStatus = process.env.NODE_ENV === 'development' ? DEV_SIGNUP_STATUS : null;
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

      <header className="bg-background sticky top-0 z-40 h-14 border-b">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="truncate text-sm font-semibold">
            Garasi Keluarga
          </Link>
          <Button asChild size="sm" variant={isLoggedIn ? 'default' : 'outline'}>
            <Link href={isLoggedIn ? '/garages' : '/login'}>
              {isLoggedIn ? 'Buka garasi' : 'Masuk'}
            </Link>
          </Button>
        </div>
      </header>

      <main id="konten">
        <section className="from-accent-soft to-background bg-linear-to-b">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:items-center">
            <div className="space-y-6">
              <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Pajak dan servis kendaraan keluarga, tak lagi terlewat.
              </h1>
              <p className="text-muted-foreground max-w-xl text-lg">
                Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu
                kata, selesai.
              </p>

              <CtaButtons isLoggedIn={isLoggedIn} quotaOpen={quotaOpen} />

              {!isLoggedIn && !quotaOpen && signupStatus ? (
                <p className="text-muted-foreground text-sm">
                  {signupStatus.open
                    ? 'Kuota penuh untuk saat ini.'
                    : 'Pendaftaran ditutup sementara.'}
                </p>
              ) : null}

              {!isLoggedIn && showCounter && signupStatus ? (
                <div className="max-w-sm space-y-1.5">
                  <p className="text-muted-foreground text-sm">
                    {signupStatus.used} dari {signupStatus.max} tempat terisi
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Kuota pendaftaran"
                    aria-valuemin={0}
                    aria-valuemax={signupStatus.max}
                    aria-valuenow={signupStatus.used}
                    className="bg-muted h-1.5 w-full overflow-hidden rounded-full"
                  >
                    <div
                      className="bg-primary h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (signupStatus.used / signupStatus.max) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ) : null}

              <p className="text-muted-foreground max-w-xl text-sm">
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
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Masalah</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {PROBLEMS.map((problem) => (
                <div
                  key={problem}
                  className="bg-card rounded-2xl border p-5 text-base leading-relaxed"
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
            className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 md:py-24"
          >
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Cara kerja</h2>
            <ol className="mt-8 grid list-none gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="bg-accent-soft flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                    {index + 1}
                  </span>
                  <p className="text-sm leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Kelebihan</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title ?? 'soon'}
                    className={cn(
                      'bg-card rounded-2xl border p-5 transition-transform duration-150 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
                      feature.wide && 'md:col-span-2',
                    )}
                  >
                    <div className="bg-accent-soft flex size-10 items-center justify-center rounded-full">
                      <Icon className="size-5" aria-hidden />
                    </div>
                    {feature.soon ? (
                      <Badge variant="secondary" className="mt-4">
                        Segera hadir
                      </Badge>
                    ) : null}
                    {feature.title ? (
                      <h3 className="mt-4 text-base font-medium">{feature.title}</h3>
                    ) : null}
                    <p className="text-muted-foreground mt-1 text-sm">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Privasi dan kendali
            </h2>
            <ul className="mt-8 grid list-none gap-4 md:grid-cols-3">
              {PRIVACY_POINTS.map((point) => (
                <li key={point} className="flex gap-3">
                  <Check className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />
                  <span className="text-sm leading-relaxed">{point}</span>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground mt-6 text-sm">
              Saat OCR aktif nanti, foto STNK tidak disimpan.
            </p>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 md:py-24">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">FAQ</h2>
            <div className="mt-8 space-y-3">
              {FAQ.map((item) => (
                <details key={item.question} className="group bg-card rounded-2xl border p-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown
                      className="text-muted-foreground size-4 shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>
        </Reveal>

        <Reveal>
          <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
            <div className="bg-card rounded-2xl border p-8 text-center md:p-12">
              <h2 className="mx-auto max-w-2xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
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
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm sm:flex-row sm:px-6">
          <p className="text-muted-foreground">© 2026 Garasi Keluarga</p>
          <Link
            href="/privacy"
            className="text-muted-foreground underline-offset-4 hover:underline"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
