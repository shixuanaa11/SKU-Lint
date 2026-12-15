import { LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

export type AgentBrandId =
  | "claude-code"
  | "codex"
  | "cursor"
  | "gemini-cli"
  | "antigravity"
  | "windsurf"
  | "trae"
  | "github-copilot"
  | "cline"
  | "roo-code"
  | "opencode"
  | "claude-desktop"
  | "cherry-studio"
  | "others";

const OFFICIAL_ICON_MAP: Record<
  Exclude<AgentBrandId, "others">,
  { src: string; monochrome: boolean }
> = {
  "claude-code": { src: "/icons/agents/claude.svg", monochrome: false },
  "claude-desktop": { src: "/icons/agents/claude.svg", monochrome: false },
  codex: { src: "/icons/agents/openai.svg", monochrome: true },
  cursor: { src: "/icons/agents/cursor.svg", monochrome: true },
  "gemini-cli": { src: "/icons/agents/gemini.svg", monochrome: false },
  antigravity: { src: "/icons/agents/antigravity.svg", monochrome: false },
  windsurf: { src: "/icons/agents/windsurf.svg", monochrome: true },
  trae: { src: "/icons/agents/trae.svg", monochrome: false },
  "github-copilot": { src: "/icons/agents/githubcopilot.svg", monochrome: true },
  cline: { src: "/icons/agents/cline.svg", monochrome: true },
  "roo-code": { src: "/icons/agents/roocode.svg", monochrome: true },
  opencode: { src: "/icons/agents/opencode.svg", monochrome: true },
  "cherry-studio": { src: "/icons/agents/cherrystudio.svg", monochrome: false },
};

export function AgentToolIcon({
  tool,
  size = 15,
  inverted = false,
  className,
}: {
  tool: AgentBrandId;
  size?: number;
  /** Set true when rendered on an inverted dark/light pill (bg-foreground text-background). */
  inverted?: boolean;
  className?: string;
}) {
  if (tool === "others") {
    return (
      <LayoutGrid
        size={size}
        strokeWidth={1.7}
        aria-hidden="true"
        className={cn("shrink-0", className)}
      />
    );
  }

  const asset = OFFICIAL_ICON_MAP[tool];
  return (
    <img
      src={asset.src}
      alt=""
      width={size}
      height={size}
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={cn(
        "shrink-0 object-contain",
        asset.monochrome && (inverted ? "invert dark:invert-0" : "dark:invert"),
        className,
      )}
    />
  );
}
