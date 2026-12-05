"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, Mail, MessageSquare, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogContent } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";

export const REPO_URL = "https://github.com/shixuanaa11/SKU-Lint";
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "ax910178@gmail.com";
const CONTACT_WECHAT = process.env.NEXT_PUBLIC_CONTACT_WECHAT || "";

export function CustomWorkflowModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { locale } = useI18n();
  const copy = UI_COPY[locale].customHook;
  const [copiedField, setCopiedField] = useState<"email" | "wechat" | null>(null);

  const issueTitle = encodeURIComponent(copy.issueTitle);
  const issueBody = encodeURIComponent(copy.issueBody);
  const issueUrl = `${REPO_URL}/issues/new?title=${issueTitle}&body=${issueBody}`;
  const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${issueTitle}&body=${issueBody}`;

  async function copyText(value: string, field: "email" | "wechat") {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(field === "wechat" ? copy.copiedWechat : copy.copiedEmail);
      window.setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error(copy.copyErr);
    }
  }

  return (
    <DialogContent
      open={open}
      onOpenChange={onOpenChange}
      title={copy.title}
      description={copy.description}
    >
      <div className="space-y-4">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1 text-[12px] font-medium text-foreground">
          <Sparkles size={13} />
          <span>{copy.badge}</span>
        </div>

        <p className="text-[13.5px] leading-relaxed text-ink-secondary">{copy.body}</p>

        <ul className="space-y-2 rounded-xl border border-border/80 bg-secondary/40 p-3.5 text-[13px] text-foreground">
          {copy.scenarios.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/60" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="space-y-2 pt-1">
          {CONTACT_WECHAT ? (
            <Button
              variant="primary"
              size="lg"
              className="w-full justify-between"
              onClick={() => copyText(CONTACT_WECHAT, "wechat")}
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquare size={15} />
                {copy.wechatCta}: {CONTACT_WECHAT}
              </span>
              {copiedField === "wechat" ? <Check size={15} /> : <Copy size={14} />}
            </Button>
          ) : null}

          <Button
            asChild
            variant={CONTACT_WECHAT ? "outline" : "primary"}
            size="lg"
            className="w-full"
          >
            <a href={mailtoUrl}>
              <Mail size={15} />
              {copy.emailCta}
            </a>
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="w-full rounded-full text-[13px]"
              onClick={() => copyText(CONTACT_EMAIL, "email")}
            >
              {copiedField === "email" ? <Check size={14} /> : <Copy size={14} />}
              {copiedField === "email" ? copy.copiedShort : copy.copyEmailBtn}
            </Button>

            <Button asChild variant="outline" className="w-full rounded-full text-[13px]">
              <a href={issueUrl} target="_blank" rel="noreferrer">
                {copy.githubCta}
                <ArrowUpRight size={14} />
              </a>
            </Button>
          </div>
        </div>

        <p className="text-center text-[11.5px] text-muted-foreground">{copy.footnote}</p>
      </div>
    </DialogContent>
  );
}
