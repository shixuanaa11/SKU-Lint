"""Generate deterministic sample product images for the SKULint workbench.

These are synthetic fixtures, not photos: a styled cosmetic bottle composited on
controlled backgrounds so each rule failure is reproducible. Run with:

    python scripts/generate_samples.py
"""

from __future__ import annotations

import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "apps" / "web" / "public" / "samples"
SCALE = 2


def near_white_background(width: int, height: int, seed: int = 7) -> Image.Image:
    """A background that looks white but is not RGB(255,255,255)."""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:height, 0:width]
    cx, cy = width / 2, height / 2
    radius = np.sqrt(((xx - cx) / cx) ** 2 + ((yy - cy) / cy) ** 2)
    shade = np.clip(252 - radius * 4.2, 246, 253)
    noise = rng.normal(0, 0.55, (height, width))
    gray = np.clip(shade + noise, 244, 254).astype(np.uint8)
    rgb = np.stack([gray, gray, np.clip(gray + 1, 0, 254).astype(np.uint8)], axis=-1)
    return Image.fromarray(rgb, "RGB").convert("RGBA")


def pure_white_background(width: int, height: int) -> Image.Image:
    return Image.new("RGBA", (width, height), (255, 255, 255, 255))


def vertical_gradient(size: tuple[int, int], top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    width, height = size
    column = np.linspace(0, 1, height)[:, None]
    colors = np.zeros((height, width, 3), dtype=np.uint8)
    for channel in range(3):
        colors[:, :, channel] = (
            top[channel] * (1 - column) + bottom[channel] * column
        ).astype(np.uint8)
    return Image.fromarray(colors, "RGB").convert("RGBA")


def build_bottle(
    body_height: int,
    body_top: tuple[int, int, int],
    body_bottom: tuple[int, int, int],
    cap_color: tuple[int, int, int],
    label_color: tuple[int, int, int] = (236, 230, 214),
) -> Image.Image:
    """Draw a cosmetic bottle on a transparent canvas."""
    body_height = int(body_height)
    body_width = int(body_height * 0.47)
    cap_height = int(body_height * 0.15)
    neck_height = int(body_height * 0.035)
    pad = int(body_height * 0.12)

    width = body_width + pad * 2
    height = body_height + cap_height + neck_height + pad * 2
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))

    body_left = pad
    body_top_y = pad + cap_height + neck_height
    body_box = (body_left, body_top_y, body_left + body_width, body_top_y + body_height)

    # Glass body with a vertical gradient clipped by a rounded rectangle.
    gradient = vertical_gradient((body_width, body_height), body_top, body_bottom)
    mask = Image.new("L", (body_width, body_height), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle(
        (0, 0, body_width - 1, body_height - 1),
        radius=int(body_width * 0.22),
        fill=255,
    )
    canvas.paste(gradient, (body_left, body_top_y), mask)

    draw = ImageDraw.Draw(canvas, "RGBA")

    # Neck.
    neck_width = int(body_width * 0.56)
    draw.rounded_rectangle(
        (
            (width - neck_width) // 2,
            pad + cap_height - 6,
            (width + neck_width) // 2,
            body_top_y + 12,
        ),
        radius=8,
        fill=(25, 34, 31, 255),
    )

    # Cap with ridges.
    cap_width = int(body_width * 0.66)
    cap_left = (width - cap_width) // 2
    draw.rounded_rectangle(
        (cap_left, pad, cap_left + cap_width, pad + cap_height),
        radius=int(cap_height * 0.22),
        fill=(*cap_color, 255),
    )
    for index in range(1, 7):
        x = cap_left + cap_width * index / 7
        draw.line(
            [(x, pad + 8), (x, pad + cap_height - 8)],
            fill=(58, 70, 65, 255),
            width=2,
        )
    cap_gloss = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gloss_draw = ImageDraw.Draw(cap_gloss, "RGBA")
    gloss_draw.rounded_rectangle(
        (cap_left, pad, cap_left + cap_width, pad + cap_height * 0.28),
        radius=int(cap_height * 0.18),
        fill=(255, 255, 255, 16),
    )
    canvas = Image.alpha_composite(canvas, cap_gloss)

    # The composite above returns a new image; rebind the draw context.
    draw = ImageDraw.Draw(canvas, "RGBA")

    # Cream label with abstract copy lines.
    label_width = int(body_width * 0.7)
    label_height = int(body_height * 0.4)
    label_left = body_left + (body_width - label_width) // 2
    label_top = body_top_y + int(body_height * 0.3)
    draw.rounded_rectangle(
        (label_left, label_top, label_left + label_width, label_top + label_height),
        radius=6,
        fill=(*label_color, 255),
    )
    line_color = (66, 63, 55, 255)
    for index in range(5):
        line_width = label_width * (0.52 if index == 0 else 0.4)
        y = label_top + label_height * (0.24 + index * 0.11)
        draw.line(
            [
                (label_left + label_width * 0.14, y),
                (label_left + label_width * 0.14 + line_width, y),
            ],
            fill=line_color if index != 0 else (40, 38, 32, 255),
            width=4 if index == 0 else 2,
        )
    draw.rectangle(
        (
            label_left + label_width * 0.14,
            label_top + label_height * 0.76,
            label_left + label_width * 0.14 + label_width * 0.18,
            label_top + label_height * 0.76 + 10,
        ),
        fill=(120, 115, 103, 255),
    )

    # Glass highlight.
    highlight = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    highlight_draw = ImageDraw.Draw(highlight, "RGBA")
    highlight_draw.rounded_rectangle(
        (
            body_left + body_width * 0.08,
            body_top_y + body_height * 0.05,
            body_left + body_width * 0.18,
            body_top_y + body_height * 0.9,
        ),
        radius=int(body_width * 0.05),
        fill=(255, 255, 255, 36),
    )
    highlight = highlight.filter(ImageFilter.GaussianBlur(6))
    canvas = Image.alpha_composite(canvas, highlight)

    # Subtle rim on the right edge.
    rim = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    rim_draw = ImageDraw.Draw(rim, "RGBA")
    rim_draw.rounded_rectangle(
        (
            body_left + body_width * 0.9,
            body_top_y + body_height * 0.06,
            body_left + body_width * 0.97,
            body_top_y + body_height * 0.94,
        ),
        radius=int(body_width * 0.04),
        fill=(255, 255, 255, 22),
    )
    rim = rim.filter(ImageFilter.GaussianBlur(10))
    canvas = Image.alpha_composite(canvas, rim)

    return canvas


def add_shadow(
    scene: Image.Image,
    box: tuple[int, int, int, int],
    opacity: int = 62,
    blur: int = 42,
) -> Image.Image:
    shadow = Image.new("L", scene.size, 0)
    draw = ImageDraw.Draw(shadow)
    draw.ellipse(box, fill=opacity)
    shadow = shadow.filter(ImageFilter.GaussianBlur(blur))
    shade = Image.new("RGBA", scene.size, (26, 30, 28, 255))
    return Image.composite(shade, scene, shadow)


def compose(
    width: int,
    height: int,
    background: Image.Image,
    bottle_height: int,
    center_y_ratio: float = 0.52,
    shadow_opacity: int = 62,
    colors: dict | None = None,
) -> tuple[Image.Image, Image.Image]:
    colors = colors or {}
    scene = background.copy()
    bottle = build_bottle(
        bottle_height,
        colors.get("body_top", (53, 89, 79)),
        colors.get("body_bottom", (17, 37, 32)),
        colors.get("cap", (16, 27, 23)),
        colors.get("label", (236, 230, 214)),
    )

    center_x = width // 2
    center_y = int(height * center_y_ratio)
    left = center_x - bottle.width // 2
    top = center_y - bottle.height // 2

    shadow_box = (
        int(center_x - bottle.width * 0.42),
        int(top + bottle.height * 0.88),
        int(center_x + bottle.width * 0.42),
        int(top + bottle.height * 1.01),
    )
    scene = add_shadow(scene, shadow_box, opacity=shadow_opacity)

    product_mask = Image.new("L", (width, height), 0)
    product_mask.paste(bottle.getchannel("A"), (left, top))
    scene.alpha_composite(bottle, (left, top))
    return scene, product_mask


def heatmap_preview(scene: Image.Image, product_mask: Image.Image) -> Image.Image:
    """Simulate the magenta non-white background heatmap used by the workbench."""
    array = np.array(scene.convert("RGB")).astype(np.int16)
    non_white = np.any(array != 255, axis=-1)
    protected = np.array(product_mask.filter(ImageFilter.GaussianBlur(1.2))) > 24
    apply = non_white & ~protected

    height, width = array.shape[:2]
    overlay = np.zeros((height, width, 3), dtype=np.uint8)
    overlay[:, :] = (255, 0, 127)
    blended = (
        array * 0.5 + overlay.astype(np.float32) * 0.5
    ).clip(0, 255).astype(np.uint8)
    result = np.where(apply[..., None], blended, array).astype(np.uint8)
    return Image.fromarray(result, "RGB").convert("RGBA")


def save(image: Image.Image, name: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    image.convert("RGB").save(path, optimize=True)
    print(f"wrote {path.relative_to(ROOT)} ({path.stat().st_size // 1024} KB)")


def main() -> None:
    random.seed(11)
    np.random.seed(11)
    width = height = 1600

    off_white, _ = compose(
        width,
        height,
        near_white_background(width, height),
        bottle_height=980,
        center_y_ratio=0.53,
    )
    off_white = off_white.resize((width, height), Image.LANCZOS)
    save(off_white, "off-white-backdrop.png")

    tiny, _ = compose(
        width,
        height,
        pure_white_background(width, height),
        bottle_height=520,
        center_y_ratio=0.5,
        shadow_opacity=38,
        colors={
            "body_top": (196, 140, 66),
            "body_bottom": (139, 84, 28),
            "cap": (54, 38, 24),
            "label": (245, 240, 229),
        },
    )
    tiny = tiny.resize((width, height), Image.LANCZOS)
    save(tiny, "undersized-subject.png")

    edge_height = 1500
    edge, _ = compose(
        edge_height,
        edge_height,
        pure_white_background(edge_height, edge_height),
        bottle_height=900,
        center_y_ratio=0.58,
        shadow_opacity=130,
    )
    edge = edge.resize((edge_height, edge_height), Image.LANCZOS)
    save(edge, "edge-shadow.png")

    preview_size = 1400
    preview_scene, preview_mask = compose(
        preview_size,
        preview_size,
        near_white_background(preview_size, preview_size, seed=19),
        bottle_height=820,
        center_y_ratio=0.52,
    )
    save(heatmap_preview(preview_scene, preview_mask), "heatmap-preview.png")


if __name__ == "__main__":
    main()

