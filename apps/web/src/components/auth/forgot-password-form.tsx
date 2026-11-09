"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { requestPasswordReset } from "@/lib/actions/auth";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const executeRef = useRef<(() => void) | null>(null);
  const tokenResolver = useRef<((token: string | null) => void) | null>(null);
  const captchaRequired = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  );

  function handleToken(token: string | null) {
    setCaptchaToken(token);
    if (tokenResolver.current) {
      tokenResolver.current(token);
      tokenResolver.current = null;
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    let token = captchaToken;
    if (captchaRequired && !token) {
      token = await new Promise<string | null>((resolve) => {
        tokenResolver.current = resolve;
        executeRef.current?.();
        setTimeout(() => {
          if (tokenResolver.current) {
            tokenResolver.current(null);
            tokenResolver.current = null;
          }
        }, 10000);
      });
      setCaptchaToken(token);
    }
    if (captchaRequired && !token) {
      setError("Verifikasi keamanan gagal. Coba lagi.");
      setWidgetKey((key) => key + 1);
      return;
    }
    setSubmitting(true);
    const result = await requestPasswordReset(email, token ?? undefined);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      setCaptchaToken(null);
      setWidgetKey((key) => key + 1);
      return;
    }
    setMessage(
      "Jika email terdaftar, link reset password akan dikirim. Cek inbox/spam.",
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="nama@contoh.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      {captchaRequired ? (
        <div className="space-y-1.5">
          <p className="text-sm font-medium">Verifikasi keamanan</p>
          <TurnstileWidget
            key={widgetKey}
            onToken={handleToken}
            manual
            executeRef={executeRef}
          />
        </div>
      ) : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="text-sm text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
      <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
        {submitting ? "Mengirim..." : "Kirim link reset"}
      </Button>
    </form>
  );
}
