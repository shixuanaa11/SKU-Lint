"use client";

import { useEffect, useState } from "react";
import { BYOK_PROVIDER_PRESETS, type BYOKConfig } from "@skulint/core";
import { KeyRound, LockKeyhole, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DEFAULT_BYOK_CONFIG,
  clearByokConfig,
  isByokReady,
  saveByokConfig,
} from "@/lib/byok";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils";

const PROVIDERS: Array<BYOKConfig["provider"]> = [
  "gemini",
  "openai",
  "deepseek",
  "openrouter",
  "ollama",
  "custom",
];

export function ByokDrawer({
  config,
  onChange,
  open,
  onOpenChange,
}: {
  config: BYOKConfig;
  onChange: (next: BYOKConfig) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { locale } = useI18n();
  const zh = locale === "zh";
  const [draft, setDraft] = useState<BYOKConfig>(config);

  useEffect(() => {
    setDraft(config);
  }, [config, open]);

  const ready = isByokReady(config);
  const preset = BYOK_PROVIDER_PRESETS[draft.provider];

  const handleSelectProvider = (provider: BYOKConfig["provider"]) => {
    const nextPreset = BYOK_PROVIDER_PRESETS[provider];
    setDraft((prev) => ({
      ...prev,
      provider,
      baseUrl: nextPreset.baseUrl || prev.baseUrl,
      model: nextPreset.defaultModel || prev.model,
    }));
  };

  const handleSave = () => {
    const saved = saveByokConfig(draft);
    onChange(draft);
    onOpenChange(false);
    if (saved) {
      toast.success(zh ? "BYOK 配置已保存到本机浏览器" : "BYOK settings saved to this browser");
    } else {
      toast.info(zh ? "仅在当前会话生效（本地存储不可用）" : "Applied for this session only");
    }
  };

  const handleClear = () => {
    clearByokConfig();
    setDraft(DEFAULT_BYOK_CONFIG);
    onChange(DEFAULT_BYOK_CONFIG);
    toast.success(zh ? "已清除本地 API Key" : "Local API key cleared");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          className="h-8 rounded-full px-3 text-[13px]"
          aria-label={zh ? "配置 AI 识图模型 Key" : "Configure AI Vision Model Key"}
        >
          <span
            aria-hidden="true"
            className={cn(
              "h-2 w-2 rounded-full",
              ready ? "bg-success" : "bg-muted-foreground/40",
            )}
          />
          <KeyRound size={13} strokeWidth={1.6} />
          <span>{zh ? "AI 识图 Key" : "AI Vision Key"}</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="text-[16px] font-medium">
            {zh ? "配置自有 AI 识图 Key" : "Connect Your Own AI Vision Key"}
          </SheetTitle>
          <SheetDescription className="text-[13px] leading-relaxed">
            {zh
              ? "基础白底/尺寸检测完全免费且无需配置。填入你自己的大模型 API Key 后，可解锁「AI 查促销字/水印/假人模特/道具」以及「包装文字防乱码核对」。"
              : "Pixel & metadata checks are free with no key needed. Add your own vision API key to unlock promotional text, watermark, mannequin, prop checks, and packaging text diff."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-5 px-4 py-2">
          <div>
            <Label className="text-[12px] text-muted-foreground">
              {zh ? "模型服务商" : "Provider"}
            </Label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PROVIDERS.map((provider) => {
                const active = draft.provider === provider;
                return (
                  <button
                    key={provider}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectProvider(provider)}
                    className={cn(
                      "h-8 rounded-full px-3 text-[12px] transition-colors",
                      active
                        ? "bg-primary font-medium text-primary-foreground"
                        : "bg-secondary text-ink-secondary hover:bg-accent hover:text-foreground",
                    )}
                  >
                    {BYOK_PROVIDER_PRESETS[provider].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="byok-base-url" className="text-[12px] text-muted-foreground">
              {zh ? "API Base URL (OpenAI 兼容)" : "API Base URL (OpenAI-compatible)"}
            </Label>
            <Input
              id="byok-base-url"
              value={draft.baseUrl}
              onChange={(e) => setDraft((prev) => ({ ...prev, baseUrl: e.target.value }))}
              placeholder="https://api.openai.com/v1"
              className="font-mono text-[13px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="byok-model" className="text-[12px] text-muted-foreground">
              {zh ? "视觉模型名称" : "Vision Model"}
            </Label>
            <Input
              id="byok-model"
              value={draft.model}
              onChange={(e) => setDraft((prev) => ({ ...prev, model: e.target.value }))}
              placeholder={preset.defaultModel || "gpt-4o-mini"}
              className="font-mono text-[13px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="byok-api-key" className="text-[12px] text-muted-foreground">
              {zh ? "API Key" : "API Key"}
              {!preset.requiresKey && (
                <span className="ml-1.5 text-muted-foreground/70">
                  ({zh ? "本地 Ollama 可留空" : "optional for local Ollama"})
                </span>
              )}
            </Label>
            <Input
              id="byok-api-key"
              type="password"
              autoComplete="off"
              value={draft.apiKey}
              onChange={(e) => setDraft((prev) => ({ ...prev, apiKey: e.target.value }))}
              placeholder={preset.requiresKey ? "sk-..." : "ollama"}
              className="font-mono text-[13px]"
            />
          </div>

          <div className="rounded-xl bg-secondary p-3.5 text-[12px] leading-relaxed text-ink-secondary">
            <p className="flex items-center gap-1.5 font-medium text-foreground">
              <LockKeyhole size={13} />
              {zh ? "浏览器直连 · 零中转服务器" : "Direct Browser Fetch · Zero Proxy"}
            </p>
            <p className="mt-1">
              {zh
                ? "API Key 仅保存在当前浏览器的 localStorage 中。点击运行 L3 时，图片会先在本地缩放为 1024px JPEG，优先直连你填写的模型端点；仅在遇到浏览器 CORS 限制时通过无状态内存接口转发，绝不记录或存储 Key 与图片。"
                : "Your API key stays strictly in browser localStorage. When you click Run L3 Audit, images are resized locally to 1024px JPEG and sent directly to your provider (falling back to a stateless, zero-log CORS relay only if blocked by the browser)."}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <Button variant="primary" className="flex-1 rounded-full" onClick={handleSave}>
              {zh ? "保存配置" : "Save settings"}
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={zh ? "清除 API Key" : "Clear API key"}
              onClick={handleClear}
              className="rounded-full"
            >
              <Trash2 size={15} />
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
