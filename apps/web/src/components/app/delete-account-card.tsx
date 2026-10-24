"use client";

import { useState, useTransition, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteAccount } from "@/lib/actions/profile";

export function DeleteAccountCard() {
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const confirmed = confirmation.trim() === "HAPUS";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await deleteAccount({ confirmation });
      if (!result.ok) {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <p className="text-muted-foreground text-sm">
        Ketik <span className="font-mono font-medium">HAPUS</span> untuk
        mengonfirmasi. Tindakan ini tidak dapat dibatalkan.
      </p>
      <Input
        value={confirmation}
        onChange={(event) => setConfirmation(event.target.value)}
        placeholder="HAPUS"
        autoComplete="off"
        aria-label="Konfirmasi hapus akun"
        disabled={pending}
      />
      {error ? (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        variant="destructive"
        disabled={!confirmed || pending}
      >
        {pending ? "Menghapus..." : "Hapus akun"}
      </Button>
    </form>
  );
}
