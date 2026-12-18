#!/usr/bin/env python3
"""Cuts the Vecteezy explosion strip into sprites/fx/explosion.png: one row of equal square cells, background made clear.
Usage: python3 scripts/make_explosion_sheet.py <vecteezy_cartoon-bomb-explosion-storyboard-clouds-boom-set_13515238.jpg>
The source frames are not evenly spaced, so each is found by its own bounds and centred in a cell.
Prints the numbers for BOOM_SPRITE (cols, rows)."""
import sys
import numpy as np
from PIL import Image
src = sys.argv[1]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(float)
bg = a[5, 5]
dist = np.sqrt(((a - bg) ** 2).sum(axis=2))
alpha = np.clip((dist - 10) / 36, 0, 1)
solid = dist > 14
# the strip holds 6 frames side by side but not evenly: cut where the art is thinnest near each gap (measured by eye)
N = 6
GAPS = [212, 465, 790, 1137, 1522]
dens = solid.sum(axis=0).astype(float)
cuts = [0] + [g - 25 + int(np.argmin(dens[g - 25:g + 25])) for g in GAPS] + [a.shape[1]]
runs = [(cuts[k], cuts[k + 1] - 1) for k in range(N)]
cell = 360
rgba = np.dstack([a, alpha * 255]).astype('uint8')
out = Image.new('RGBA', (cell * len(runs), cell), (0, 0, 0, 0))
for i, (x0, x1) in enumerate(runs):
    sub = solid[:, x0:x1 + 1]; ys = np.where(sub.sum(axis=1) > 0)[0]
    xs = np.where(sub.sum(axis=0) > 0)[0]; cx, cy = x0 + (xs[0] + xs[-1]) // 2, (ys[0] + ys[-1]) // 2
    left, top = cx - cell // 2, cy - cell // 2
    seg = rgba.copy(); seg[:, :x0, 3] = 0; seg[:, x1 + 1:, 3] = 0   # nothing from the next frame
    fr = Image.fromarray(seg).crop((left, top, left + cell, top + cell))
    out.paste(fr, (i * cell, 0))
out.save('sprites/fx/explosion.png', optimize=True)
print('frames', len(runs), 'cell', cell, '-> BOOM_SPRITE cols', len(runs), 'rows 1')
