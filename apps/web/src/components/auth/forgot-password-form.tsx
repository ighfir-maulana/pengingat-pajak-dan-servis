"use client";

import { useState } from "react";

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
  const captchaRequired = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  );

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);
    const result = await requestPasswordReset(email, captchaToken ?? undefined);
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
            onToken={setCaptchaToken}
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
      <Button type="submit" variant="accent" className="h-12 w-full" disabled={submitting}>
        {submitting ? "Mengirim..." : "Kirim link reset"}
      </Button>
    </form>
  );
}
