#!/usr/bin/env python3
"""Lossless WebP copies of the big sprite sheets, and the small title picture.

  python3 scripts/make_webp.py          # (re)make what is missing or out of date

The game asks for sprites/px/<id>.webp first and falls back to the .png, so a
fresh PNG from scripts/import-pixellab.js still works at once; run this after
an import so phones download a third of the bytes. Lossless: every pixel is
the same. sprites/px/webp.json records which PNG each WebP was made from
(sha1), and tests/lazy_assets.test.js fails if one is out of date.

Also writes splash.jpg (1920 wide) from splash_source.png if that file is
present (the full size original is in git history as splash.png).
"""
import hashlib, json, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PX = os.path.join(ROOT, 'sprites', 'px')
MAN = os.path.join(PX, 'webp.json')

def sha1(p):
    with open(p, 'rb') as f:
        return hashlib.sha1(f.read()).hexdigest()

def main():
    try:
        man = json.load(open(MAN))
    except Exception:
        man = {}
    out = {}
    for f in sorted(os.listdir(PX)):
        if not f.endswith('.png'):
            continue
        src = os.path.join(PX, f)
        dst = src[:-4] + '.webp'
        h = sha1(src)
        if man.get(f) != h or not os.path.exists(dst):
            Image.open(src).convert('RGBA').save(dst, 'WEBP', lossless=True, quality=100, method=6, exact=True)
            print('made', os.path.relpath(dst, ROOT), os.path.getsize(src) // 1024, 'KB ->', os.path.getsize(dst) // 1024, 'KB')
        out[f] = h
    for f in os.listdir(PX):  # a WebP whose PNG is gone would shadow nothing, but drop it
        if f.endswith('.webp') and f[:-5] + '.png' not in out:
            os.remove(os.path.join(PX, f)); print('removed', f)
    with open(MAN, 'w') as fh:
        json.dump(out, fh, indent=1, sort_keys=True); fh.write('\n')
    sp = os.path.join(ROOT, 'splash_source.png')
    if os.path.exists(sp):
        im = Image.open(sp).convert('RGB')
        w = 1920
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(os.path.join(ROOT, 'splash.jpg'), 'JPEG', quality=84, optimize=True, progressive=True)
        print('made splash.jpg', os.path.getsize(os.path.join(ROOT, 'splash.jpg')) // 1024, 'KB')

if __name__ == '__main__':
    main()
