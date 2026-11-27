"""Draws the DrRecord mark (a ring with a point inside, offset like a cursor hotspot) and
writes every icon the app and installer use. Run from the repository root:

    python scripts/generate-brand-icons.py
"""
from pathlib import Path

from PIL import Image, ImageDraw

BG = (13, 13, 20, 255)
RING = (139, 108, 255, 255)
DOT = (244, 244, 250, 255)
SS = 4  # supersampling factor


def mark(size: int, background: bool) -> Image.Image:
    s = size * SS
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if background:
        d.rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.225), fill=BG)
        r, w = 0.285 * s, 0.085 * s
    else:
        r, w = 0.40 * s, 0.12 * s
    c = s / 2
    d.ellipse((c - r, c - r, c + r, c + r), outline=RING, width=int(w))
    dr = (0.085 if background else 0.12) * s
    dx = dy = -0.055 * s
    d.ellipse((c + dx - dr, c + dy - dr, c + dx + dr, c + dy + dr), fill=DOT)
    return im.resize((size, size), Image.LANCZOS)


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    png_dir = root / "icons" / "icons" / "png"
    for n in (16, 24, 32, 48, 64, 128, 256, 512, 1024):
        mark(n, True).save(png_dir / f"{n}x{n}.png")
    big = mark(256, True)
    big.save(
        root / "icons" / "icons" / "win" / "icon.ico",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    logo = mark(1000, True)
    canvas = Image.new("RGBA", (1004, 1000), (0, 0, 0, 0))
    canvas.paste(logo, (2, 0), logo)
    canvas.save(root / "public" / "openscreen.png")
    mark(72, False).save(root / "src" / "assets" / "openscreen-mark.png")
    print("icons written")


if __name__ == "__main__":
    main()
