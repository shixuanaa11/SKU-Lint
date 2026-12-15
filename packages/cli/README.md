# @skulint/cli

Local, zero-upload pre-flight compliance linter for e-commerce product images across **Amazon, TikTok Shop, Walmart, Google Merchant Center (GMC), and Etsy**.

## Usage

```bash
# Lint a single image or an entire SKU folder across all 5 marketplaces
npx @skulint/cli ./sku-folder --platform amazon,tiktok_shop,walmart,gmc,etsy

# Fail CI pipelines on warnings as well as errors, and write a JSON report
npx @skulint/cli ./sku-folder --fail-on-warning --report ./audit.json

# Losslessly inject Amazon XMP / IPTC AI disclosure tags + SHA-256 receipt
npx @skulint/cli inject ./hero.jpg --synthetic-performer --digital-source compositeSynthetic

# Compare an original real product photo against an AI-generated render (CIEDE2000 ΔE00)
npx @skulint/cli drift ./real.jpg ./ai-render.png --max-delta-e 10
```

## License

MIT — [SKULint on GitHub](https://github.com/shixuanaa11/SKU-Lint)
