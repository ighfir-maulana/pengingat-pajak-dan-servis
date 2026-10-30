"use client";

import { useEffect, useRef } from "react";

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: "auto" | "light" | "dark";
      language?: string;
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

// Widget Cloudflare Turnstile (T4.6). Bila site key belum diisi, widget tidak
// dirender; server action tetap memeriksa token bila key tersedia.
export function TurnstileWidget({
  onToken,
}: {
  onToken: (token: string | null) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const siteKey = SITE_KEY;

  useEffect(() => {
    if (!siteKey) {
      return;
    }
    const key = siteKey;

    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | undefined;
    let attempts = 0;

    function render(): boolean {
      if (cancelled || !container.current || !window.turnstile) {
        return false;
      }
      widgetId.current = window.turnstile.render(container.current, {
        sitekey: key,
        theme: "auto",
        language: "id",
        callback: (token) => onToken(token),
        "expired-callback": () => onToken(null),
        "error-callback": () => onToken(null),
      });
      return true;
    }

    // Script bisa sudah selesai dimuat sebelum efek ini berjalan (mis. widget
    // dipasang ulang), sehingga event "load" tidak akan pernah terpicu lagi.
    function waitForApi() {
      if (render()) {
        return;
      }
      pollTimer = setInterval(() => {
        attempts += 1;
        if (render()) {
          if (pollTimer) clearInterval(pollTimer);
          pollTimer = undefined;
          return;
        }
        // Berhenti mencoba setelah ~10 detik bila script gagal dimuat.
        if (attempts >= 100 && pollTimer) {
          clearInterval(pollTimer);
          pollTimer = undefined;
        }
      }, 100);
    }

    if (window.turnstile) {
      render();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        "script[data-turnstile]",
      );
      if (existing) {
        existing.addEventListener("load", waitForApi, { once: true });
      } else {
        const script = document.createElement("script");
        script.src = SCRIPT_URL;
        script.async = true;
        script.defer = true;
        script.dataset.turnstile = "true";
        script.addEventListener("load", waitForApi, { once: true });
        document.head.appendChild(script);
      }
      waitForApi();
    }

    return () => {
      cancelled = true;
      if (pollTimer) {
        clearInterval(pollTimer);
      }
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [onToken, siteKey]);

  if (!siteKey) {
    return null;
  }

  return <div ref={container} />;
}
