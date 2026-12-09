"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

const INVALID_LINK = "Link reset tidak valid atau sudah kedaluwarsa.";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    // Link recovery bisa tiba dalam beberapa bentuk:
    // - ?code=... (PKCE)
    // - ?token_hash=...&type=recovery (template email kustom)
    // - #access_token=...&refresh_token=...&type=recovery (implicit)
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const code = searchParams.get("code");
    const tokenHash = searchParams.get("token_hash");
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const linkError =
      searchParams.get("error_code") ??
      searchParams.get("error") ??
      hash.get("error_code") ??
      hash.get("error");

    function fail() {
      if (!cancelled) {
        setError(INVALID_LINK);
      }
    }

    function succeed() {
      if (cancelled) {
        return;
      }
      // Jangan biarkan token tersimpan di riwayat/URL browser.
      if (window.location.hash || window.location.search) {
        window.history.replaceState(null, "", window.location.pathname);
      }
      setReady(true);
    }

    if (linkError) {
      fail();
      return;
    }

    if (tokenHash) {
      supabase.auth
        .verifyOtp({ type: "recovery", token_hash: tokenHash })
        .then(({ error }) => (error ? fail() : succeed()))
        .catch(fail);
      return;
    }

    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error }) => (error ? fail() : succeed()))
        .catch(fail);
      return;
    }

    if (accessToken && refreshToken) {
      supabase.auth
        .setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ error }) => (error ? fail() : succeed()))
        .catch(fail);
      return;
    }

    // Bila tidak ada parameter, mungkin sesi recovery sudah aktif (cookie).
    supabase.auth
      .getSession()
      .then(({ data }) => (data.session ? succeed() : fail()))
      .catch(fail);

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }
    setSubmitting(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });
    setSubmitting(false);
    if (error) {
      if (/session|jwt|expired|not authenticated/i.test(error.message)) {
        setError("Sesi reset sudah berakhir. Minta link baru.");
        return;
      }
      setError("Gagal mengubah password. Coba lagi.");
      return;
    }
    setMessage("Password berhasil diubah. Silakan masuk.");
    setTimeout(() => router.push("/login"), 1500);
  }

  if (error && !ready) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
        <a
          href="/forgot-password"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Minta link baru
        </a>
      </div>
    );
  }

  if (!ready) {
    return <p className="text-sm text-muted-foreground">Memverifikasi link...</p>;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          Password baru
        </label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="confirm" className="text-sm font-medium">
          Konfirmasi password
        </label>
        <Input
          id="confirm"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
        />
      </div>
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
        {submitting ? "Menyimpan..." : "Simpan password baru"}
      </Button>
    </form>
  );
}
