"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  footer?: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal
        container={
          typeof document === "undefined"
            ? undefined
            : ((document.fullscreenElement as HTMLElement | null) ?? undefined)
        }
      >
        <DialogPrimitive.Overlay className="dialog-overlay fixed inset-0 z-[70] bg-black/35 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            "dialog-content glass-modal fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-32px)] w-[480px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-border px-6 py-4">
            <div>
              <DialogPrimitive.Title className="text-[15px] font-medium tracking-[-0.01em] text-foreground">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close
              className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-[var(--hover-fill)] hover:text-foreground"
              aria-label="Close dialog"
            >
              <X size={16} strokeWidth={1.65} aria-hidden="true" />
            </DialogPrimitive.Close>
          </div>

          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 py-5 text-[14px]">
            {children}
          </div>

          {footer ? (
            <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
              {footer}
            </div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
