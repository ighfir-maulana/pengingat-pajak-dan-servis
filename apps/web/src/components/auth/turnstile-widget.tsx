"use client";

import { useEffect, useRef } from "react";

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: "auto" | "light" | "dark";
      language?: string;
      execution?: "render" | "execute";
      appearance?: "always" | "execute" | "interaction-only";
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    },
  ) => string;
  remove: (widgetId: string) => void;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

// Widget Cloudflare Turnstile. Bila `manual` true, tantangan hanya dijalankan
// saat `executeRef.current()` dipanggil (pada submit form), bukan saat halaman
// dimuat. Bila site key belum diisi, widget tidak dirender.
export function TurnstileWidget({
  onToken,
  manual = false,
  executeRef,
}: {
  onToken: (token: string | null) => void;
  manual?: boolean;
  executeRef?: React.MutableRefObject<(() => void) | null>;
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
        execution: manual ? "execute" : "render",
        appearance: manual ? "interaction-only" : "always",
        callback: (token) => onToken(token),
        "expired-callback": () => onToken(null),
        "error-callback": () => onToken(null),
      });
      if (executeRef) {
        executeRef.current = () => {
          if (widgetId.current && window.turnstile) {
            window.turnstile.execute(widgetId.current);
          }
        };
      }
      return true;
    }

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
      if (executeRef) {
        executeRef.current = null;
      }
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [onToken, siteKey, manual, executeRef]);

  if (!siteKey) {
    return null;
  }

  return <div ref={container} className={manual ? "hidden" : undefined} />;
}
