import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "relative inline-flex h-10 items-center justify-center gap-2 overflow-hidden rounded-2xl px-4 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_14px_34px_rgba(37,99,235,0.22)] hover:-translate-y-0.5 hover:bg-primary/95 hover:shadow-[0_18px_44px_rgba(37,99,235,0.28)]",
        secondary: "bg-secondary text-secondary-foreground shadow-[0_12px_28px_rgba(14,165,233,0.18)] hover:-translate-y-0.5 hover:bg-secondary/90",
        outline: "border border-slate-200/80 bg-white/80 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]",
        ghost: "hover:bg-white/70 hover:shadow-sm",
        destructive: "bg-destructive text-destructive-foreground shadow-[0_12px_30px_rgba(239,68,68,0.18)] hover:-translate-y-0.5 hover:bg-destructive/90",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 px-3",
        icon: "h-10 w-10 px-0",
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
