import math
from PIL import Image, ImageDraw

SRC = r"C:\Users\Admin\Desktop\Life5RP-repo\client_packages\interface\lifehud\CasinoMenu\SiteImages\casino-wheel.png"
OUT = r"C:\Users\Admin\Desktop\Life5RP-repo\output\wheel_sectors_grid3.png"

img = Image.open(SRC).convert("RGB")
W, H = img.size
cx, cy = W / 2, H / 2
r = W * 0.42
patch = 130

tiles = []
for k in range(20):
    theta = math.radians(18 * k)  # try centers at multiples of 18 deg
    x = cx + r * math.sin(theta)
    y = cy - r * math.cos(theta)
    p = img.crop((int(x - patch / 2), int(y - patch / 2), int(x + patch / 2), int(y + patch / 2)))
    p = p.rotate(-math.degrees(theta), expand=False, fillcolor=(30, 30, 30))
    tiles.append(p)

cols, rows = 5, 4
grid = Image.new("RGB", (cols * patch, rows * (patch + 22)), (30, 30, 30))
d = ImageDraw.Draw(grid)
for k, p in enumerate(tiles):
    gx = (k % cols) * patch
    gy = (k // cols) * (patch + 22)
    grid.paste(p, (gx, gy))
    d.text((gx + 4, gy + patch + 3), f"ang {18*k}", fill=(255, 255, 0))

grid.save(OUT)
print(OUT)
