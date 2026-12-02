"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { changeEmail } from "@/lib/actions/account";
import {
  changeEmailSchema,
  type ChangeEmailInput,
} from "@/lib/validators/account";

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const form = useForm<ChangeEmailInput>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ChangeEmailInput) {
    setServerError(null);
    setServerMessage(null);
    const result = await changeEmail(values);
    if (!result.ok) {
      setServerError(result.error);
      return;
    }
    form.reset();
    setServerMessage(result.message);
    toast.success("Tautan konfirmasi dikirim");
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <p className="text-sm">
          Email saat ini:{" "}
          <span className="font-medium break-all">{currentEmail}</span>
        </p>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email baru</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder="nama@contoh.com"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Perubahan berlaku setelah kamu mengklik tautan konfirmasi yang
                dikirim ke email lama dan email baru.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {serverError ? (
          <p className="text-destructive text-sm" role="alert">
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
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Mengirim..." : "Ubah email"}
        </Button>
      </form>
    </Form>
  );
}
