import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Warna mengikuti fungsi (DESIGN.md bagian 5.1).
        // Simpan, konfirmasi, lanjut.
        default:
          "bg-primary text-primary-foreground shadow hover:bg-slate-700",
        // Ajakan utama; satu per layar.
        accent:
          "bg-brand text-brand-foreground font-extrabold shadow-sm hover:-translate-y-0.5 hover:shadow-[0_6px_0_-2px_var(--brand-hover)] active:translate-y-0 active:shadow-none transition-all",
        // Menyatakan sesuatu sudah selesai: dibayar, diservis.
        success:
          "bg-success text-success-foreground shadow-sm hover:bg-success-hover",
        successOutline:
          "border border-success bg-card text-success shadow-sm hover:bg-success hover:text-success-foreground",
        // Membatalkan perubahan yang sudah tercatat.
        undo:
          "border border-brand-hover bg-card text-ink-warm shadow-sm hover:bg-cream",
        // Navigasi dan aksi sekunder.
        outline:
          "border border-input bg-card shadow-sm hover:border-primary hover:bg-accent hover:text-accent-foreground",
        // Menu dan ikon.
        ghost: "hover:bg-slate-200 hover:text-accent-foreground",
        // Pembuka aksi berbahaya; belum menghapus apa pun.
        destructiveOutline:
          "border border-destructive bg-card text-destructive shadow-sm hover:bg-destructive hover:text-destructive-foreground",
        // Konfirmasi terakhir yang benar-benar menghapus.
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive-hover",
        // Di atas latar navy.
        line: "border border-slate-600 bg-transparent text-white hover:border-white hover:bg-white/10",
      },
      // Area sentuh minimal 44 px (DESIGN.md bagian 9).
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-11 rounded-md px-3 text-sm",
        lg: "h-12 rounded-md px-8",
        icon: "size-11 shrink-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
