"use client";

import { useState } from "react";
import {
  injectDisclosureMetadata,
  receiptAuditSnapshot,
  type ImageAuditReport,
} from "@skulint/core";
import { Check, Download } from "lucide-react";
import { toast } from "sonner";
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
  const copy = UI_COPY[locale].metadata;
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof injectDisclosureMetadata>
  > | null>(null);
  const supported = ["png", "jpeg"].includes(report.dimensions.format);

  return (
    <>
      <Button
        variant="secondary"
        size="xs"
        disabled={!supported}
        onClick={() => {
          setOpen(true);
          setConfirmed(false);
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
        <div className="my-5 flex items-start gap-3">
          <Checkbox
            id="confirm-ai"
            checked={confirmed}
            onCheckedChange={(value) => setConfirmed(value === true)}
            disabled={working || !!result}
          />
          <Label htmlFor="confirm-ai" className="text-[13px] leading-relaxed">
            {copy.confirmLabel}
          </Label>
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
          </div>
        ) : (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={!confirmed || working}
            onClick={async () => {
              setWorking(true);
              try {
                setResult(
                  await injectDisclosureMetadata({
                    bytes: new Uint8Array(await file.arrayBuffer()),
                    fileName: file.name,
                    format: report.dimensions.format,
                    options: {
                      amazonSyntheticPerformer: true,
                      digitalSourceType: "compositeSynthetic",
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
