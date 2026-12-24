import {
  AppWindow,
  ArrowRight,
  CalendarClock,
  ChevronDown,
  Lock,
  Mail,
  MessageCircle,
  ScanLine,
  Users,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { ChatMockup } from '@/components/landing/chat-mockup';
import { CtaButtons } from '@/components/landing/cta-buttons';
import { Reveal } from '@/components/landing/reveal';
import { buttonVariants } from '@/components/ui/button';
import { getSignupStatusCached } from '@/lib/signup-status.server';
import { createClient } from '@/lib/supabase/server';
import { cn } from '@/lib/utils';

const TITLE = 'GarasiKita - Pengingat pajak dan servis kendaraan';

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

const STEPS = [
  {
    num: '1',
    title: 'Buat garasi dan tambahkan kendaraan',
    description: 'Isi plat dan tanggal jatuh tempo. Cukup sekali.',
  },
  {
    num: '2',
    title: 'Undang keluarga lewat satu link',
    description: 'Link sekali pakai, berlaku 48 jam. Semua melihat kendaraan yang sama.',
  },
  {
    num: '3',
    title: 'Terima pengingat di WhatsApp',
    description: 'Balas untuk menutupnya. Jatuh tempo berikutnya dihitung otomatis.',
  },
] as const;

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
    answer: 'Hanya anggota garasi yang sama. Nomor WA, plat, dan nama tersimpan terenkripsi.',
  },
  {
    question: 'Bisakah berhenti menerima pesan?',
    answer: 'Bisa. Balas STOP kapan saja, pengingat WhatsApp langsung berhenti. Pengingat email bisa dimatikan di Pengaturan.',
  },
  {
    question: 'Apakah nomor WhatsApp saya aman?',
    answer: 'Disimpan terenkripsi (AES-256) dan tidak dibagikan ke pihak lain. Kamu bisa mengunduh atau menghapus datamu kapan saja dari Pengaturan.',
  },
] as const;

const CARD = 'bg-card rounded-[1.25rem] border p-6 shadow-elev-1 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_14px_24px_-6px_rgba(15,23,42,0.14)]';

function SectionTag({ children, onDark = false }: { children: string; onDark?: boolean }) {
  return (
    <span
      className={cn(
        'label-tag mb-3 inline-block rounded-md px-2.5 py-0.5',
        onDark ? 'bg-brand text-brand-foreground' : 'bg-primary text-brand',
      )}
    >
      {children}
    </span>
  );
}

