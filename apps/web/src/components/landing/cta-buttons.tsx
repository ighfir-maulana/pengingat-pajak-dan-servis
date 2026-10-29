import Link from 'next/link';

import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type CtaTone = 'light' | 'dark';

// CTA yang dipakai di hero (tone dark) dan penutup (tone light) — PRD 6.11.
// Memakai tautan bergaya tombol agar halaman depan tidak menghidrasi
// komponen klien tambahan (target performa PRD 6.11). Cincin fokus putih di
// atas navy diatur oleh pembungkus hero.
export function CtaButtons({
  isLoggedIn,
  quotaOpen,
  className,
  tone = 'light',
}: {
  isLoggedIn: boolean;
  quotaOpen: boolean;
  className?: string;
  tone?: CtaTone;
}) {
  const isDark = tone === 'dark';
  const primaryClass = cn(
    buttonVariants({ variant: isDark ? 'inverse' : 'default', size: 'lg' }),
    'h-11',
  );
  const secondaryClass = cn(
    buttonVariants({ variant: isDark ? 'ghost' : 'outline', size: 'lg' }),
    'h-11',
    isDark && 'text-hero-fg hover:text-hero-fg hover:bg-hero-track',
  );

  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center',
        className,
      )}
    >
      {isLoggedIn ? (
        <Link href="/garages" className={primaryClass}>
          Buka garasi
        </Link>
      ) : quotaOpen ? (
        <Link href="/register" className={primaryClass}>
          Daftar gratis
        </Link>
      ) : (
        <Link href="/login" className={primaryClass}>
          Masuk
        </Link>
      )}
      <Link href="#cara-kerja" className={secondaryClass}>
        Lihat cara kerjanya
      </Link>
    </div>
  );
}
