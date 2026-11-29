"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REPOSITORY } from "@/components/brand/site-chrome";
import { downloadText } from "@/lib/download";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";

const INTEREST_KEY = "skulint.pro.interest";

export function ProModal({
  open,
  onOpenChange,
  contextNote,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contextNote?: string;
}) {
  const { locale } = useI18n();
  const copy = UI_COPY[locale].pro;
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!email.trim()) return;
    const payload = {
      email: email.trim(),
      context: contextNote ?? "pro-beta-early-bird",
      savedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(INTEREST_KEY, JSON.stringify(payload));
      setSaved(true);
      toast.success(copy.saved);
    } catch {
      toast.error(copy.storageErr);
    }
  };

  return (
    <DialogContent
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setSaved(false);
      }}
      title={copy.title}
      description={copy.description}
    >
      <div className="space-y-4">
        <p className="text-[14px] leading-relaxed text-ink-secondary">{copy.body}</p>
        <p className="rounded-xl bg-secondary p-3 text-[12px] leading-relaxed text-muted-foreground">
          {copy.note}
        </p>

        <div className="space-y-2">
          <Label htmlFor="pro-interest-email" className="text-[12px] text-muted-foreground">
            {copy.emailLabel}
          </Label>
          <Input
            id="pro-interest-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ops@yourbrand.com"
          />
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={!email.trim()}
            onClick={handleSave}
          >
            {saved ? <Check size={15} /> : null}
            {saved ? copy.saved : copy.save}
          </Button>

          {saved && (
            <Button
              variant="outline"
              className="w-full rounded-full"
              onClick={() =>
                downloadText(
                  JSON.stringify(
                    {
                      product: "SKULint Pro Beta",
                      email: email.trim(),
                      context: contextNote ?? "early-bird",
                      createdAt: new Date().toISOString(),
                    },
                    null,
                    2,
                  ),
                  "skulint-pro-interest.json",
                )
              }
            >
              <Download size={14} />
              {copy.downloadNote}
            </Button>
          )}

          <Button asChild variant="ghost" className="w-full rounded-full">
            <a href={REPOSITORY} target="_blank" rel="noreferrer">
              {copy.followDev}
              <ArrowUpRight size={14} />
            </a>
          </Button>
        </div>
      </div>
    </DialogContent>
  );
}
