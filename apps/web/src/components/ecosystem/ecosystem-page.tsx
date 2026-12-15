"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AgentToolIcon, type AgentBrandId } from "@/components/brand/agent-tool-icon";
import { REPOSITORY } from "@/components/brand/site-chrome";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

type AgentToolId =
  | "claude-code"
  | "codex"
  | "cursor"
  | "gemini-cli"
  | "antigravity"
  | "others";

interface ToolSetup {
  id: AgentToolId;
  label: string;
  step1Label: string;
  installCmd: string;
  step2Prefix: string;
  promptExample: string;
  step2Suffix: string;
  altLabel: string;
  altCmd: string;
}

const SUPPORTED_AGENTS: Array<{ id: AgentBrandId; name: string }> = [
  { id: "claude-code", name: "Claude Code" },
  { id: "codex", name: "Codex" },
  { id: "cursor", name: "Cursor" },
  { id: "gemini-cli", name: "Gemini CLI" },
  { id: "antigravity", name: "Antigravity" },
  { id: "windsurf", name: "Windsurf" },
  { id: "trae", name: "Trae" },
  { id: "github-copilot", name: "GitHub Copilot" },
  { id: "cline", name: "Cline" },
  { id: "roo-code", name: "Roo Code" },
  { id: "opencode", name: "OpenCode" },
  { id: "claude-desktop", name: "Claude Desktop" },
  { id: "cherry-studio", name: "Cherry Studio" },
];

