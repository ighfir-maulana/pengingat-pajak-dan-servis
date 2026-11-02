"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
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
import { TurnstileWidget } from "@/components/auth/turnstile-widget";
import { registerAction } from "@/lib/actions/auth";
import { registerSchema, type RegisterInput } from "@/lib/validators/auth";

export function RegisterForm({ next }: { next?: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const executeRef = useRef<(() => void) | null>(null);
  const tokenResolver = useRef<((token: string | null) => void) | null>(null);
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

  function handleToken(token: string | null) {
    setCaptchaToken(token);
    if (tokenResolver.current) {
      tokenResolver.current(token);
      tokenResolver.current = null;
    }
  }

  async function onSubmit(values: RegisterInput) {
    setServerError(null);
    setServerMessage(null);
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
      setServerError("Verifikasi keamanan gagal. Coba lagi.");
      setWidgetKey((key) => key + 1);
      return;
    }
    const result = await registerAction({
      ...values,
      next,
      captchaToken: token ?? undefined,
    });
    if (!result.ok) {
      setServerError(result.error);
      // Token Turnstile sekali pakai: reset widget setelah gagal.
      setCaptchaToken(null);
      setWidgetKey((key) => key + 1);
      return;
    }
    if (result.message) {
      setServerMessage(result.message);
    }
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
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    className="pr-10"
                    {...field}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-muted-foreground hover:text-foreground absolute right-2 top-1/2 -translate-y-1/2"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden />
                    ) : (
                      <Eye className="size-4" aria-hidden />
                    )}
                  </button>
                </div>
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
                  className="mt-1 size-4 rounded border-input accent-primary"
                />
              </FormControl>
              <div className="space-y-1">
                <FormLabel className="text-sm font-normal">
                  Saya menyetujui{" "}
                  <Link
                    href="/privacy"
                    className="text-primary underline-offset-4 hover:underline"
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
              onToken={handleToken}
              manual
              executeRef={executeRef}
            />
          </div>
        ) : null}
        {serverError ? (
          <p className="text-sm text-destructive" role="alert">
            {serverError}
          </p>
        ) : null}
        {serverMessage ? (
          <p className="text-sm text-muted-foreground" role="status">
            {serverMessage}
          </p>
        ) : null}
        <Button
          type="submit"
          className="w-full sm:w-auto"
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
