"use client";

import type {
  ImageAuditReport,
  PlatformId,
  SlotType,
} from "@skulint/core";
import {
  MAX_ANALYSIS_SIZE,
  type LintWorkerRequest,
  type LintWorkerResponse,
} from "./lint-worker-types";

export interface ClientAnalysisResult {
  report: ImageAuditReport;
  heatmap: ImageData;
  embedding: number[];
}

interface Pending {
  resolve: (value: ClientAnalysisResult) => void;
  reject: (reason: Error) => void;
}

export class LintWorkerClient {
  private worker: Worker;
  private pending = new Map<string, Pending>();

  constructor() {
    this.worker = new Worker(new URL("../workers/lint.worker.ts", import.meta.url), {
      type: "module",
    });

    this.worker.onmessage = (event: MessageEvent<LintWorkerResponse>) => {
      const response = event.data;
      const pending = this.pending.get(response.id);
      if (!pending) return;
      this.pending.delete(response.id);

      if (!response.ok) {
        pending.reject(new Error(response.error));
        return;
      }

      const { width, height, buffer } = response.heatmap;
      const data = new Uint8ClampedArray(buffer);
      pending.resolve({
        report: response.report,
        heatmap: new ImageData(data, width, height),
        embedding: response.embedding,
      });
    };

    this.worker.onerror = (event) => {
      const error = new Error(event.message || "The local analysis worker crashed");
      for (const pending of this.pending.values()) pending.reject(error);
      this.pending.clear();
    };
  }

  analyze(
    file: File,
    platforms: PlatformId[],
    slot: SlotType,
    batchCount: number,
  ): Promise<ClientAnalysisResult> {
    return file.arrayBuffer().then(
      (buffer) =>
        new Promise<ClientAnalysisResult>((resolve, reject) => {
          const id = crypto.randomUUID();
          this.pending.set(id, { resolve, reject });
          const request: LintWorkerRequest = {
            id,
            buffer,
            fileName: file.name,
            mimeType: file.type,
            platforms,
            slot,
            batchCount,
            maxAnalysisSize: MAX_ANALYSIS_SIZE,
          };
          this.worker.postMessage(request, [buffer]);
        }),
    );
  }

  dispose(): void {
    this.worker.terminate();
    for (const pending of this.pending.values()) {
      pending.reject(new Error("Worker disposed"));
    }
    this.pending.clear();
  }
}
