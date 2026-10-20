"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Label } from "@/components/ui/label";
import { updateEmailReminders } from "@/lib/actions/profile";

export function EmailRemindersToggle({ enabled }: { enabled: boolean }) {
  const [checked, setChecked] = useState(enabled);
  const [pending, setPending] = useState(false);

  async function handleChange(next: boolean) {
    setChecked(next);
    setPending(true);
    const result = await updateEmailReminders({ enabled: next });
    setPending(false);

    if (!result.ok) {
      setChecked(!next);
      toast.error(result.error);
      return;
    }
    toast.success("Preferensi disimpan");
  }

  return (
    <div className="flex items-center gap-3">
      <input
        id="email-reminders"
        type="checkbox"
        checked={checked}
        disabled={pending}
        onChange={(event) => handleChange(event.target.checked)}
        className="border-input accent-primary size-4 rounded"
      />
      <Label htmlFor="email-reminders" className="text-sm font-normal">
        Kirim pengingat lewat email
      </Label>
    </div>
  );
}
