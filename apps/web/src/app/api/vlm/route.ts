import { NextResponse } from "next/server";

export const runtime = "nodejs";

function isAllowedEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    // Block cloud metadata / link-local endpoints while allowing localhost (e.g. Ollama)
    if (host === "169.254.169.254" || host.startsWith("169.254.")) return false;
    if (parsed.protocol === "http:" && host !== "localhost" && host !== "127.0.0.1") {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Stateless CORS-proof relay for BYOK OpenAI-compatible VLM endpoints.
 * User API keys are forwarded only in-memory for the active request and are never logged or stored.
 */
export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as {
      endpoint?: string;
      apiKey?: string;
      body?: unknown;
    };

    const endpoint = typeof payload.endpoint === "string" ? payload.endpoint.trim() : "";
    if (!endpoint || !isAllowedEndpoint(endpoint)) {
      return NextResponse.json(
        { error: "Invalid or unsupported VLM endpoint URL." },
        { status: 400 },
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (typeof payload.apiKey === "string" && payload.apiKey.trim()) {
      headers.Authorization = `Bearer ${payload.apiKey.trim()}`;
    }

    const upstream = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload.body ?? {}),
    });

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "VLM proxy request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
