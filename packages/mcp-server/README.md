# @skulint/mcp-server

Standard stdio **Model Context Protocol (MCP)** server for local, zero-upload e-commerce product image compliance and AI drift QA across **Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy**.

## Exposed Tools

1. `lint_ecommerce_image` — Audits a local image file or Base64 payload against selected marketplaces and slot (`main` / `secondary`), returning a structured `ImageAuditReport` JSON.
2. `inject_ai_disclosure_metadata` — Losslessly injects Amazon `contains-synthetic-performer` XMP and/or IPTC `compositeSynthetic` metadata into JPEG/PNG files and writes a verifiable SHA-256 compliance receipt JSON.
3. `compare_ai_drift` — Compares an original real product photograph against an AI-generated render locally, computing CIEDE2000 color drift ($\Delta E_{00}$), structural similarity, and subject fill-ratio delta.

## Quick Configuration (Cursor / Claude Desktop / Claude Code / Antigravity)

```json
{
  "mcpServers": {
    "skulint": {
      "command": "npx",
      "args": ["-y", "@skulint/mcp-server"]
    }
  }
}
```

Or run directly from a local clone after `pnpm build`:

```json
{
  "mcpServers": {
    "skulint": {
      "command": "node",
      "args": ["/absolute/path/to/listing-lint/packages/mcp-server/dist/index.js"]
    }
  }
}
```

## License

MIT — [SKULint on GitHub](https://github.com/shixuanaa11/SKU-Lint)
