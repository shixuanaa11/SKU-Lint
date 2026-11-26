"use client";

import type { PlatformId, SlotType } from "@skulint/core";
import { PLATFORM_ORDER } from "@skulint/core";
import { PLATFORM_META } from "@/lib/platforms";
import { cn } from "@/lib/utils";

export function PlatformPicker({
  selected,
  onToggle,
  disabled,
}: {
  selected: PlatformId[];
  onToggle: (platform: PlatformId) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Target marketplaces"
      className="flex max-w-full flex-wrap items-center gap-1.5 sm:flex-nowrap sm:overflow-x-auto sm:pb-0.5 scroll-thin"
    >
      {PLATFORM_ORDER.map((platform) => {
        const active = selected.includes(platform);
        return (
          <button
            key={platform}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onToggle(platform)}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] transition-colors sm:h-7",
              active
                ? "border-accent/40 bg-accent-soft text-accent-bright"
                : "border-line bg-transparent text-ink-muted hover:border-line-strong hover:text-ink-secondary",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                active ? "bg-accent-bright" : "bg-ink-faint/60",
              )}
              aria-hidden="true"
            />
            {PLATFORM_META[platform].label}
          </button>
        );
      })}
    </div>
  );
}

export function SlotToggle({
  value,
  onChange,
  disabled,
}: {
  value: SlotType;
  onChange: (slot: SlotType) => void;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label="Image slot"
      className="inline-flex shrink-0 items-center rounded-md border border-line bg-raised p-0.5"
    >
      {(
        [
          ["main", "Main"],
          ["secondary", "Secondary"],
        ] as Array<[SlotType, string]>
      ).map(([slot, label]) => (
        <button
          key={slot}
          type="button"
          aria-pressed={value === slot}
          disabled={disabled}
          onClick={() => onChange(slot)}
          className={cn(
            "h-7 rounded-[4px] px-2.5 text-[11px] transition-colors",
            value === slot
              ? "bg-overlay text-ink shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
              : "text-ink-muted hover:text-ink-secondary",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
