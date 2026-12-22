"use client";

import { useEffect, useState } from "react";

import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { Button } from "@/components/ui/button";
import { resendVerificationAction } from "@/lib/actions/auth";

const COOLDOWN_SECONDS = 60;

// Tombol kirim ulang email verifikasi dengan jeda 60 detik (sama dengan
// batas Supabase), plus captcha bila diaktifkan.
export function ResendVerification({
  email,
  startWithCooldown = false,
}: {
  email: string;
  startWithCooldown?: boolean;
}) {
  const captchaRequired = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [cooldown, setCooldown] = useState(
    startWithCooldown ? COOLDOWN_SECONDS : 0,
  );
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) {
      return;
    }
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function resend() {
    setPending(true);
    setMessage(null);
    setError(null);
    const result = await resendVerificationAction({
      email,
      captchaToken: captchaToken ?? undefined,
    });
    setPending(false);
    // Token captcha sekali pakai.
    setCaptchaToken(null);
    setWidgetKey((key) => key + 1);
    if (result.ok) {
      setMessage(result.message ?? "Email verifikasi dikirim ulang.");
      setCooldown(COOLDOWN_SECONDS);
    } else {
      setError(result.error);
    }
  }

  return (
    <div className="space-y-3">
      {captchaRequired && cooldown <= 0 ? (
        <TurnstileWidget key={widgetKey} onToken={setCaptchaToken} />
      ) : null}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={resend}
        disabled={
          pending || cooldown > 0 || (captchaRequired && !captchaToken)
        }
      >
        {pending
          ? "Mengirim..."
          : cooldown > 0
            ? `Kirim ulang email (${cooldown} dtk)`
            : "Kirim ulang email verifikasi"}
      </Button>
      {message ? (
        <p className="text-muted-foreground text-sm" role="status">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
