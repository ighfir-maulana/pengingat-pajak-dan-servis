import { MessageCircle } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface WhatsAppTileProps {
  botText: string;
  userText?: string;
  /** Balasan bot lanjutan (misalnya konfirmasi setelah "1 SUDAH"). */
  confirmationText?: string;
  hint?: string;
  /** Slot untuk PlateBadge atau aksi tambahan. */
  children?: ReactNode;
  className?: string;
}

// Pratinjau pesan WhatsApp (DESIGN.md bagian 5.6). Versi statis: tidak
// mengirim atau menyalin apa pun.
export function WhatsAppTile({
  botText,
  userText,
  confirmationText,
  hint,
  children,
  className,
}: WhatsAppTileProps) {
  return (
    <div
      className={cn(
        "bg-card rounded-2xl border p-4 shadow-elev-2",
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className="bg-primary text-brand flex size-8 items-center justify-center rounded-full"
        >
          <MessageCircle className="size-4" />
        </span>
        <p className="headline-sm text-primary">Pengingat WhatsApp</p>
      </div>

      {children ? <div className="mt-3">{children}</div> : null}

      <div className="mt-3 space-y-2">
        <p className="bg-muted text-foreground body-md max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-line">
          {botText}
        </p>
        {userText ? (
          <p className="bg-primary text-primary-foreground body-md ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm px-3 py-2 font-semibold">
            {userText}
          </p>
        ) : null}
        {confirmationText ? (
          <p className="bg-muted text-foreground body-md max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-line">
            {confirmationText}
          </p>
        ) : null}
        {hint ? (
          <p className="text-muted-foreground body-sm">{hint}</p>
        ) : null}
      </div>
    </div>
  );
}
