/**
 * Shared worker protocol types. Kept free of DOM execution so both the client
 * module and the worker can import them.
 */
import type {
  ImageAuditReport,
  PlatformId,
  SlotType,
} from "@skulint/core";

export const MAX_ANALYSIS_SIZE = 1024;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_FILES = 20;

export interface LintWorkerRequest {
  id: string;
  buffer: ArrayBuffer;
  fileName: string;
  mimeType: string;
  platforms: PlatformId[];
  slot: SlotType;
  batchCount: number;
  maxAnalysisSize: number;
}

export interface SerializedHeatmap {
  width: number;
  height: number;
  buffer: ArrayBuffer;
}

export type LintWorkerResponse =
  | {
      id: string;
      ok: true;
      report: ImageAuditReport;
      heatmap: SerializedHeatmap;
      embedding: number[];
    }
  | { id: string; ok: false; error: string };
