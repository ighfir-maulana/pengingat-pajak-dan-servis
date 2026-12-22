"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ResendVerification } from "@/components/auth/resend-verification";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { registerAction } from "@/lib/actions/auth";
import { registerSchema, type RegisterInput } from "@/lib/validators/auth";

function focusOnMount(node: HTMLDivElement | null) {
  node?.focus();
}

export function RegisterForm({ next }: { next?: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const captchaRequired = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  );
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: "",
      email: "",
      password: "",
      privacy: false,
    },
  });

  async function onSubmit(values: RegisterInput) {
    setServerError(null);
    const result = await registerAction({
      ...values,
      next,
      captchaToken: captchaToken ?? undefined,
    });
    if (!result.ok) {
      setServerError(result.error);
      // Token Turnstile sekali pakai: render ulang widget setelah gagal.
      setCaptchaToken(null);
      setWidgetKey((key) => key + 1);
      return;
    }
    setRegisteredEmail(values.email);
  }

  // Setelah berhasil, form diganti agar tidak terkirim ulang dengan token
  // captcha yang sudah terpakai.
  if (registeredEmail) {
    return (
      <div className="space-y-4">
        {/* Fokus dipindah ke sini agar pembaca layar membacakan hasilnya. */}
        <div
          ref={focusOnMount}
          tabIndex={-1}
          className="bg-cream border-cream-line text-ink-warm space-y-2 rounded-xl border p-4 text-sm outline-none"
        >
          <h2 className="text-base font-extrabold">Cek email kamu</h2>
          <p>
            Kami mengirim link verifikasi ke{" "}
            <strong className="wrap-anywhere">{registeredEmail}</strong>. Buka
            email dari GarasiKita, klik tombol <strong>Verifikasi email</strong>,
            lalu masuk.
          </p>
          <p>
            Tidak ada di kotak masuk? Cek folder <strong>Spam</strong> atau{" "}
            <strong>Promosi</strong>. Bila meminta ulang, pakai email yang
            paling baru.
          </p>
        </div>
        <ResendVerification email={registeredEmail} startWithCooldown />
        <Button asChild variant="accent" className="h-12 w-full">
          <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>
            Ke halaman masuk
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nama</FormLabel>
              <FormControl>
                <Input autoComplete="name" placeholder="Nama kamu" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder="nama@contoh.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput
                  visible={showPassword}
                  onVisibleChange={setShowPassword}
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="privacy"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start gap-2 space-y-0">
              <FormControl>
                <input
                  type="checkbox"
                  checked={field.value}
                  onChange={(event) => field.onChange(event.target.checked)}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                  className="mt-0.5 size-5 shrink-0 rounded border-input accent-primary"
                />
              </FormControl>
              <div className="space-y-1">
                <FormLabel className="block text-sm leading-6 font-normal">
                  Saya menyetujui{" "}
                  <Link
                    href="/privacy"
                    className="text-primary font-semibold underline underline-offset-4"
                    target="_blank"
                  >
                    kebijakan privasi
                  </Link>
                  .
                </FormLabel>
                <FormMessage />
              </div>
            </FormItem>
          )}
        />
        {captchaRequired ? (
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Verifikasi keamanan</p>
            <TurnstileWidget
              key={widgetKey}
              onToken={setCaptchaToken}
            />
          </div>
        ) : null}
        {serverError ? (
          <p className="text-sm text-destructive" role="alert">
            {serverError}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="accent"
          className="h-12 w-full"
          disabled={
            form.formState.isSubmitting ||
            (captchaRequired && !captchaToken)
          }
        >
          {form.formState.isSubmitting ? "Memproses..." : "Daftar"}
        </Button>
      </form>
    </Form>
  );
}
