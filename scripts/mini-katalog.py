#!/usr/bin/env python3
"""Membuat gambar kecil sampul tiap tema untuk landing: public/katalog/mini/<id>-240.webp dan -480.webp.

Jalankan ulang setelah menambah tema:  python3 scripts/mini-katalog.py [id-tema ...]
Butuh Pillow. Hiasan bunga (living.flora) ikut ditempel supaya sama dengan sampul aslinya.
"""
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/katalog/mini"
RATIO = 9 / 16
# Dua tema lama belum memakai Theme Kit, gambarnya ada di folder demo.
LEGACY = {
    "moon-navy": "public/images/demo/moon-navy-scene.webp",
    "midnight-emerald": "public/images/demo/midnight-emerald-scene.webp",
}
FLORA = re.compile(
    r'src:\s*"([^"]+)",\s*stage:\s*\{\s*left:\s*([-\d.]+),\s*top:\s*([-\d.]+),\s*width:\s*([-\d.]+),\s*height:\s*([-\d.]+)'
)


def sources() -> dict[str, Path]:
    found = {p.parent.name: p for p in (ROOT / "public/themes").glob("*/cover.webp")}
    found.update({k: ROOT / v for k, v in LEGACY.items()})
    return found


def build(theme_id: str, cover: Path) -> None:
    img = Image.open(cover).convert("RGB")
    config = ROOT / f"src/themes/{theme_id}/theme.config.ts"
    if config.exists():
        for src, left, top, width, height in FLORA.findall(config.read_text()):
            layer = Image.open(ROOT / "public" / src.lstrip("/")).convert("RGBA")
            size = (round(img.width * float(width) / 100), round(img.height * float(height) / 100))
            at = (round(img.width * float(left) / 100), round(img.height * float(top) / 100))
            layer = layer.resize(size, Image.LANCZOS)
            img.paste(layer, at, layer)
    if img.width / img.height > RATIO:
        w = round(img.height * RATIO)
        x = (img.width - w) // 2
        img = img.crop((x, 0, x + w, img.height))
    else:
        h = round(img.width / RATIO)
        y = (img.height - h) // 2
        img = img.crop((0, y, img.width, y + h))
    for w, q in ((240, 72), (480, 74)):
        img.resize((w, round(w / RATIO)), Image.LANCZOS).save(OUT / f"{theme_id}-{w}.webp", quality=q, method=6)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = set(sys.argv[1:])
    for theme_id, cover in sorted(sources().items()):
        if not wanted or theme_id in wanted:
            build(theme_id, cover)
            print(theme_id)


if __name__ == "__main__":
    main()