const COPY = {
  zh: {
    badge: "100% 本地离线运行 · 零图片上传 · 开源免费",
    title: "为你的 AI Agent 装上商品图合规质检引擎",
    sub: "安装完成后，直接告诉 Claude Code、Codex 或 Cursor：「检查 ./sku-folder 是否符合亚马逊和 TikTok Shop 规范」。它会在本地自动完成五平台像素预检、揪出 RGB(254,254,254) 假白底、无损写入 AI 披露 XMP 并核对 AI 生图色差。",
    oneCmdTitle: "一条命令安装",
    recommended: "推荐",
    oneCmdSub:
      "兼容 Claude Code、Codex、Cursor、Gemini CLI、Antigravity、Trae、Windsurf 等 40+ AI 编程与自动化工具：",
    oneCmd: "npx skills add shixuanaa11/SKU-Lint",
    setupTitle: "按工具快速配置",
    copied: "已复制到剪贴板",
    copyFailed: "复制失败，请手动复制",
    copyBtn: "复制",
    copiedBtn: "已复制",
    tools: [
      {
        id: "claude-code",
        label: "Claude Code",
        step1Label: "在终端运行（仅安装到 Claude Code）：",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a claude-code",
        step2Prefix: "重启后直接说：",
        promptExample: "「帮我检查 ./sku-folder 下的商品图是否符合亚马逊和 TikTok Shop 规范」",
        step2Suffix: "，指向本地文件夹或单张商品图即可。",
        altLabel: "或者直接挂载本地 stdio MCP Server（效果相同）：",
        altCmd: "claude mcp add skulint -- npx -y @skulint/mcp-server",
      },
      {
        id: "codex",
        label: "Codex",
        step1Label: "在终端运行（仅安装到 Codex）：",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a codex",
        step2Prefix: "重启后直接说：",
        promptExample: "「给 ./hero.jpg 无损写入亚马逊 AI 人物披露 XMP 并生成 SHA-256 存证」",
        step2Suffix: "。",
        altLabel: "或者直接挂载本地 stdio MCP Server：",
        altCmd: "codex mcp add skulint -- npx -y @skulint/mcp-server",
      },
      {
        id: "cursor",
        label: "Cursor",
        step1Label: "在终端运行（仅安装到 Cursor）：",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a cursor",
        step2Prefix: "重启后在 Agent 对话框说：",
        promptExample: "「对比 ./real.jpg 和 ./ai-render.png 的色差 ΔE00 是否超标」",
        step2Suffix: "。",
        altLabel: "或者在 .cursor/mcp.json 中添加本地 MCP Server：",
        altCmd: `{
  "mcpServers": {
    "skulint": {
      "command": "npx",
      "args": ["-y", "@skulint/mcp-server"]
    }
  }
}`,
      },
      {
        id: "gemini-cli",
        label: "Gemini CLI",
        step1Label: "在终端运行（仅安装到 Gemini CLI）：",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a gemini-cli",
        step2Prefix: "重启后直接说：",
        promptExample: "「用 skulint 审查 ./product-photos 的 GMC 2027 分辨率和白底规范」",
        step2Suffix: "。",
        altLabel: "或者挂载本地 stdio MCP Server：",
        altCmd: "gemini mcp add skulint npx -y @skulint/mcp-server",
      },
      {
        id: "antigravity",
        label: "Antigravity",
        step1Label: "在终端运行安装 Skill：",
        installCmd: "npx skills add shixuanaa11/SKU-Lint",
        step2Prefix: "或者将 MCP Server 添加到 Antigravity MCP 配置后直接说：",
        promptExample: "「用 SKULint 对当前目录的商品图跑一遍五平台合规体检」",
        step2Suffix: "。",
        altLabel: "Antigravity / Claude Desktop 通用 stdio MCP 配置：",
        altCmd: `{
  "mcpServers": {
    "skulint": {
      "command": "npx",
      "args": ["-y", "@skulint/mcp-server"]
    }
  }
}`,
      },
      {
        id: "others",
        label: "其他工具",
        step1Label: "Windsurf、Trae、Cline、Roo Code、OpenCode 等支持 Skill 的工具：",
        installCmd: "npx skills add shixuanaa11/SKU-Lint",
        step2Prefix: "如果暂未发布 npm 或希望从源码本地运行，克隆仓库执行 ",
        promptExample: "pnpm build",
        step2Suffix: " 后直接指向本地编译产物即可。",
        altLabel: "本地源码直连 MCP 配置：",
        altCmd: `{
  "mcpServers": {
    "skulint": {
      "command": "node",
      "args": ["/absolute/path/to/listing-lint/packages/mcp-server/dist/index.js"]
    }
  }
}`,
      },
    ] as ToolSetup[],
    canDoTitle: "你的 Agent 可以直接做什么",
    canDoCards: [
      {
        title: "整套 SKU 上架前自动排雷",
        body: "一次性检查 Amazon、TikTok Shop、Walmart、GMC、Etsy 五平台规则，同步联动 TikTok 5 图完整度、Amazon 批量命名与 >90% 近似重复图警告。",
        prompt: "「检查 ./sku-001 目录下的 6 张图是否符合亚马逊和 TikTok Shop 主图规范」",
      },
      {
        title: "无损写入 AI 披露元数据与存证",
        body: "直接向 JPEG / PNG 二进制段注入 Amazon contains-synthetic-performer XMP 与 IPTC compositeSynthetic，不重压缩画质并导出 SHA-256 合规回执。",
        prompt: "「给 ./model-shot.jpg 写入亚马逊 AI 人物披露标签并导出 SHA-256 存证」",
      },
      {
        title: "AI 生图防漂移色差审计（ΔE00）",
        body: "本地对比实拍原图与 Midjourney / Flux / Photoroom 成图，计算 CIEDE2000 感知色差与结构相似度，防止因偏色引发“货不对板”退货。",
        prompt: "「对比 ./real.jpg 和 ./flux-render.png 的色差与主体占比变化」",
      },
      {
        title: "嵌入 CI/CD 自动化上架门禁",
        body: "在终端脚本或 GitHub Actions 中直接运行 @skulint/cli，支持 --json 报告输出与 --fail-on-warning 退出码拦截。",
        prompt: "「帮我在 GitHub Actions 里加一步 @skulint/cli，商品图不合规则阻止合并」",
      },
    ],
    moreWaysTitle: "更多接入方式",
    mcpCard: {
      title: "MCP Server（@skulint/mcp-server）",
      desc: "标准 stdio 协议，零图片上传，采用原生 JSON Schema（无 zod 版本冲突），暴露 3 个原子工具：",
      tools: [
        { name: "lint_ecommerce_image", desc: "按五平台与主/副图规则体检本地路径或 Base64 图片" },
        { name: "inject_ai_disclosure_metadata", desc: "无损写入 XMP/IPTC AI 披露并生成 SHA-256 存证" },
        { name: "compare_ai_drift", desc: "零 API Key 本地测算实拍与 AI 成图 ΔE00 色差" },
      ],
      docsLabel: "查看 MCP 源码",
    },
    cliCard: {
      title: "命令行工具（@skulint/cli）",
      desc: "适合终端批量检测、定时巡检脚本与 CI/CD 流水线：",
      cmds: [
        "npx @skulint/cli ./sku-folder -p amazon,tiktok_shop,walmart,gmc,etsy",
        "npx @skulint/cli inject ./hero.jpg --synthetic-performer --digital-source compositeSynthetic",
        "npx @skulint/cli drift ./real.jpg ./ai-render.png --max-delta-e 10",
      ],
      docsLabel: "查看 CLI 源码",
    },
    llmsTitle: "面向大模型与爬虫的索引文件",
    llmsLinks: [
      { path: "/skill.md", desc: "SKULint Agent Skill 完整指令文件（SKILL.md）" },
      { path: "/llms.txt", desc: "面向大模型的站点摘要索引" },
      { path: "/llms-full.txt", desc: "面向大模型的完整平台规则参考" },
    ],
    manualTitle: "没有 Node.js？两行命令手动安装 Skill",
    manualSub: "打开终端（Mac: ⌘ + Space 搜索 Terminal；Windows: PowerShell），执行对应工具的命令后重启即可：",
    manualItems: [
      {
        tool: "claude-code" as AgentBrandId,
        label: "Claude Code · Mac / Linux",
        cmd: "mkdir -p ~/.claude/skills/skulint && curl -o ~/.claude/skills/skulint/SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "claude-code" as AgentBrandId,
        label: "Claude Code · Windows (PowerShell)",
        cmd: "mkdir -Force $HOME\\.claude\\skills\\skulint; curl.exe -o $HOME\\.claude\\skills\\skulint\\SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "cursor" as AgentBrandId,
        label: "Cursor · Mac / Linux",
        cmd: "mkdir -p ~/.cursor/skills/skulint && curl -o ~/.cursor/skills/skulint/SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "cursor" as AgentBrandId,
        label: "Cursor · Windows (PowerShell)",
        cmd: "mkdir -Force $HOME\\.cursor\\skills\\skulint; curl.exe -o $HOME\\.cursor\\skills\\skulint\\SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "codex" as AgentBrandId,
        label: "Codex · Mac / Linux",
        cmd: "mkdir -p ~/.codex/skills/skulint && curl -o ~/.codex/skills/skulint/SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "codex" as AgentBrandId,
        label: "Codex · Windows (PowerShell)",
        cmd: "mkdir -Force $HOME\\.codex\\skills\\skulint; curl.exe -o $HOME\\.codex\\skills\\skulint\\SKILL.md https://www.sku-lint.cn/skill.md",
      },
    ],
    footerCta: "只想快速拖拽查一张图？",
    openWorkbench: "打开网页工作台",
    viewGithub: "GitHub 仓库",
  },
  en: {
    badge: "100% Local Offline · Zero Image Uploads · Open Source",
    title: "Give your AI agent a product-image QA engine",
    sub: "Once installed, tell Claude Code, Codex, or Cursor: “check ./sku-folder for Amazon and TikTok Shop compliance”. It audits every photo locally, catches RGB(254,254,254) off-white traps, injects lossless XMP disclosures, and compares AI color drift — no uploads, one command.",
    oneCmdTitle: "Install with one command",
    recommended: "Recommended",
    oneCmdSub:
      "Works across 40+ agents including Claude Code, Codex, Cursor, Gemini CLI, Antigravity, Windsurf, and Trae. Run it and pick yours:",
    oneCmd: "npx skills add shixuanaa11/SKU-Lint",
    setupTitle: "Setup by tool",
    copied: "Copied to clipboard",
    copyFailed: "Could not copy automatically",
    copyBtn: "Copy",
    copiedBtn: "Copied",
    tools: [
      {
        id: "claude-code",
        label: "Claude Code",
        step1Label: "Run in a terminal (installs for Claude Code only):",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a claude-code",
        step2Prefix: "Restart it, then say ",
        promptExample: "“Check ./sku-folder for Amazon and TikTok Shop main-image compliance”",
        step2Suffix: ", pointing to a photo or SKU folder.",
        altLabel: "Or connect the local stdio MCP server instead (same result):",
        altCmd: "claude mcp add skulint -- npx -y @skulint/mcp-server",
      },
      {
        id: "codex",
        label: "Codex",
        step1Label: "Run in a terminal (installs for Codex only):",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a codex",
        step2Prefix: "Restart it, then say ",
        promptExample: "“Write Amazon synthetic-performer XMP and a SHA-256 receipt for ./hero.jpg”",
        step2Suffix: ".",
        altLabel: "Or connect the local stdio MCP server instead:",
        altCmd: "codex mcp add skulint -- npx -y @skulint/mcp-server",
      },
      {
        id: "cursor",
        label: "Cursor",
        step1Label: "Run in a terminal (installs for Cursor only):",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a cursor",
        step2Prefix: "Restart it, then ask in Agent chat: ",
        promptExample: "“Compare ./real.jpg and ./ai-render.png for CIEDE2000 color drift”",
        step2Suffix: ".",
        altLabel: "Or add the local MCP server in .cursor/mcp.json:",
        altCmd: `{
  "mcpServers": {
    "skulint": {
      "command": "npx",
      "args": ["-y", "@skulint/mcp-server"]
    }
  }
}`,
      },
      {
        id: "gemini-cli",
        label: "Gemini CLI",
        step1Label: "Run in a terminal (installs for Gemini CLI only):",
        installCmd: "npx skills add shixuanaa11/SKU-Lint -g -a gemini-cli",
        step2Prefix: "Restart it, then say ",
        promptExample: "“Audit ./product-photos against GMC 2027 resolution and pure-white rules”",
        step2Suffix: ".",
        altLabel: "Or connect the local stdio MCP server:",
        altCmd: "gemini mcp add skulint npx -y @skulint/mcp-server",
      },
      {
        id: "antigravity",
        label: "Antigravity",
        step1Label: "Install the Agent Skill in one line:",
        installCmd: "npx skills add shixuanaa11/SKU-Lint",
        step2Prefix: "Or add the MCP server to Antigravity and say ",
        promptExample: "“Run a 5-marketplace SKULint pre-flight check on ./sku-images”",
        step2Suffix: ".",
        altLabel: "Standard stdio MCP config (Antigravity / Claude Desktop):",
        altCmd: `{
  "mcpServers": {
    "skulint": {
      "command": "npx",
      "args": ["-y", "@skulint/mcp-server"]
    }
  }
}`,
      },
      {
        id: "others",
        label: "Others",
        step1Label: "Windsurf, Trae, Cline, Roo Code, OpenCode, and other skill-enabled agents:",
        installCmd: "npx skills add shixuanaa11/SKU-Lint",
        step2Prefix: "Running from a local git clone before npm publish? Run ",
        promptExample: "pnpm build",
        step2Suffix: " and point your MCP client to the compiled bundle.",
        altLabel: "Local clone stdio MCP config:",
        altCmd: `{
  "mcpServers": {
    "skulint": {
      "command": "node",
      "args": ["/absolute/path/to/listing-lint/packages/mcp-server/dist/index.js"]
    }
  }
}`,
      },
    ] as ToolSetup[],
    canDoTitle: "What your agent can do",
    canDoCards: [
      {
        title: "Pre-flight an entire SKU folder",
        body: "Audits Amazon, TikTok Shop, Walmart, GMC, and Etsy rules in one pass — including TikTok 5-image sets, Amazon ASIN.MAIN.jpg naming, and >90% near-duplicate angle warnings.",
        prompt: "“Check all 6 photos in ./sku-001 against Amazon and TikTok Shop main-image rules”",
      },
      {
        title: "Write lossless AI disclosures + receipts",
        body: "Injects Amazon contains-synthetic-performer XMP and IPTC compositeSynthetic tags directly into JPEG/PNG bytes without re-encoding, and outputs a SHA-256 receipt.",
        prompt: "“Add Amazon AI performer disclosure XMP to ./model-shot.jpg and save the SHA-256 receipt”",
      },
      {
        title: "Catch AI render color drift (ΔE00)",
        body: "Compares original studio photos against Midjourney, Flux, or Photoroom renders locally using CIEDE2000 perceptual color shift and structural similarity.",
        prompt: "“Compare ./real.jpg against ./flux-render.png for color drift and framing changes”",
      },
      {
        title: "Gate CI/CD listing pipelines",
        body: "Runs @skulint/cli inside terminal scripts or GitHub Actions with machine-readable --json reports and --fail-on-warning exit codes.",
        prompt: "“Add a GitHub Actions step using @skulint/cli to block non-compliant product photos”",
      },
    ],
    moreWaysTitle: "More ways to connect",
    mcpCard: {
      title: "MCP Server (@skulint/mcp-server)",
      desc: "Standard stdio server with zero image uploads and native JSON Schema definitions (zero runtime zod conflicts). Exposes 3 atomic tools:",
      tools: [
        { name: "lint_ecommerce_image", desc: "Audit local filePath or Base64 across 5 marketplaces and slots" },
        { name: "inject_ai_disclosure_metadata", desc: "Lossless XMP/IPTC writer + verifiable SHA-256 receipt" },
        { name: "compare_ai_drift", desc: "Zero-API-key CIEDE2000 ΔE00 color shift & structure diff" },
      ],
      docsLabel: "View MCP source",
    },
    cliCard: {
      title: "CLI (@skulint/cli)",
      desc: "Run batch audits, metadata injection, and AI drift checks from any terminal or CI script:",
      cmds: [
        "npx @skulint/cli ./sku-folder -p amazon,tiktok_shop,walmart,gmc,etsy",
        "npx @skulint/cli inject ./hero.jpg --synthetic-performer --digital-source compositeSynthetic",
        "npx @skulint/cli drift ./real.jpg ./ai-render.png --max-delta-e 10",
      ],
      docsLabel: "View CLI source",
    },
    llmsTitle: "For LLMs and crawlers",
    llmsLinks: [
      { path: "/skill.md", desc: "the Agent Skill itself (SKILL.md)" },
      { path: "/llms.txt", desc: "site index for LLMs" },
      { path: "/llms-full.txt", desc: "full 5-marketplace reference for LLMs" },
    ],
    manualTitle: "No Node.js? Manual install (two lines)",
    manualSub: "Open a terminal (Mac: ⌘ + Space, “Terminal”; Windows: PowerShell), run the command for your tool, then restart it:",
    manualItems: [
      {
        tool: "claude-code" as AgentBrandId,
        label: "Claude Code · Mac / Linux",
        cmd: "mkdir -p ~/.claude/skills/skulint && curl -o ~/.claude/skills/skulint/SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "claude-code" as AgentBrandId,
        label: "Claude Code · Windows (PowerShell)",
        cmd: "mkdir -Force $HOME\\.claude\\skills\\skulint; curl.exe -o $HOME\\.claude\\skills\\skulint\\SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "cursor" as AgentBrandId,
        label: "Cursor · Mac / Linux",
        cmd: "mkdir -p ~/.cursor/skills/skulint && curl -o ~/.cursor/skills/skulint/SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "cursor" as AgentBrandId,
        label: "Cursor · Windows (PowerShell)",
        cmd: "mkdir -Force $HOME\\.cursor\\skills\\skulint; curl.exe -o $HOME\\.cursor\\skills\\skulint\\SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "codex" as AgentBrandId,
        label: "Codex · Mac / Linux",
        cmd: "mkdir -p ~/.codex/skills/skulint && curl -o ~/.codex/skills/skulint/SKILL.md https://www.sku-lint.cn/skill.md",
      },
      {
        tool: "codex" as AgentBrandId,
        label: "Codex · Windows (PowerShell)",
        cmd: "mkdir -Force $HOME\\.codex\\skills\\skulint; curl.exe -o $HOME\\.codex\\skills\\skulint\\SKILL.md https://www.sku-lint.cn/skill.md",
      },
    ],
    footerCta: "Just want to drop a photo in the browser?",
    openWorkbench: "Open Web Workbench",
    viewGithub: "GitHub Repository",
  },
};

