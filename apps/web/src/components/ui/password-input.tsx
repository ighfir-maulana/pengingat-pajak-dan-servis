"use client";

import { Eye, EyeOff } from "lucide-react";
import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type"> & {
  visible: boolean;
  onVisibleChange: (visible: boolean) => void;
};

// Kolom password dengan tombol lihat/sembunyikan. Semua props lain (termasuk
// `id` dan `aria-*` dari FormControl) diteruskan ke <input>, bukan ke pembungkus,
// agar label dan pesan galat terhubung ke kolomnya.
export const PasswordInput = React.forwardRef<
  HTMLInputElement,
  PasswordInputProps
>(({ visible, onVisibleChange, className, ...props }, ref) => (
  <div className="relative">
    <Input
      ref={ref}
      type={visible ? "text" : "password"}
      className={cn("pr-12", className)}
      {...props}
    />
    <button
      type="button"
      onClick={() => onVisibleChange(!visible)}
      className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-0 right-0 flex size-11 items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none"
      aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
    >
      {visible ? (
        <EyeOff className="size-4" aria-hidden />
      ) : (
        <Eye className="size-4" aria-hidden />
      )}
    </button>
  </div>
));
PasswordInput.displayName = "PasswordInput";
