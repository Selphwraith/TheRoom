#!/usr/bin/env python3
"""Finds the frames where a foot lands in every walk row of the Pixellab sheets (docs/HORNFALL_MASTER.md, FOOTSTEPS_DESIGN).
Prints the PX_FOOT table that labyrinth.html carries: {sheet: {facing: first landing frame}}. The other foot lands half a cycle later.
A foot lands when the walker is lowest (both feet down), so this follows the head: a weapon or a trailing club never
fools it the way the lowest pixel would. A landing is the first frame of each dip.
  python3 scripts/gen_foot_frames.py            print the table
  python3 scripts/gen_foot_frames.py --rows     also print the head height of every frame (to eyeball)
Needs PIL, numpy and node (it reads sprites/px/sheets.js)."""
import json, subprocess, sys, os
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
js = "const fs=require('fs');global.window=global;eval(fs.readFileSync('%s/sprites/px/sheets.js','utf8'));process.stdout.write(JSON.stringify(PX_SHEETS))" % ROOT
S = json.loads(subprocess.check_output(['node', '-e', js]))
def tops(id, d):
    e = S[id]; im = np.array(Image.open(ROOT + '/sprites/px/' + id + '.png').convert('RGBA')); cw, ch = e['cell']
    a = e['anims']['walk'][d]; r = a['row']; n = a['n']; c0 = a.get('c0', 0)
    out = []
    for i in range(n):
        f = im[r*ch:(r+1)*ch, (c0+i)*cw:(c0+i+1)*cw, 3] > 40
        out.append(int(np.where(f.any(1))[0].min()))   # y grows downward: a bigger number is a lower head
    return out
def contacts(top):
    n = len(top)
    cand = [i for i in range(n) if top[i] > top[(i-1) % n] and top[i] >= top[(i+1) % n]]
    A = max(cand or range(n), key=lambda i: (top[i], -i))
    B = (A+n//2) % n                                    # the other foot lands half a cycle on: an even beat, whatever the art does in between
    return [A, B]
table = {}
for id in S:
    if 'walk' not in S[id]['anims']: continue
    row = {}
    for d in S[id]['anims']['walk']:
        t = tops(id, d); row[d] = contacts(t)[0]
        if '--rows' in sys.argv: print(id, d, t, row[d], file=sys.stderr)
    table[id] = row
print('const PX_FOOT=' + json.dumps(table, separators=(',', ':')) + ';')
