"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { createWaVerification, getWaStatus } from "@/lib/actions/wa";
import { cn } from "@/lib/utils";
import { waPhoneSchema, type WaPhoneInput } from "@/lib/validators/wa";

const POLL_INTERVAL_MS = 3000;
const BOT_NUMBER = process.env.NEXT_PUBLIC_WA_BOT_NUMBER ?? "";

// 6281234567890 -> "+62 812-3456-7890" agar nomor bot mudah dibaca.
function formatBotNumber(raw: string): string {
  if (!raw) {
    return "";
  }
  const local = raw.startsWith("62") ? raw.slice(2) : raw;
  const parts = [
    local.slice(0, 3),
    local.slice(3, 7),
    local.slice(7, 11),
    local.slice(11),
  ].filter(Boolean);
  return `+62 ${parts.join("-")}`;
}

const BOT_NUMBER_LABEL = formatBotNumber(BOT_NUMBER);

type Step = "input" | "waiting" | "done";

function StepItem({
  index,
  label,
  active,
  done,
}: {
  index: number;
  label: string;
  active: boolean;
  done: boolean;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-2",
        active ? "text-foreground" : "text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "flex size-6 items-center justify-center rounded-full border text-xs",
          done && "bg-primary text-primary-foreground border-primary",
        )}
      >
        {done ? <Check className="size-3.5" /> : index}
      </span>
      <span className={cn(active && "font-medium")}>{label}</span>
    </li>
  );
}

export function WaVerificationFlow() {
  const [step, setStep] = useState<Step>("input");
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<WaPhoneInput>({
    resolver: zodResolver(waPhoneSchema),
    defaultValues: { phone: "" },
  });

  async function onSubmit(values: WaPhoneInput) {
    setServerError(null);
    const result = await createWaVerification({ phone: values.phone });
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    setCode(result.code);
    setExpiresAt(new Date(result.expiresAt).getTime());
    setExpired(false);
    setStep("waiting");
  }

  // Polling status tiap 3 detik selama menunggu (ARCHITECTURE §9.3 langkah 9).
  useEffect(() => {
    if (step !== "waiting") {
      return;
    }

    let active = true;
    const id = setInterval(async () => {
      if (!active) {
        return;
      }
      if (expiresAt !== null && Date.now() > expiresAt) {
        setExpired(true);
        clearInterval(id);
        return;
      }
      const status = await getWaStatus();
      if (active && status.verified) {
        setStep("done");
        clearInterval(id);
      }
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(id);
    };
  }, [step, expiresAt]);

  async function copyCode() {
    if (!code) {
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Kode disalin");
    } catch {
      toast.error("Gagal menyalin. Salin manual saja.");
    }
  }

  function restart() {
    setStep("input");
    setCode(null);
    setExpiresAt(null);
    setExpired(false);
  }

  const waLink = code
    ? `https://wa.me/${BOT_NUMBER}?text=${encodeURIComponent(`VERIF ${code}`)}`
    : "#";

  return (
    <div className="space-y-6">
      <ol className="space-y-2 text-sm">
        <StepItem
          index={1}
          label="Isi nomor"
          active={step === "input"}
          done={step !== "input"}
        />
        <StepItem
          index={2}
          label="Kirim kode"
          active={step === "waiting"}
          done={step === "done"}
        />
        <StepItem
          index={3}
          label="Selesai"
          active={step === "done"}
          done={false}
        />
      </ol>

      {step === "input" ? (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nomor WhatsApp</FormLabel>
                  <FormControl>
                    <Input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="0812-3456-7890"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {serverError ? (
              <p className="text-destructive text-sm" role="alert">
                {serverError}
              </p>
            ) : null}
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? "Membuat kode..." : "Kirim kode"}
            </Button>
          </form>
        </Form>
      ) : null}

      {step === "waiting" && code ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-6 text-center">
            <p className="text-muted-foreground text-sm">
              Kode verifikasi kamu
            </p>
            <p className="font-mono text-3xl tracking-widest">{code}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button type="button" variant="outline" onClick={copyCode}>
                <Copy className="size-4" />
                Salin
              </Button>
              <Button asChild>
                <a href={waLink} target="_blank" rel="noreferrer">
                  Buka WhatsApp
                </a>
              </Button>
            </div>
            <p className="text-muted-foreground text-sm">
              Kirim pesan <span className="font-mono">VERIF {code}</span> ke
              nomor bot
              {BOT_NUMBER_LABEL ? (
                <>
                  {" "}
                  <span className="text-foreground font-mono font-medium">
                    {BOT_NUMBER_LABEL}
                  </span>
                </>
              ) : null}
              .
            </p>
            {expired ? (
              <div className="space-y-2">
                <p className="text-destructive text-sm">Kode kedaluwarsa.</p>
                <Button type="button" variant="outline" onClick={restart}>
                  Buat kode baru
                </Button>
              </div>
            ) : (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" />
                Menunggu pesan dari kamu...
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}

      {step === "done" ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-6 text-center">
            <Check className="text-status-aman-foreground size-6" />
            <div className="space-y-1">
              <p className="font-medium">Nomor kamu sudah terverifikasi</p>
              <p className="text-muted-foreground text-sm">
                Pengingat dikirim pukul 08:00 WIB.
              </p>
            </div>
            <Button asChild>
              <Link href="/garages">Lanjut</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
