"""Turns the two source images (source/front.png, source/back.png: 1024 x 1536, plain light grey background)
into the four files the app uses (img/muscles-*.webp at the repository root).

    python3 design/pending/muscle-map/make-images.py        (needs Pillow and numpy)

1. Removes the grey studio background: pixels close to the corner colour and low in saturation, joined to the edge.
2. Crops to x 96..928, y 0..1500 (832 x 1500, the app's viewBox) and scales by 0.75 to 624 x 1125.
3. Saves a colour copy and a lightened grey copy as WebP (about 60-90 KB each).
New images must keep the same pose and framing, or regions.json has to be traced again (see HANDOFF.md)."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', '..', 'img')
os.makedirs(OUT, exist_ok=True)
for side in ['front', 'back']:
    im = Image.open(os.path.join(HERE, 'source', side + '.png')).convert('RGB')
    a = np.asarray(im).astype(int)
    bg = a[5, 5]
    near = (np.abs(a - bg).max(axis=2) < 28) & ((a.max(axis=2) - a.min(axis=2)) < 14)
    m = Image.fromarray((near * 255).astype(np.uint8)).copy()   # (a copy: flood fill does not write into an array-backed image)
    w, h = m.size
    for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1)]:
        if m.getpixel(seed) == 255:
            ImageDraw.floodfill(m, seed, 128)
    alpha = Image.fromarray(((np.asarray(m) != 128) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    im.putalpha(alpha)
    im = im.crop((96, 0, 928, 1500)).resize((624, 1125), Image.LANCZOS)
    im.save(os.path.join(OUT, f'muscles-{side}.webp'), quality=82, method=6)
    g = ImageOps.grayscale(im.convert('RGB')).point(lambda v: int(70 + v * 0.72))
    Image.merge('RGBA', (g, g, g, im.getchannel('A'))).save(os.path.join(OUT, f'muscles-{side}-grey.webp'), quality=80, method=6)
    print('wrote', side)
