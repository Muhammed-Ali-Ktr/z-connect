"""Regenerate checked-in brand assets from the supplied artwork using Pillow."""

from argparse import ArgumentParser
from pathlib import Path

from PIL import Image


OUTPUT = Path(__file__).resolve().parents[1] / "assets" / "branding"
SIZES = (16, 24, 32, 48, 64, 128, 180, 256, 512)


def generate(source: Path) -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    with Image.open(source / "Kablosuz Ekran Yansıtma İkonu.png") as original:
        # Preserve the supplied pictogram, removing the outer tile and glare.
        product = original.crop((507, 247, 1019, 759)).convert("L")
    product = product.point(lambda value: min(255, max(0, (value - 90) * 3)))
    product = product.convert("RGB")

    for size in SIZES:
        icon = product.resize((size, size), Image.Resampling.LANCZOS)
        icon.save(OUTPUT / f"z-connect-{size}.png", optimize=True)
    product.save(OUTPUT / "z-connect.webp", lossless=True)
    product.save(OUTPUT / "z-connect.ico", sizes=[(size, size) for size in SIZES if size <= 256])

    social = Image.new("RGB", (1200, 630))
    social.paste(product, (344, 59))
    social.save(OUTPUT / "z-connect-social.png", optimize=True)

    studio_logos = (
        ("ZİFT-Photoroom.png", "zift-studio.png", (400, 400, 1600, 1600), (256, 256)),
        ("zift_tool_logo.png", "zift-studio-seal.png", (48, 52, 452, 456), (256, 256)),
        ("ziftstudio-logo.png", "zift-studio-dark.png", (116, 163, 384, 331), (268, 168)),
        ("zf.db.mak.png", "zift-studio-light.png", (75, 205, 437, 303), (362, 98)),
    )
    for filename, output_name, crop, size in studio_logos:
        with Image.open(source / filename) as original:
            logo = original.convert("RGBA").crop(crop).resize(size, Image.Resampling.LANCZOS)
        logo.save(OUTPUT / output_name, optimize=True)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Directory containing the five supplied logos")
    generate(parser.parse_args().source)
