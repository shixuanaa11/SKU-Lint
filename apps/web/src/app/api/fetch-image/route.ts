import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_BYTES = 20 * 1024 * 1024;
const ALLOWED_MIME = /^image\/(jpeg|png|webp|gif|avif)/i;

function isSafeImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const targetUrl = typeof body.url === "string" ? body.url.trim() : "";

    if (!targetUrl || !isSafeImageUrl(targetUrl)) {
      return NextResponse.json(
        { error: "Please provide a valid public http(s) image URL." },
        { status: 400 },
      );
    }

    const upstream = await fetch(targetUrl, {
      redirect: "follow",
      headers: {
        Accept: "image/*,*/*;q=0.8",
        "User-Agent": "SKULint/0.1 (+https://github.com/shixuanaa11/SKULint)",
      },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Failed to fetch image (${upstream.status}).` },
        { status: 502 },
      );
    }

    const contentType = upstream.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    if (!ALLOWED_MIME.test(contentType)) {
      return NextResponse.json(
        { error: `URL did not return a supported image (got ${contentType || "unknown"}).` },
        { status: 415 },
      );
    }

    const lengthHeader = Number(upstream.headers.get("content-length") ?? "0");
    if (lengthHeader > MAX_BYTES) {
      return NextResponse.json(
        { error: "Remote image exceeds the 20 MB limit." },
        { status: 413 },
      );
    }

    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_BYTES) {
      return NextResponse.json(
        { error: "Remote image is empty or exceeds the 20 MB limit." },
        { status: 413 },
      );
    }

    const urlObj = new URL(targetUrl);
    const rawName = urlObj.pathname.split("/").pop() || "remote-product";
    const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);

    return new NextResponse(new Uint8Array(arrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-SKULint-File-Name": safeName,
      },
    });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Failed to fetch remote image.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
