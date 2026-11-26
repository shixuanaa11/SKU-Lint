"use client";

import * as React from "react";
import {
  Check,
  CheckCircle,
  DownloadSimple,
  FileText,
  ShieldCheck,
} from "@phosphor-icons/react";
import {
  createReceiptFileName,
  injectDisclosureMetadata,
  receiptAuditSnapshot,
  type DisclosureOptions,
} from "@skulint/core";
import { Button } from "@/components/ui/button";
import { DialogContent } from "@/components/ui/dialog";
import { downloadBlob, downloadText, extensionOf, stemOf } from "@/lib/download";
import { cn } from "@/lib/utils";
import type { StageEntry } from "./stage";

type InjectResult = Awaited<ReturnType<typeof injectDisclosureMetadata>>;

export function DisclosureDialog({
  open,
  onOpenChange,
  entry,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: StageEntry | null;
}) {
  const [amazon, setAmazon] = React.useState(false);
  const [useDigitalSource, setUseDigitalSource] = React.useState(false);
  const [sourceType, setSourceType] = React.useState<
    "compositeSynthetic" | "trainedAlgorithmicMedia"
  >("compositeSynthetic");
  const [working, setWorking] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<InjectResult | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setAmazon(false);
    setUseDigitalSource(false);
    setSourceType("compositeSynthetic");
    setWorking(false);
    setError(null);
    setResult(null);
  }, [open]);

  const format = entry?.report?.dimensions.format;
  const supported = format === "jpeg" || format === "png";
  const canWrite = supported && (amazon || useDigitalSource) && Boolean(entry) && !working;

  const handleWrite = async () => {
    if (!entry || !canWrite) return;
    setWorking(true);
    setError(null);
    try {
      const bytes = new Uint8Array(await entry.file.arrayBuffer());
      const options: DisclosureOptions = {
        amazonSyntheticPerformer: amazon,
        digitalSourceType: useDigitalSource ? sourceType : undefined,
      };
      const injected = await injectDisclosureMetadata({
        bytes,
        fileName: entry.name,
        format: entry.report?.dimensions.format ?? "unknown",
        options,
        auditSnapshot: entry.report ? receiptAuditSnapshot(entry.report) : undefined,
      });
      setResult(injected);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not write metadata");
    } finally {
      setWorking(false);
    }
  };

  const downloadImage = () => {
    if (!result || !entry) return;
    const extension = extensionOf(entry.name) || "png";
    const mime = extension === "jpg" || extension === "jpeg" ? "image/jpeg" : "image/png";
    downloadBlob(
      result.bytes as unknown as BlobPart,
      `${stemOf(entry.name)}.disclosed.${extension}`,
      mime,
    );
  };

  const downloadReceipt = () => {
    if (!result || !entry) return;
    downloadText(
      JSON.stringify(result.receipt, null, 2),
      createReceiptFileName(entry.name),
    );
  };

  return (
    <DialogContent
      open={open}
      onOpenChange={onOpenChange}
      title={result ? "Disclosure written" : "Write AI disclosure"}
      description={
        result
          ? "The original pixels were not re-encoded. Keep both files together."
          : "Patch XMP and IPTC fields into the original file without re-encoding a pixel."
      }
      footer={
        result ? (
          <>
            <Button variant="ghost" size="sm" onClick={downloadReceipt}>
              <FileText size={14} aria-hidden="true" />
              Receipt
            </Button>
            <Button variant="primary" size="sm" onClick={downloadImage}>
              <DownloadSimple size={14} aria-hidden="true" />
              Download image
            </Button>
          </>
        ) : (
          <>
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!canWrite}
              onClick={handleWrite}
            >
              {working ? "Writing metadata..." : "Write metadata"}
            </Button>
          </>
        )
      }
    >
      {result && entry ? (
        <div>
          <div className="flex items-center gap-2 text-success">
            <CheckCircle size={18} weight="fill" aria-hidden="true" />
            <p className="text-[13px] font-medium">Compliance receipt generated</p>
          </div>
          <dl className="mt-5 divide-y divide-line border-y border-line">
            <ResultRow label="Image">
              {stemOf(entry.name)}.disclosed.{extensionOf(entry.name)}
            </ResultRow>
            <ResultRow label="dc:subject">
              {result.receipt.disclosures.containsSyntheticPerformer
                ? "contains-synthetic-performer"
                : "unchanged"}
            </ResultRow>
            <ResultRow label="DigitalSourceType">
              {result.receipt.disclosures.digitalSourceType?.split("/").pop() ?? "unchanged"}
            </ResultRow>
            <ResultRow label="Original sha256">
              <span className="hash break-all">{result.receipt.file.sha256}</span>
            </ResultRow>
          </dl>
          <div className="mt-4 flex gap-2 rounded-md border border-line bg-panel p-3">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />
            <p className="text-[11px] leading-relaxed text-ink-muted">
              The receipt records the fields written, the timestamp and the
              original file hash. Upload it next to the image if a marketplace
              asks for proof.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <CheckOption
            checked={amazon}
            onChange={setAmazon}
            title="Photorealistic AI person"
            description="Adds contains-synthetic-performer to dc:subject. Amazon 2026 rule for synthetic performers."
          />

          <div
            className={cn(
              "rounded-md border p-3 transition-colors",
              useDigitalSource ? "border-accent/40 bg-accent-soft/40" : "border-line bg-panel",
            )}
          >
            <label className="flex cursor-pointer gap-3">
              <CheckBox checked={useDigitalSource} onChange={setUseDigitalSource} />
              <span>
                <span className="block text-[12.5px] font-medium text-ink">
                  Synthetic or composite scene
                </span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-muted">
                  Sets IPTC <span className="font-mono text-[10px]">DigitalSourceType</span> for
                  GMC and Shopify feeds.
                </span>
              </span>
            </label>

            {useDigitalSource ? (
              <div
                className="ml-7 mt-3 space-y-1.5 border-t border-line pt-3"
                role="radiogroup"
                aria-label="Digital source type"
              >
                {[
                  ["compositeSynthetic", "Composite synthetic"],
                  ["trainedAlgorithmicMedia", "Trained algorithmic media"],
                ].map(([value, label]) => (
                  <label
                    key={value}
                    className="flex cursor-pointer items-center gap-2 text-[11px] text-ink-secondary"
                  >
                    <input
                      type="radio"
                      name="digital-source-type"
                      value={value}
                      checked={sourceType === value}
                      onChange={() =>
                        setSourceType(value as "compositeSynthetic" | "trainedAlgorithmicMedia")
                      }
                      className="h-3.5 w-3.5 accent-[#5E6AD2]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            ) : null}
          </div>

          <div className="rounded-md border border-line bg-[#0A0B0C] p-3">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-ink-faint">
              Will be written
            </p>
            <pre className="mt-2 overflow-x-auto font-mono text-[10.5px] leading-[1.7] text-ink-secondary">
{amazon
  ? `<dc:subject>
  contains-synthetic-performer
</dc:subject>`
  : ""}
{useDigitalSource
  ? `<Iptc4xmpExt:DigitalSourceType>
  .../${sourceType}
</Iptc4xmpExt:DigitalSourceType>`
  : ""}
{!amazon && !useDigitalSource ? "Nothing selected yet." : ""}
            </pre>
          </div>

          {!supported ? (
            <p className="rounded-md border border-warning/25 bg-warning/10 px-3 py-2 text-[11px] text-warning">
              Metadata injection supports JPEG and PNG in this build. This file
              is {format?.toUpperCase() ?? "unsupported"}.
            </p>
          ) : (
            <p className="text-[10.5px] leading-relaxed text-ink-faint">
              Writing to {entry?.name}. The file is patched in this tab and never
              uploaded.
            </p>
          )}

          {error ? (
            <p role="alert" className="text-[11px] text-error">
              {error}
            </p>
          ) : null}
        </div>
      )}
    </DialogContent>
  );
}

function CheckOption({
  checked,
  onChange,
  title,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  title: string;
  description: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer gap-3 rounded-md border p-3 transition-colors",
        checked ? "border-accent/40 bg-accent-soft/40" : "border-line bg-panel",
      )}
    >
      <CheckBox checked={checked} onChange={onChange} />
      <span>
        <span className="block text-[12.5px] font-medium text-ink">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-muted">
          {description}
        </span>
      </span>
    </label>
  );
}

function CheckBox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <span className="relative mt-0.5 h-4 w-4 shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer absolute inset-0 h-4 w-4 cursor-pointer appearance-none rounded-[4px] border border-line-strong bg-raised checked:border-accent checked:bg-accent"
      />
      <Check
        size={10}
        weight="bold"
        className="pointer-events-none absolute left-[3px] top-[3px] text-white opacity-0 peer-checked:opacity-100"
        aria-hidden="true"
      />
    </span>
  );
}

function ResultRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="text-[11px] text-ink-muted">{label}</dt>
      <dd className="max-w-[64%] break-all text-right text-[11px] text-ink-secondary">
        {children}
      </dd>
    </div>
  );
}
