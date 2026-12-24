import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
PHOTOS_DIR = ROOT / "photos"
SOURCE_FILE = ROOT / "private" / "album-source.json"
OUT_DIR = ROOT / "private" / "processed"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# Custom crops (left, top, right, bottom) in post-EXIF-transpose pixel coordinates
CUSTOM_CROPS = {
    # Budapest Parliament serious face: zoom closer on Vika's expression while keeping Parliament arches/spires visible
    "1798110150447.jpg": (1180, 1680, 2960, 3260),
    # Budapest kiss with Moon: remove excess empty stone pavement at bottom
    "1798110150431.jpg": (0, 560, 3240, 4460),
    # iPhone screenshot meme: strip top gallery bar, bottom white home indicator, right black border
    "IMG_20240219_201157_501.jpg": (0, 68, 1234, 554),
}

MAX_EDGE = 1400
WEBP_QUALITY = 86

def main():
    config = json.loads(SOURCE_FILE.read_text(encoding="utf-8"))
    dimensions = {}

    for item in config["items"]:
        if item["type"] != "image":
            continue
        src = PHOTOS_DIR / item["source"]
        if not src.exists():
            raise FileNotFoundError(f"Missing photo: {src}")

        with Image.open(src) as raw:
            im = ImageOps.exif_transpose(raw).convert("RGB")
            if item["source"] in CUSTOM_CROPS:
                box = CUSTOM_CROPS[item["source"]]
                im = im.crop(box)

            w, h = im.size
            if max(w, h) > MAX_EDGE:
                scale = MAX_EDGE / max(w, h)
                im = im.resize((round(w * scale), round(h * scale)), Image.Resampling.LANCZOS)

            out_path = OUT_DIR / f"{item['id']}.webp"
            im.save(out_path, format="WEBP", quality=WEBP_QUALITY, method=6)
            size_kb = out_path.stat().st_size / 1024
            dimensions[item["id"]] = {"width": im.size[0], "height": im.size[1]}
            print(f"{item['id']} ({item['source']}) -> {im.size[0]}x{im.size[1]}, {size_kb:.1f} KB")

    meta_path = OUT_DIR / "image-dims.json"
    meta_path.write_text(json.dumps(dimensions, indent=2), encoding="utf-8")

if __name__ == "__main__":
    main()
