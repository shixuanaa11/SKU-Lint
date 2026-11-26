import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-[13px] font-medium leading-none transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary:
          "bg-accent text-white hover:bg-accent-bright focus-visible:outline-accent",
        secondary:
          "border border-line bg-raised text-ink hover:border-line-strong hover:bg-overlay",
        ghost:
          "bg-transparent text-ink-secondary hover:bg-white/[0.055] hover:text-ink",
        "ghost-muted":
          "bg-transparent text-ink-muted hover:bg-white/[0.045] hover:text-ink-secondary",
        outline:
          "border border-line-strong bg-transparent text-ink hover:bg-white/[0.045]",
        commercial:
          "border border-accent/35 bg-accent-soft text-accent-bright hover:border-accent/60 hover:bg-accent/20",
        danger:
          "border border-error/30 bg-error/10 text-error hover:bg-error/15",
      },
      size: {
        xs: "h-7 rounded-[6px] px-2 text-[12px]",
        sm: "h-8 px-2.5",
        md: "h-9 px-3",
        lg: "h-10 px-4 text-[13.5px]",
        icon: "h-8 w-8 p-0",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...(asChild ? {} : { type: type ?? "button" })}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button };
