"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";

const CODE_SNIPPETS = {
  web: '// Runs locally in a browser worker\nconst result = await worker.analyze(\n  file, ["amazon", "gmc"], "main", 1\n);\n\nconsole.log(result.report);',
  cli: '# Lint a SKU folder, inject XMP, or diff AI color drift\nnpx @skulint/cli ./sku-dir --platform amazon,tiktok_shop,gmc\nnpx @skulint/cli inject ./hero.jpg --synthetic-performer\nnpx @skulint/cli drift ./real.jpg ./ai-render.png',
  mcp: '{\n  "mcpServers": {\n    "skulint": {\n      "command": "npx",\n      "args": ["-y", "@skulint/mcp-server"]\n    }\n  }\n}',
  skill: '# Install the SKULint Agent Skill for Cursor / Claude / Codex\nnpx skills add shixuanaa11/SKU-Lint\n\n# Exposes 5-marketplace pre-flight, XMP tagging & AI Drift QA',
};

export function DevTerminalTabs() {
  const { locale } = useI18n();
  const copy = UI_COPY[locale].landing.terminal;
  const [tab, setTab] = useState<keyof typeof CODE_SNIPPETS>("cli");
  const [copied, setCopied] = useState(false);

  const notes: Record<keyof typeof CODE_SNIPPETS, string> = {
    web: copy.webNote,
    cli: copy.cliNote,
    mcp: copy.mcpNote,
    skill:
      locale === "zh"
        ? "安装到 Claude Code / Cursor / Codex / Antigravity，让 Agent 自动调用 SKULint 完成商品图上架前合规体检与 XMP 披露。"
        : "Install in Claude Code, Cursor, Codex, or Antigravity so your coding agent runs SKULint pre-flight, XMP tagging, and AI drift checks automatically.",
  };

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value as keyof typeof CODE_SNIPPETS);
        setCopied(false);
      }}
      className="min-w-0 gap-0 overflow-hidden rounded-2xl bg-secondary"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <TabsList className="h-8 bg-transparent p-0">
          <TabsTrigger value="web" className="rounded-full px-3 text-[13px]">
            Web
          </TabsTrigger>
          <TabsTrigger value="cli" className="rounded-full px-3 text-[13px]">
            CLI
          </TabsTrigger>
          <TabsTrigger value="mcp" className="rounded-full px-3 text-[13px]">
            MCP
          </TabsTrigger>
          <TabsTrigger value="skill" className="rounded-full px-3 text-[13px]">
            Skill
          </TabsTrigger>
        </TabsList>
        <Button
          variant="ghost"
          size="icon"
          aria-label={copy.copyAria}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(CODE_SNIPPETS[tab]);
              setCopied(true);
              toast.success(copy.copiedToast);
            } catch {
              toast.error(copy.copyErrToast);
            }
          }}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </Button>
      </div>
      {(Object.keys(CODE_SNIPPETS) as Array<keyof typeof CODE_SNIPPETS>).map((value) => (
        <TabsContent key={value} value={value} className="mt-0">
          <div className="px-5 py-5">
            <pre className="scroll-thin overflow-x-auto font-mono text-[13px] leading-6 text-foreground">
              <code>{CODE_SNIPPETS[value]}</code>
            </pre>
          </div>
          <div className="border-t border-border px-5 py-2.5 text-[12px] text-muted-foreground">
            {notes[value]}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
