import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type CtaTone = 'light' | 'dark';

// CTA yang dipakai di hero (tone dark) dan penutup (tone light) — PRD 6.11.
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
  const primaryVariant = isDark ? 'inverse' : 'default';
  const secondaryVariant = isDark ? 'ghost' : 'outline';

  return (
    <div
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center',
        className,
      )}
    >
      {isLoggedIn ? (
        <Button asChild size="lg" variant={primaryVariant} className="h-11">
          <Link href="/garages">Buka garasi</Link>
        </Button>
      ) : quotaOpen ? (
        <Button asChild size="lg" variant={primaryVariant} className="h-11">
          <Link href="/register">Daftar gratis</Link>
        </Button>
      ) : (
        <Button asChild size="lg" variant={primaryVariant} className="h-11">
          <Link href="/login">Masuk</Link>
        </Button>
      )}
      <Button
        asChild
        size="lg"
        variant={secondaryVariant}
        className={
          isDark
            ? 'text-hero-fg hover:text-hero-fg hover:bg-hero-track h-11'
            : 'h-11'
        }
      >
        <Link href="#cara-kerja">Lihat cara kerjanya</Link>
      </Button>
    </div>
  );
}
