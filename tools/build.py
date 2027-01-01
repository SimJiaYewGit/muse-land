"""Build or verify Muse-Land's standalone HTML with the Python standard library."""

import argparse
import base64
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
ASSETS = ROOT / "assets"
OUTPUT = ROOT / "index.html"

# These fragments still share one classic script scope. Preserve evaluation order.
GAME = (
    "bootstrap", "simulation/map", "simulation/navigation", "simulation/personality",
    "simulation/influence", "simulation/world", "simulation/social", "simulation/routines", "simulation/events",
    "simulation/interaction", "simulation/movement", "simulation/control", "simulation/actions", "simulation/tick",
    "camera", "storage", "ui", "drawing", "controls", "guidance", "journal", "loop",
)
SPRITES = ("bob", "bot", "bob-portrait", "bot-portrait")
FONTS = (
    ("Nunito", "400 900", "nunito/Nunito[wght].ttf"),
    ("Baloo 2", "500 800", "baloo2/Baloo2[wght].ttf"),
    ("Press Start 2P", "400", "pressstart2p/PressStart2P-Regular.ttf"),
)


def read(path):
    return path.read_text(encoding="utf-8")


def data_uri(path, mime, signature):
    data = path.read_bytes()
    if not data.startswith(signature):
        raise ValueError(f"Invalid {mime} file: {path}")
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


def expand(text, values):
    for key, value in values.items():
        marker = "{{" + key + "}}"
        if text.count(marker) != 1:
            raise ValueError(f"Expected exactly one {marker}")
        text = text.replace(marker, value)
    missing = re.search(r"\{\{[\w-]+\}\}", text)
    if missing:
        raise ValueError(f"Unknown placeholder {missing.group()}")
    return text


def build():
    game = "".join(read(SOURCE / (name + ".js")) for name in GAME)
    game = expand(game, {
        name: data_uri(ASSETS / "sprites" / (name + ".png"), "image/png", b"\x89PNG\r\n\x1a\n")
        for name in SPRITES
    })
    fonts, notices = [], []
    for family, weight, filename in FONTS:
        path = ASSETS / "fonts" / filename
        uri = data_uri(path, "font/ttf", b"\x00\x01\x00\x00")
        fonts.append(
            f'@font-face{{font-family:"{family}";font-weight:{weight};'
            f'font-display:swap;src:url("{uri}") format("truetype")}}'
        )
        license_text = read(path.with_name("OFL.txt"))
        if "Copyright" not in license_text or "</script" in license_text.lower():
            raise ValueError(f"Check font notice for {family}")
        notices.append(family + "\n" + license_text)

    html = expand(read(SOURCE / "page.html"), {
        "font_licenses": '<script type="text/plain" id="font-licenses">\n'
                         + "\n".join(notices) + "\n</script>",
        "fonts": "\n".join(fonts),
        "styles": read(SOURCE / "island.css").rstrip(),
        "game": game.rstrip(),
        "shell": read(SOURCE / "shell.js").rstrip(),
    })
    for resource in re.findall(r"""(?:\b(?:src|href)\s*=|url\()\s*['"]?([^'"\s)>]+)""", html, re.I):
        if not resource.startswith("data:"):
            raise ValueError(f"External resource in export: {resource[:100]}")
    return html.encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail on a missing or stale export")
    args = parser.parse_args()
    result = build()
    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_bytes() != result:
            sys.exit("Stale index.html. Run python tools/build.py and commit the result.")
        print(f"Verified index.html ({len(result):,} bytes)")
    else:
        OUTPUT.write_bytes(result)
        print(f"Built index.html ({len(result):,} bytes)")


if __name__ == "__main__":
    main()
