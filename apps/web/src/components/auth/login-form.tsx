"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { ResendVerification } from "@/components/auth/resend-verification";
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { loginAction } from "@/lib/actions/auth";
import { loginSchema, type LoginInput } from "@/lib/validators/auth";

export function LoginForm({ next }: { next?: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const captchaRequired = Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  );
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    setServerError(null);
    setUnconfirmedEmail(null);
    const result = await loginAction({
      ...values,
      next,
      captchaToken: captchaToken ?? undefined,
    });
    if (!result.ok) {
      setServerError(result.error);
      if (/belum dikonfirmasi/i.test(result.error)) {
        setUnconfirmedEmail(values.email);
      }
      // Token Turnstile sekali pakai: render ulang widget setelah gagal.
      setCaptchaToken(null);
      setWidgetKey((key) => key + 1);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                  autoComplete="current-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="text-right">
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Lupa password?
          </Link>
        </div>
        {captchaRequired ? (
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Verifikasi keamanan</p>
            <TurnstileWidget key={widgetKey} onToken={setCaptchaToken} />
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
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Memproses..." : "Masuk"}
        </Button>
      </form>
      {unconfirmedEmail ? (
        <div className="mt-4 space-y-2 border-t pt-4">
          <p className="text-muted-foreground text-sm">
            Tidak menerima email verifikasi? Cek folder Spam, atau kirim ulang.
          </p>
          <ResendVerification email={unconfirmedEmail} />
        </div>
      ) : null}
    </Form>
  );
}
