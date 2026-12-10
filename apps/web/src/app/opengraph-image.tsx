import { ImageResponse } from "next/og";

export const alt =
  "SKULint — Free Pre-Flight Compliance Checker & Auto-Fixer for E-Commerce Product Images";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PLATFORMS = [
  { name: "Amazon", color: "#FF9900" },
  { name: "TikTok Shop", color: "#FE2C55" },
  { name: "Walmart", color: "#0071DC" },
  { name: "Google Merchant", color: "#4285F4" },
  { name: "Etsy", color: "#F1641E" },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background:
            "radial-gradient(circle at 85% 15%, rgba(59,130,246,0.18), transparent 45%), radial-gradient(circle at 12% 90%, rgba(254,44,85,0.14), transparent 45%), #09090b",
          color: "#fafafa",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 700,
              }}
            >
              S
            </div>
            <span style={{ fontSize: "28px", fontWeight: 600, letterSpacing: "-0.02em" }}>
              SKULint
            </span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              borderRadius: "999px",
              border: "1px solid rgba(34,197,94,0.35)",
              background: "rgba(34,197,94,0.12)",
              padding: "8px 18px",
              fontSize: "18px",
              color: "#86efac",
            }}
          >
            100% Local · Open Source · Free
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "980px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Pre-Flight Compliance QA for E-Commerce Product Images
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.4,
              color: "#a1a1aa",
            }}
          >
            Catch RGB 254 off-white backgrounds, 85% fill & margin violations, cutout halos, AI
            color drift (ΔE00), and missing XMP disclosure before marketplace review.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "12px" }}>
            {PLATFORMS.map((p) => (
              <div
                key={p.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  borderRadius: "999px",
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "rgba(255,255,255,0.05)",
                  padding: "8px 16px",
                  fontSize: "17px",
                  color: "#e4e4e7",
                }}
              >
                <div
                  style={{
                    width: "9px",
                    height: "9px",
                    borderRadius: "999px",
                    background: p.color,
                  }}
                />
                <span>{p.name}</span>
              </div>
            ))}
          </div>
          <span style={{ fontSize: "18px", color: "#71717a" }}>sku-lint.vercel.app</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
