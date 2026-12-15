"use client";

import { useState } from "react";
import {
  injectDisclosureMetadata,
  receiptAuditSnapshot,
  type ImageAuditReport,
} from "@skulint/core";
import { ArrowUpRight, Check, Download } from "lucide-react";
import { toast } from "sonner";
import { REPOSITORY } from "@/components/brand/site-chrome";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { DialogContent } from "@/components/ui/dialog";
import { downloadBlob, downloadText, stemOf } from "@/lib/download";
import { useI18n } from "@/lib/i18n/provider";
import { UI_COPY } from "@/lib/i18n/ui";

export function MetadataFix({
  file,
  report,
}: {
  file: File;
  report: ImageAuditReport;
}) {
  const { locale } = useI18n();
  const zh = locale === "zh";
  const copy = UI_COPY[locale].metadata;
  const [open, setOpen] = useState(false);
  const [syntheticPerformer, setSyntheticPerformer] = useState(true);
  const [syntheticBg, setSyntheticBg] = useState(true);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof injectDisclosureMetadata>
  > | null>(null);
  const supported = ["png", "jpeg"].includes(report.dimensions.format);
  const canWrite = syntheticPerformer || syntheticBg;

  return (
    <>
      <Button
        variant="secondary"
        size="xs"
        disabled={!supported}
        onClick={() => {
          setOpen(true);
          setSyntheticPerformer(true);
          setSyntheticBg(true);
          setResult(null);
        }}
      >
        {copy.button}
      </Button>
      <DialogContent
        open={open}
        onOpenChange={setOpen}
        title={copy.title}
        description={copy.description}
      >
        <p className="text-[14px] leading-relaxed text-ink-secondary">{copy.body}</p>
        <div className="my-5 space-y-3">
          <div className="flex items-start gap-3">
            <Checkbox
              id="confirm-ai-performer"
              checked={syntheticPerformer}
              onCheckedChange={(value) => setSyntheticPerformer(value === true)}
              disabled={working || !!result}
            />
            <Label htmlFor="confirm-ai-performer" className="text-[13px] leading-relaxed">
              {copy.confirmLabel}
              <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                (Amazon XMP)
              </span>
            </Label>
          </div>
          <div className="flex items-start gap-3">
            <Checkbox
              id="confirm-ai-bg"
              checked={syntheticBg}
              onCheckedChange={(value) => setSyntheticBg(value === true)}
              disabled={working || !!result}
            />
            <Label htmlFor="confirm-ai-bg" className="text-[13px] leading-relaxed">
              {zh
                ? "此图片包含 AI 合成背景或生成式场景元素。"
                : "This image uses an AI-synthesized background or composite scene."}
              <span className="ml-1.5 font-mono text-[11px] text-muted-foreground">
                (IPTC compositeSynthetic)
              </span>
            </Label>
          </div>
        </div>
        {result ? (
          <div className="space-y-3">
            <p role="status" className="flex items-center gap-2 text-[13px] text-success">
              <Check size={15} /> {copy.verified}
            </p>
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() =>
                downloadBlob(
                  new Uint8Array(result.bytes),
                  `${stemOf(file.name)}.disclosed.${report.dimensions.format === "jpeg" ? "jpg" : "png"}`,
                  file.type,
                )
              }
            >
              <Download size={15} /> {copy.downloadImage}
            </Button>
            <Button
              variant="outline"
              className="w-full rounded-full"
              onClick={() =>
                downloadText(
                  JSON.stringify(result.receipt, null, 2),
                  `${stemOf(file.name)}.receipt.json`,
                )
              }
            >
              {copy.downloadReceipt}
            </Button>
            <p className="pt-1 text-center text-[12px] text-muted-foreground">
              <a
                href={REPOSITORY}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline-offset-4 hover:text-foreground hover:underline"
              >
                {zh ? "开源免费 · 欢迎在 GitHub 点个 Star 支持" : "Open-source & free · Star SKULint on GitHub"}
                <ArrowUpRight size={12} />
              </a>
            </p>
          </div>
        ) : (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={!canWrite || working}
            onClick={async () => {
              setWorking(true);
              try {
                setResult(
                  await injectDisclosureMetadata({
                    bytes: new Uint8Array(await file.arrayBuffer()),
                    fileName: file.name,
                    format: report.dimensions.format,
                    options: {
                      amazonSyntheticPerformer: syntheticPerformer,
                      digitalSourceType: syntheticBg ? "compositeSynthetic" : undefined,
                    },
                    auditSnapshot: receiptAuditSnapshot(report),
                  }),
                );
                toast.success(copy.successToast);
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : copy.errorToast,
                );
              } finally {
                setWorking(false);
              }
            }}
          >
            {working ? copy.writing : copy.write}
          </Button>
        )}
      </DialogContent>
    </>
  );
}
