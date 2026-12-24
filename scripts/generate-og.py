import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
OUT = Path(__file__).resolve().parents[1] / "assets" / "og-pkfit-v2.png"
PRICES = json.loads((Path(__file__).resolve().parents[1] / "prices.json").read_text())  # single price constant
OUT.parent.mkdir(parents=True, exist_ok=True)

bg = (18, 19, 22)  # ink: the mark needs its own ground
ink = (241, 237, 228)
muted = (150, 146, 138)
line = (44, 45, 49)
stone = (241, 237, 228)

image = Image.new("RGB", (W, H), bg)
draw = ImageDraw.Draw(image)
# The site ships woff2; PIL needs TTF, so unpack the same files at the weights used.
# Run: uv run --with pillow --with fonttools --with brotli scripts/generate-og.py
import io
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
FONTS = Path(__file__).resolve().parents[1] / "assets" / "fonts"


def face(name, size, weight=None):
    font = TTFont(FONTS / name)
    if weight:
        font = instancer.instantiateVariableFont(font, {"wght": weight})
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, size)


GEIST, MONO = "geist-latin-wght-normal.woff2", "geist-mono-latin-wght-normal.woff2"
font_kicker = face(MONO, 18, 500)
font_head = face(GEIST, 74, 640)
font_offer = face(MONO, 25, 600)
font_small = face(GEIST, 20, 400)

# the unseen triangle, geometry from assets/favicon.svg (1000 units), drawn at 4x and reduced
S = 260
m = Image.new("RGB", (S * 4, S * 4), bg)
md = ImageDraw.Draw(m)
k = S * 4 / 1000
pts = [(500, 285), (720.8, 667.5), (279.2, 667.5)]
for x, y in pts:
    md.ellipse([(x - 145) * k, (y - 145) * k, (x + 145) * k, (y + 145) * k], fill=stone)
md.polygon([(x * k, y * k) for x, y in pts], fill=bg)
image.paste(m.resize((S, S), Image.LANCZOS), (858, 96))

# the PKFIT lettering: the second path of assets/pkfit-lockup.svg with its 2.6 stroke, drawn at 4x and reduced
import re
from fontTools.pens.basePen import decomposeQuadraticSegment
from fontTools.pens.recordingPen import RecordingPen
from fontTools.svgLib.path import parse_path

word = re.findall(r' d="([^"]+)"', (OUT.parent / "pkfit-lockup.svg").read_text())[1]
pen = RecordingPen()
parse_path(word, pen)
contours = []
for op, args in pen.value:
    if op == "moveTo":
        contours.append([args[0]])
    elif op == "lineTo":
        contours[-1].append(args[0])
    elif op == "qCurveTo":
        for c, e in decomposeQuadraticSegment(args):
            s = contours[-1][-1]
            contours[-1] += [tuple((1 - n / 12) ** 2 * s[a] + 2 * (1 - n / 12) * n / 12 * c[a] + (n / 12) ** 2 * e[a] for a in (0, 1)) for n in range(1, 13)]
z = 4 * 0.52  # 0.52 of the lockup's own units
box = (round(292 * 0.52), round(64 * 0.52))
w = Image.new("RGB", (box[0] * 4, box[1] * 4), bg)
wd = ImageDraw.Draw(w)
for c in contours:
    q = [((x - 185) * z, (y - 36) * z) for x, y in c]
    wd.polygon(q, fill=ink)
    wd.line(q + q[:2], fill=ink, width=round(2.6 * z), joint="curve")
image.paste(w.resize(box, Image.LANCZOS), (80, 72))
draw.text((80, 122), "TRAINING STRUCTURE", font=font_kicker, fill=muted)
draw.text((76, 186), "The standard", font=font_head, fill=ink)
draw.text((76, 266), "has five lanes.", font=font_head, fill=muted)

# offer rail
rail_y = 440
draw.line((80, rail_y - 26, W - 80, rail_y - 26), fill=line, width=2)
lanes = [
    ("LITE", "Free"),
    ("SYSTEM", f"${PRICES['system']} once"),
    ("Coaching", f"${PRICES['coaching']}/mo"),
    ("Axiom Agent", f"${PRICES['agent']}/mo"),
    ("Agentic Athletics", f"${PRICES['combo']}/mo"),
]
for (name, price), x in zip(lanes, [80, 250, 470, 690, 930]):
    draw.text((x, rail_y), name, font=font_small, fill=muted)
    draw.text((x, rail_y + 28), price, font=font_offer, fill=ink)

draw.text((80, 548), "operatefitness.app", font=font_kicker, fill=ink)
draw.text((W - 80, 548), "Structure outlives motivation.", font=font_small, fill=muted, anchor="ra")

image.save(OUT, "PNG", optimize=True)
print(f"generated={OUT} size={image.size[0]}x{image.size[1]}")
