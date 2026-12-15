# SKULint 5-Marketplace Rule Reference (2026)

| Platform | Rule ID | Slot | Threshold / Requirement | Severity |
| :--- | :--- | :--- | :--- | :--- |
| **Amazon** | `px_pure_white` | `main` | Connected background non-`RGB(255,255,255)` ratio `<= 0.5%` | `error` |
| **Amazon** | `px_fill_ratio` | `main` | Subject bounding box longest side `>= 85%` | `warning` |
| **Amazon** | `px_edge_touch` | `main` | 0 non-white pixels on outermost 1px frame | `error` |
| **Amazon** | `px_cutout_halo` | `main` | Low-saturation grey fringe inside cutout `<= 8%` | `warning` |
| **Amazon** | `fmt_resolution` | `main`, `secondary` | `< 500px` error, `< 1000px` warning, `< 1600px` info | `error` / `warning` / `info` |
| **Amazon** | `fmt_colorspace` | `main`, `secondary` | Must be `sRGB` (disallows `CMYK`) | `error` |
| **Amazon** | `fmt_filename` | `main`, `secondary` | Batch mode (`>= 2` files): `ASIN.VARIANT.ext` (e.g. `B08N5WRWNW.MAIN.jpg`) | `info` |
| **TikTok Shop** | `px_pure_white` | `main` | Connected background non-`RGB(255,255,255)` ratio `<= 0.5%` | `error` |
| **TikTok Shop** | `fmt_resolution` | `main` | `< 600px` (US) error, `< 800px` (UK) warning | `error` / `warning` |
| **TikTok Shop** | `fmt_aspect_ratio` | `main` | `1:1` square (`±2%` tolerance) | `warning` |
| **TikTok Shop** | `fmt_filesize` | `main`, `secondary` | `<= 5 MB` | `error` |
| **TikTok Shop** | `set_completeness` | `main` | `>= 5` images per SKU (avoids Fair traffic tier lock) | `error` |
| **Walmart** | `px_pure_white` | `main` | Connected background non-`RGB(255,255,255)` ratio `<= 0.5%` | `error` |
| **Walmart** | `px_edge_touch` | `main` | 0 non-white pixels inside outer `2.5%` safe margin | `error` |
| **Walmart** | `px_cutout_halo` | `main` | Low-saturation grey fringe inside cutout `<= 8%` | `warning` |
| **Walmart** | `fmt_filesize` | `main`, `secondary` | `<= 5 MB` | `error` |
| **Walmart** | `fmt_colorspace` | `main`, `secondary` | Must be `sRGB` (disallows `CMYK`) | `error` |
| **GMC** | `px_fill_ratio` | `main` | Subject bounding box longest side `>= 75%` | `error` |
| **GMC** | `fmt_resolution` | `main`, `secondary` | `< 500px` error (hard enforcement `2027-01-31`), `< 800px` warning | `error` / `warning` |
| **GMC** | `fmt_filesize` | `main`, `secondary` | `<= 16 MB` and `<= 64 MP` | `error` |
| **Etsy** | `fmt_resolution` | `main`, `secondary` | `< 635px` error, `< 2000px` warning | `error` / `warning` |
| **Etsy** | `fmt_file_format` | `main`, `secondary` | Disallows transparent PNG and animated GIF | `error` |
| **Etsy** | `fmt_filesize` | `main`, `secondary` | Recommended `<= 1 MB` | `warning` |
| **Etsy** | `fmt_colorspace` | `main`, `secondary` | Must be `sRGB` (disallows `CMYK`) | `error` |
| **Etsy** | `set_unedited_photo` | `main`, `secondary` | When AI disclosure metadata is present, retain `>= 1` unedited real photo | `info` (HITL) |

## Batch & Metadata Checks

- **Near-Duplicate Angles**: Any pair of images in a batch with cosine similarity `>= 0.90` (L1 pixel descriptor) or `>= 0.92` (MediaPipe MobileNet-V3) triggers a duplicate-angle warning.
- **XMP / IPTC Disclosure Tags**:
  - Amazon: `dc:subject` contains `contains-synthetic-performer`.
  - GMC / Shopify: `Iptc4xmpExt:DigitalSourceType` contains `http://cv.iptc.org/newscodes/digitalsourcetype/compositeSynthetic` (or `trainedAlgorithmicMedia`).