function CommandBlock({
  code,
  prefix = "$",
  copyLabel,
  copiedLabel,
  copiedToast,
  copyFailedToast,
}: {
  code: string;
  prefix?: string | null;
  copyLabel: string;
  copiedLabel: string;
  copiedToast: string;
  copyFailedToast: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(copiedToast);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error(copyFailedToast);
    }
  };

  const isMultiline = code.includes("\n");

  return (
    <div className="flex items-start justify-between gap-3 rounded-xl bg-secondary px-4 py-3">
      <pre className="scroll-thin min-w-0 flex-1 overflow-x-auto font-mono text-[12.5px] leading-6 text-foreground">
        {prefix && !isMultiline ? (
          <span className="mr-2 select-none text-muted-foreground">{prefix}</span>
        ) : null}
        <code>{code}</code>
      </pre>
      <Button
        variant="ghost"
        size="xs"
        onClick={() => void handleCopy()}
        className="shrink-0 rounded-full text-muted-foreground hover:text-foreground"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span>{copied ? copiedLabel : copyLabel}</span>
      </Button>
    </div>
  );
}

export function EcosystemPageContent() {
  const { locale, href } = useI18n();
  const c = COPY[locale];
  const [toolId, setToolId] = useState<AgentToolId>("claude-code");
  const [manualOpen, setManualOpen] = useState(false);

  const activeTool = c.tools.find((t) => t.id === toolId) ?? c.tools[0];

  return (
    <article>
      {/* Hero */}
      <section className="border-b border-border">
        <div className="page-container pb-12 pt-10 lg:pb-14 lg:pt-14">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-3 py-1 text-[12px] text-ink-secondary">
              <ShieldCheck size={14} className="text-success" aria-hidden="true" />
              <span>{c.badge}</span>
            </div>
            <h1 className="text-[28px] font-medium leading-[1.18] tracking-[-0.025em] text-foreground sm:text-[38px]">
              {c.title}
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">{c.sub}</p>

            {/* Compatible AI agents with crisp inline icons */}
            <div className="mt-6 flex flex-wrap items-center gap-2">
              {SUPPORTED_AGENTS.map((agent) => (
                <span
                  key={agent.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1 text-[12.5px] text-ink-secondary"
                >
                  <AgentToolIcon tool={agent.id} size={14} />
                  <span>{agent.name}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="page-container space-y-14 py-12">
        {/* 1. Install with one command */}
        <section aria-labelledby="one-cmd-heading" className="max-w-3xl space-y-3">
          <div className="flex items-center gap-2.5">
            <h2
              id="one-cmd-heading"
              className="text-[20px] font-medium tracking-[-0.02em] text-foreground"
            >
              {c.oneCmdTitle}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
              {c.recommended}
            </span>
          </div>
          <p className="text-[14px] leading-relaxed text-ink-secondary">{c.oneCmdSub}</p>
          <CommandBlock
            code={c.oneCmd}
            copyLabel={c.copyBtn}
            copiedLabel={c.copiedBtn}
            copiedToast={c.copied}
            copyFailedToast={c.copyFailed}
          />
        </section>

        {/* 2. Setup by tool */}
        <section
          aria-labelledby="setup-by-tool-heading"
          className="border-t border-border pt-12"
        >
          <h2
            id="setup-by-tool-heading"
            className="text-[20px] font-medium tracking-[-0.02em] text-foreground"
          >
            {c.setupTitle}
          </h2>

          <div
            role="tablist"
            aria-label={c.setupTitle}
            className="mt-5 flex flex-wrap items-center gap-1.5"
          >
            {c.tools.map((tool) => {
              const selected = tool.id === activeTool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setToolId(tool.id)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13px] transition-colors",
                    selected
                      ? "bg-foreground font-medium text-background"
                      : "bg-secondary text-ink-secondary hover:bg-accent hover:text-foreground",
                  )}
                >
                  <AgentToolIcon tool={tool.id} size={14} inverted={selected} />
                  <span>{tool.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-6 max-w-3xl space-y-5">
            <div className="space-y-2">
              <p className="flex items-center gap-2 text-[13.5px] text-foreground">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-secondary font-mono text-[12px] text-muted-foreground">
                  1
                </span>
                <span>{activeTool.step1Label}</span>
              </p>
              <CommandBlock
                code={activeTool.installCmd}
                copyLabel={c.copyBtn}
                copiedLabel={c.copiedBtn}
                copiedToast={c.copied}
                copyFailedToast={c.copyFailed}
              />
            </div>

            <div className="space-y-2">
              <p className="flex items-start gap-2 text-[13.5px] leading-relaxed text-ink-secondary">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-[12px] text-muted-foreground">
                  2
                </span>
                <span>
                  {activeTool.step2Prefix}
                  <strong className="font-medium text-foreground">
                    {activeTool.promptExample}
                  </strong>
                  {activeTool.step2Suffix}
                </span>
              </p>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-[13px] text-muted-foreground">{activeTool.altLabel}</p>
              <CommandBlock
                code={activeTool.altCmd}
                prefix={activeTool.altCmd.startsWith("{") ? null : "$"}
                copyLabel={c.copyBtn}
                copiedLabel={c.copiedBtn}
                copiedToast={c.copied}
                copyFailedToast={c.copyFailed}
              />
            </div>
          </div>
        </section>

        {/* 3. What your agent can do */}
        <section aria-labelledby="can-do-heading" className="border-t border-border pt-12">
          <h2
            id="can-do-heading"
            className="text-[20px] font-medium tracking-[-0.02em] text-foreground"
          >
            {c.canDoTitle}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {c.canDoCards.map((card) => (
              <div
                key={card.title}
                className="flex flex-col justify-between rounded-2xl bg-secondary p-5"
              >
                <div>
                  <h3 className="text-[15px] font-medium text-foreground">{card.title}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-ink-secondary">
                    {card.body}
                  </p>
                </div>
                <p className="mt-4 border-t border-border pt-3 text-[13px] text-foreground">
                  {card.prompt}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 4. More ways to connect (MCP + CLI) */}
        <section aria-labelledby="more-ways-heading" className="border-t border-border pt-12">
          <h2
            id="more-ways-heading"
            className="text-[20px] font-medium tracking-[-0.02em] text-foreground"
          >
            {c.moreWaysTitle}
          </h2>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* MCP */}
            <div className="space-y-4 rounded-2xl border border-border p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-medium text-foreground">{c.mcpCard.title}</h3>
                <a
                  href={`${REPOSITORY}/tree/main/packages/mcp-server`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
                >
                  <span>{c.mcpCard.docsLabel}</span>
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              </div>
              <p className="text-[13px] leading-relaxed text-ink-secondary">{c.mcpCard.desc}</p>
              <ul className="divide-y divide-border border-y border-border">
                {c.mcpCard.tools.map((tool) => (
                  <li key={tool.name} className="py-2.5 text-[13px]">
                    <div className="font-mono text-[12.5px] font-medium text-foreground">
                      {tool.name}
                    </div>
                    <div className="mt-0.5 text-[12.5px] text-muted-foreground">{tool.desc}</div>
                  </li>
                ))}
              </ul>
            </div>

            {/* CLI */}
            <div className="space-y-4 rounded-2xl border border-border p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-medium text-foreground">{c.cliCard.title}</h3>
                <a
                  href={`${REPOSITORY}/tree/main/packages/cli`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-muted-foreground hover:text-foreground"
                >
                  <span>{c.cliCard.docsLabel}</span>
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
              </div>
              <p className="text-[13px] leading-relaxed text-ink-secondary">{c.cliCard.desc}</p>
              <div className="space-y-2.5">
                {c.cliCard.cmds.map((cmd) => (
                  <CommandBlock
                    key={cmd}
                    code={cmd}
                    copyLabel={c.copyBtn}
                    copiedLabel={c.copiedBtn}
                    copiedToast={c.copied}
                    copyFailedToast={c.copyFailed}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. For LLMs and crawlers */}
        <section aria-labelledby="llms-heading" className="border-t border-border pt-12">
          <h2
            id="llms-heading"
            className="text-[18px] font-medium tracking-[-0.02em] text-foreground"
          >
            {c.llmsTitle}
          </h2>
          <ul className="mt-4 max-w-2xl divide-y divide-border border-y border-border">
            {c.llmsLinks.map((item) => (
              <li
                key={item.path}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-[13.5px]"
              >
                <a
                  href={item.path}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[13px] font-medium text-foreground hover:underline"
                >
                  <span>{item.path}</span>
                  <ArrowUpRight size={12} aria-hidden="true" />
                </a>
                <span className="text-[13px] text-muted-foreground">{item.desc}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* 6. No Node.js? Manual install */}
        <section className="border-t border-border pt-8">
          <button
            type="button"
            aria-expanded={manualOpen}
            onClick={() => setManualOpen((prev) => !prev)}
            className="flex w-full max-w-3xl items-center justify-between gap-3 py-2 text-left text-[15px] font-medium text-foreground transition-opacity hover:opacity-80"
          >
            <span>{c.manualTitle}</span>
            <ChevronDown
              size={16}
              className={cn(
                "shrink-0 text-muted-foreground transition-transform duration-200",
                manualOpen && "rotate-180",
              )}
            />
          </button>

          {manualOpen && (
            <div className="mt-4 max-w-3xl space-y-4">
              <p className="text-[13.5px] leading-relaxed text-ink-secondary">{c.manualSub}</p>
              <div className="space-y-3">
                {c.manualItems.map((item) => (
                  <div key={item.label} className="space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground">
                      <AgentToolIcon tool={item.tool} size={13} />
                      <span>{item.label}</span>
                    </p>
                    <CommandBlock
                      code={item.cmd}
                      copyLabel={c.copyBtn}
                      copiedLabel={c.copiedBtn}
                      copiedToast={c.copied}
                      copyFailedToast={c.copyFailed}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Footer CTA */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-10">
          <p className="text-[14px] text-ink-secondary">{c.footerCta}</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={href("/lint")}
              className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background transition-opacity hover:opacity-85"
            >
              <span>{c.openWorkbench}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
            <a
              href={REPOSITORY}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-4 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              <span>{c.viewGithub}</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </section>
      </div>
    </article>
  );
}
