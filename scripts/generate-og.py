import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
OUT = Path(__file__).resolve().parents[1] / "assets" / "og-pkfit-v2.png"
PRICES = json.loads((Path(__file__).resolve().parents[1] / "prices.json").read_text())  # single price constant
OUT.parent.mkdir(parents=True, exist_ok=True)

bg = (18, 19, 22)  # ink: the mark needs its own ground
ink = (245, 245, 245)
muted = (145, 145, 145)
accent = (195, 200, 206)
line = (52, 53, 58)
stone = (241, 237, 228)

image = Image.new("RGB", (W, H), bg)
draw = ImageDraw.Draw(image)
regular = "/System/Library/Fonts/Supplemental/Arial.ttf"
bold = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
black = "/System/Library/Fonts/Supplemental/Arial Black.ttf"

font_wordmark = ImageFont.truetype(bold, 27)
font_kicker = ImageFont.truetype(bold, 19)
font_head = ImageFont.truetype(black, 76)
font_offer = ImageFont.truetype(bold, 28)
font_small = ImageFont.truetype(regular, 20)

# restrained grid
a = 0
for x in range(0, W, 40):
    draw.line((x, 0, x, H), fill=(23, 24, 27), width=1)
for y in range(0, H, 40):
    draw.line((0, y, W, y), fill=(23, 24, 27), width=1)

# frame and signal line
draw.rounded_rectangle((50, 46, W - 50, H - 46), radius=18, outline=line, width=2)
draw.rectangle((50, 46, 58, H - 46), fill=accent)

# the unseen triangle, geometry from assets/favicon.svg (1000 units), drawn at 4x and reduced
S = 260
m = Image.new("RGB", (S * 4, S * 4), bg)
md = ImageDraw.Draw(m)
k = S * 4 / 1000
pts = [(500, 285), (720.8, 667.5), (279.2, 667.5)]
for x, y in pts:
    md.ellipse([(x - 145) * k, (y - 145) * k, (x + 145) * k, (y + 145) * k], fill=stone)
md.polygon([(x * k, y * k) for x, y in pts], fill=bg)
image.paste(m.resize((S, S), Image.LANCZOS), (858, 112))

draw.text((92, 82), "PKFIT", font=font_wordmark, fill=ink)
draw.text((92, 130), "TRAINING STRUCTURE", font=font_kicker, fill=accent)

draw.text((88, 196), "THE STANDARD", font=font_head, fill=ink)
draw.text((88, 280), "HAS FIVE LANES.", font=font_head, fill=muted)

# offer rail
rail_y = 440
draw.line((92, rail_y - 24, W - 92, rail_y - 24), fill=line, width=2)
lanes = [
    ("LITE", "FREE"),
    ("SYSTEM", f"${PRICES['system']} ONCE"),
    ("COACHING", f"${PRICES['coaching']}/MO"),
    ("AGENTIC ATHLETICS", f"${PRICES['combo']}/MO"),
]
xs = [92, 300, 540, 800]
for (name, price), x in zip(lanes, xs):
    draw.text((x, rail_y), name, font=font_small, fill=muted)
    draw.text((x, rail_y + 28), price, font=font_offer, fill=ink)

draw.text((92, 533), "OPERATEFITNESS.APP", font=font_kicker, fill=accent)
draw.text((W - 92, 533), "STRUCTURE OUTLIVES MOTIVATION.", font=font_small, fill=muted, anchor="ra")

image.save(OUT, "PNG", optimize=True)
print(f"generated={OUT} size={image.size[0]}x{image.size[1]}")