function IconBubble({ icon: Icon, accent = false }: { icon: typeof Users; accent?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-12 items-center justify-center rounded-[0.875rem]',
        accent ? 'bg-brand text-brand-foreground' : 'bg-primary text-brand',
      )}
    >
      <Icon className="size-5" />
    </span>
  );
}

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

      <header className="bg-hero-bg/95 sticky top-0 z-50 min-h-14 w-full backdrop-blur">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-4 px-4 md:px-8">
          <Link
            href="/"
            className="focus-visible:ring-brand flex min-h-11 items-center gap-2 rounded-md text-lg font-extrabold tracking-tight text-white focus-visible:ring-2 focus-visible:outline-none"
          >
            <span aria-hidden className="bg-brand size-2.5 rounded-[3px]" />
            GarasiKita
          </Link>
          {isLoggedIn ? (
            <Link
              href="/garages"
              className={cn(buttonVariants({ variant: 'accent', size: 'sm' }), 'h-11 px-4')}
            >
              Buka garasi
            </Link>
          ) : (
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: 'accent', size: 'sm' }), 'h-11 px-4')}
            >
              Masuk
            </Link>
          )}
        </div>
      </header>

      <main id="konten">
        {/* Hero */}
        <section className="dotted-dark relative overflow-hidden pt-12 pb-16 text-white md:pb-24 lg:pt-20 lg:pb-28">
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 md:px-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="text-on-dark mb-5 inline-flex items-center gap-2 rounded-full border border-slate-600 py-1 pr-3.5 pl-2 text-[0.8125rem] font-semibold">
                <span className="bg-brand text-brand-foreground rounded-full px-2 text-xs font-extrabold tracking-wider">
                  BARU
                </span>
                Pengingat lewat WhatsApp
              </span>
              <h1 className="display">
                Pajak dan servis kendaraan keluarga,{' '}
                <span className="text-brand">tak lagi terlewat.</span>
              </h1>
              <p className="text-on-dark mt-5 mb-7 max-w-lg text-[1.0625rem] leading-relaxed">
                Pengingat otomatis lewat WhatsApp untuk semua motor dan mobil di rumah. Balas satu
                kata, selesai.
              </p>

              {!isLoggedIn && !quotaOpen && signupStatus ? (
                <div className="bg-navy-2 max-w-sm rounded-xl border border-slate-600 p-4">
                  <p className="text-sm font-semibold">
                    {signupStatus.open
                      ? 'Kuota penuh untuk saat ini.'
                      : 'Pendaftaran ditutup sementara.'}
                  </p>
                  <Link
                    href="/login"
                    className={cn(buttonVariants({ variant: 'accent' }), 'mt-3 h-12 w-full')}
                  >
                    Masuk
                  </Link>
                </div>
              ) : (
                <CtaButtons isLoggedIn={isLoggedIn} quotaOpen={quotaOpen} tone="dark" />
              )}

              {!isLoggedIn && showCounter && signupStatus ? (
                <div className="text-on-dark mt-7 max-w-xs space-y-2 text-[0.8125rem] font-semibold">
                  <p>
                    {signupStatus.used} dari {signupStatus.max} tempat terisi
                  </p>
                  <div
                    role="progressbar"
                    aria-label="Kuota pendaftaran"
                    aria-valuemin={0}
                    aria-valuemax={signupStatus.max}
                    aria-valuenow={signupStatus.used}
                    className="bg-navy-2 h-2 w-full overflow-hidden rounded-full"
                  >
                    <div
                      className="bg-brand h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (signupStatus.used / signupStatus.max) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ) : null}

              <p className="text-on-dark mt-6 max-w-lg text-sm">
                Tanggal diisi sendiri dan sistem tidak mengecek status ke Samsat. Pengiriman
                bergantung pada ketersediaan WhatsApp; bila bermasalah, email menjadi cadangan.
              </p>
            </div>

            <ChatMockup />
          </div>
        </section>

        {/* Strip angka */}
        <div className="bg-cream border-cream-line border-y">
          <ul className="mx-auto grid max-w-7xl list-none grid-cols-3 gap-2 px-4 py-5 text-center md:px-8">
            {[
              { n: '3', t: 'pengingat sebelum jatuh tempo' },
              { n: '3', t: 'jenis: pajak, STNK, dan servis' },
              { n: '1', t: 'garasi untuk seluruh keluarga' },
            ].map((item) => (
              <li key={item.t}>
                <span className="text-primary block text-3xl leading-9 font-extrabold tracking-tight md:text-[2.5rem] md:leading-[2.75rem]">
                  {item.n}
                </span>
                <span className="text-ink-warm block text-xs leading-4 font-bold md:text-sm">
                  {item.t}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Cara kerja */}
        <Reveal>
          <section id="cara-kerja" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 md:px-8 md:py-24">
            <SectionTag>Cara kerja</SectionTag>
            <h2 className="headline-xl max-w-2xl">Kamu cukup mengingat satu hal: membalas.</h2>
            <p className="text-muted-foreground mt-2 mb-10 max-w-xl">
              Setelah kendaraan tercatat, GarasiKita mengingatkan bertahap pada H-30, H-7, dan H-1
              pukul 08:00 WIB untuk pajak dan STNK, serta H-14 dan H-1 untuk servis, sampai kamu menandainya selesai.
            </p>
            <ol className="grid list-none gap-4 md:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.num} className={CARD}>
                  <span className="bg-primary text-brand flex size-14 items-center justify-center rounded-[1.125rem] text-2xl font-extrabold">
                    {step.num}
                  </span>
                  <h3 className="mt-4 text-lg leading-6 font-extrabold">{step.title}</h3>
                  <p className="text-muted-foreground mt-1 text-[0.9375rem]">{step.description}</p>
                </li>
              ))}
            </ol>
          </section>
        </Reveal>

        {/* Kelebihan (bento) */}
        <Reveal>
          <section id="kelebihan" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-16 md:px-8 md:pb-24">
            <SectionTag>Kelebihan</SectionTag>
            <h2 className="headline-xl max-w-2xl">Sederhana, tapi tidak ada yang tertinggal.</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className={cn(CARD, 'bg-primary border-primary text-white lg:col-span-2')}>
                <IconBubble icon={CalendarClock} accent />
                <h3 className="mt-3 text-xl font-extrabold">Pengingat tiga tahap</h3>
                <p className="text-on-dark mt-1.5 text-[0.9375rem]">
                  Pajak dan STNK pada H-30, H-7, H-1; servis pada H-14 dan H-1, pukul 08:00 WIB. Semua kendaraanmu digabung dalam satu pesan,
                  bukan banyak notifikasi.
                </p>
                <ul aria-hidden className="mt-4 flex gap-2">
                  {['H-30', 'H-7', 'H-1'].map((h) => (
                    <li
                      key={h}
                      className="bg-brand text-brand-foreground rounded-full px-3 py-1 text-xs font-extrabold"
                    >
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={cn(CARD, 'bg-cream border-cream-line lg:col-span-2')}>
                <IconBubble icon={MessageCircle} />
                <h3 className="mt-3 text-xl font-extrabold">Balas langsung di WhatsApp</h3>
                <p className="text-ink-warm mt-1.5 text-[0.9375rem]">
                  Ketik SUDAH, TUNDA, BATAL, atau STATUS. Jatuh tempo berikutnya dihitung otomatis.
                </p>
              </div>
              <div className={CARD}>
                <IconBubble icon={Users} />
                <h3 className="mt-3 text-lg font-extrabold">Garasi bersama keluarga</h3>
                <p className="text-muted-foreground mt-1 text-sm">
                  Owner dan Member, undang lewat link sekali pakai yang berlaku 48 jam.
                </p>
              </div>
              <div className={CARD}>
                <IconBubble icon={CalendarClock} />
                <h3 className="mt-3 text-lg font-extrabold">Pajak, STNK, dan servis rutin</h3>
                <p className="text-muted-foreground mt-1 text-sm">
                  Pajak tahunan, STNK 5 tahunan, dan servis seperti ganti oli, dilacak terpisah untuk motor maupun mobil.
                </p>
              </div>
              <div className={CARD}>
                <IconBubble icon={Mail} />
                <h3 className="mt-3 text-lg font-extrabold">Email cadangan</h3>
                <p className="text-muted-foreground mt-1 text-sm">
                  Bila WhatsApp bermasalah, pengingat tetap sampai lewat email.
                </p>
              </div>
              <div className={CARD}>
                <IconBubble icon={Lock} />
                <h3 className="mt-3 text-lg font-extrabold">Privasi dijaga</h3>
                <p className="text-muted-foreground mt-1 text-sm">
                  Nomor WhatsApp, plat, dan nama pemilik tersimpan terenkripsi; hanya anggota garasi
                  yang melihat datanya.
                </p>
              </div>
              <div className={cn(CARD, 'lg:col-span-2')}>
                <IconBubble icon={AppWindow} />
                <h3 className="mt-3 text-lg font-extrabold">Tanpa aplikasi tambahan</h3>
                <p className="text-muted-foreground mt-1 text-sm">
                  Berjalan di browser dan WhatsApp yang sudah kamu pakai.
                </p>
              </div>
              <div className={cn(CARD, 'border-dashed lg:col-span-2')}>
                <div className="flex items-center justify-between gap-3">
                  <IconBubble icon={ScanLine} />
                  <span className="bg-muted text-status-aman-foreground label-md rounded-full px-3 py-1">
                    Segera hadir
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-extrabold">Isi data dari foto STNK</h3>
                <p className="text-muted-foreground mt-1 text-sm">
                  Foto STNK dibaca otomatis, dan kamu selalu mengonfirmasi hasilnya dulu.
                </p>
              </div>
            </div>
          </section>
        </Reveal>

        {/* Privasi */}
        <Reveal>
          <section className="dotted-dark py-16 text-white md:py-24">
            <div className="mx-auto max-w-7xl px-4 md:px-8">
              <SectionTag onDark>Privasi</SectionTag>
              <h2 className="headline-xl">Datamu tetap milikmu.</h2>
              <p className="text-on-dark mt-2 mb-8 max-w-xl">
                Urusan kendaraan itu pribadi. Kami memperlakukannya begitu.
              </p>
              <ul className="grid list-none gap-3 md:grid-cols-3">
                {[
                  { t: 'Terenkripsi', d: 'Nomor WhatsApp, plat, dan nama pemilik tersimpan terenkripsi.' },
                  {
                    t: 'Kamu yang pegang kendali',
                    d: 'Balas STOP untuk berhenti menerima pesan. Unduh salinan datamu atau hapus akun kapan saja, sesuai UU PDP.',
                  },
                  { t: 'Hanya pengingat', d: 'Tanpa promosi dan tanpa pesan di luar pengingat.' },
                ].map((p) => (
                  <li key={p.t} className="rounded-2xl border border-[#243145] bg-navy-2/70 p-5">
                    <b className="text-brand mb-1 block text-[1.0625rem]">{p.t}</b>
                    <span className="text-on-dark text-[0.9375rem] leading-snug">{p.d}</span>
                  </li>
                ))}
              </ul>
              <p className="text-on-dark mt-4 text-sm">Saat OCR aktif nanti, foto STNK tidak disimpan.</p>
            </div>
          </section>
        </Reveal>

        {/* FAQ */}
        <Reveal>
          <section className="mx-auto max-w-3xl px-4 py-16 md:py-24">
            <SectionTag>FAQ</SectionTag>
            <h2 className="headline-xl mb-6">Pertanyaan umum</h2>
            <div className="space-y-2.5">
              {FAQ.map((item) => (
                <details
                  key={item.question}
                  className="group bg-card open:border-primary rounded-[0.875rem] border px-5"
                >
                  <summary className="focus-visible:ring-ring flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-bold focus-visible:ring-2 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown
                      className="size-5 shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <p className="text-muted-foreground pb-4 text-[0.9375rem]">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </Reveal>

        {/* CTA penutup */}
        <section className="bg-cream border-cream-line border-t px-4 py-16 text-center md:py-20">
          <h2 className="headline-xl mx-auto max-w-2xl text-balance">Mulai dari satu kendaraan.</h2>
          <p className="text-ink-warm mt-2 mb-7 font-medium">Tambahkan sisanya nanti.</p>
          <div className="flex justify-center">
            {!isLoggedIn && !quotaOpen ? (
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: 'default' }), 'h-12 px-6 font-extrabold')}
              >
                Masuk
              </Link>
            ) : (
              <Link
                href={isLoggedIn ? '/garages' : '/register'}
                className={cn(buttonVariants({ variant: 'default' }), 'h-12 gap-2 px-6 font-extrabold')}
              >
                {isLoggedIn ? 'Buka garasi' : 'Daftar gratis'}
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        </section>
      </main>

      <footer className="bg-hero-bg text-on-dark py-6 text-[0.8125rem]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 md:px-8">
          <span className="font-bold text-white">GarasiKita</span>
          <span>Bukan layanan resmi pemerintah atau WhatsApp.</span>
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline-offset-4 hover:text-white hover:underline">
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
