import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        inverse: "bg-white text-primary shadow-sm hover:bg-white/90",
        // CTA kuning (DESIGN.md 5.1); teks navy. Varian `whatsapp` dipertahankan
        // sebagai alias agar pemanggil lama tidak berubah.
        accent:
          "bg-brand text-brand-foreground font-extrabold shadow-sm hover:-translate-y-0.5 hover:shadow-[0_6px_0_-2px_var(--brand-hover)] transition-all",
        whatsapp:
          "bg-brand text-brand-foreground font-extrabold shadow-sm hover:-translate-y-0.5 hover:shadow-[0_6px_0_-2px_var(--brand-hover)] transition-all",
        line: "border border-slate-600 bg-transparent text-white hover:border-white",
        link: "text-primary underline-offset-4 hover:underline",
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
