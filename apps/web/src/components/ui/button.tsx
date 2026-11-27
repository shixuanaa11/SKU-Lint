import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-[13px] font-medium leading-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.08)] hover:opacity-90 focus-visible:outline-ring",
        secondary:
          "bg-secondary text-foreground hover:bg-accent",
        ghost:
          "bg-transparent text-ink-secondary hover:bg-[var(--hover-fill)] hover:text-foreground",
        "ghost-muted":
          "bg-transparent text-muted-foreground hover:bg-[var(--hover-fill)] hover:text-foreground",
        outline:
          "border border-line-strong bg-transparent text-foreground hover:bg-[var(--hover-fill)]",
        commercial:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.08)] hover:opacity-90",
        danger:
          "border border-error/25 bg-error/10 text-error hover:bg-error/15",
      },
      size: {
        xs: "h-7 rounded-md px-2.5 text-[12px]",
        sm: "h-8 rounded-lg px-3 text-[13px]",
        md: "h-9 rounded-lg px-3.5 text-[13px]",
        lg: "h-10 rounded-full px-5 text-[14px]",
        icon: "h-8 w-8 rounded-full p-0",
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
