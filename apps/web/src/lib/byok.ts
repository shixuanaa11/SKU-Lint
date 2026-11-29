"use client";

import { BYOK_PROVIDER_PRESETS, type BYOKConfig } from "@skulint/core";

const STORAGE_KEY = "skulint.byok.v1";

export const DEFAULT_BYOK_CONFIG: BYOKConfig = {
  provider: "gemini",
  baseUrl: BYOK_PROVIDER_PRESETS.gemini.baseUrl,
  apiKey: "",
  model: BYOK_PROVIDER_PRESETS.gemini.defaultModel,
};

export function loadByokConfig(): BYOKConfig {
  if (typeof window === "undefined") return DEFAULT_BYOK_CONFIG;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BYOK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BYOKConfig>;
    const provider =
      parsed.provider && parsed.provider in BYOK_PROVIDER_PRESETS
        ? parsed.provider
        : DEFAULT_BYOK_CONFIG.provider;
    const preset = BYOK_PROVIDER_PRESETS[provider];
    return {
      provider,
      baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : preset.baseUrl,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
      model: typeof parsed.model === "string" ? parsed.model : preset.defaultModel,
    };
  } catch {
    return DEFAULT_BYOK_CONFIG;
  }
}

export function saveByokConfig(config: BYOKConfig): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function clearByokConfig(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* Ignore storage errors */
  }
}

export function isByokReady(config: BYOKConfig): boolean {
  const preset = BYOK_PROVIDER_PRESETS[config.provider];
  if (!config.baseUrl.trim() || !config.model.trim()) return false;
  if (preset.requiresKey && !config.apiKey.trim()) return false;
  return true;
}

/**
 * Fetch wrapper that tries direct browser-to-provider first, and seamlessly
 * falls back to the local Next.js `/api/vlm` stateless relay if blocked by CORS.
 */
export function createCorsResilientFetch(apiKey: string): typeof fetch {
  return async (input, init) => {
    try {
      return await fetch(input, init);
    } catch {
      const endpoint = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      const rawBody = typeof init?.body === "string" ? init.body : "{}";
      let parsedBody: unknown = {};
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        parsedBody = {};
      }
      return fetch("/api/vlm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint,
          apiKey,
          body: parsedBody,
        }),
      });
    }
  };
}

/**
 * Downscales a local image File to max 1024px JPEG (q=0.8) in-browser before
 * sending directly to the user's BYOK vision endpoint.
 */
export async function resizeFileToJpegDataUrl(
  file: File,
  maxSize = 1024,
  quality = 0.8,
): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    bitmap.close();
  }
}
