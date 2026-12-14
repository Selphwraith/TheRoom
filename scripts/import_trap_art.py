#!/usr/bin/env python3
"""Imports trap art from Pixellab exports (docs/HORNFALL_MASTER.md (TRAP_ROOMS_DESIGN) section 19).

  python3 scripts/import_trap_art.py          write sprites/traps/ from pixellab/traps/*.zip
  python3 scripts/import_trap_art.py --check  say whether sprites/traps/ matches the zips (exit 1 if not)

Each ZIP is a Pixellab spritesheet export of one object: a PNG strip of 8 rotations
(south, south-east, east, north-east, north, north-west, west, south-west) and a JSON.
The strip is copied as it is under the game's name; sprites/traps/traps.json records the
cell size and where each came from. The game cuts the cells itself (TrapArt in labyrinth.html).
To replace one: drop the new ZIP over the old one in pixellab/traps/ and run this again.
"""
import json, os, sys, zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(ROOT, 'pixellab', 'traps')
OUT = os.path.join(ROOT, 'sprites', 'traps')
# Pixellab's file name (before the state) -> the game's name for it
NAMES = {
    'Sword_Trap': 'blade',        # the blade of the Hallway of Blades
    'Spiked_Door': 'hinge_door',  # the Spiked Hinge Door
    'Vent': 'vent',               # the Fire Vents
    # a zip with several states shares its first word, so these are looked up by the whole "Name-State" first
    'Boulder-Idle': 'boulder',                            # the Rolling Stone (turned through its 8 views as it rolls)
    'Cracked-Flagstone': 'flag_plain',                    # Pitfall floor: safe tile
    'Cracked-Cracked_Flagstone': 'flag_cracked',          # Pitfall floor: cracked (solid or hollow, the dust tells)
    'Cracked-Crumbling_Flagstone': 'flag_crumble',        # Pitfall floor: giving way
    'Cracked-Hollow_Flagstone': 'flag_hollow',            # Pitfall floor: the hole
    'Pressure_plate-Idle': 'plate_idle',                  # Arrow Wall and Rolling Stone plate, ready
    'Pressure_plate-Pressed': 'plate_pressed',            # the same, pressed or reloading
    'statue_sun-Idle': 'statue_sun',                      # Statue Room: the four signs
    'statue_moon-Idle': 'statue_moon',
    'statue_star-Idle': 'statue_star',
    'statue_eye-Idle': 'statue_eye',
}
DIRS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']

def build():
    out = {}
    files = {}
    for z in sorted(os.listdir(SRC)) if os.path.isdir(SRC) else []:
        if not z.lower().endswith('.zip'):
            continue
        stem = z.split('-spritesheet')[0]            # 'Boulder-Idle'
        if stem not in NAMES:
            stem = z.split('-')[0]                   # 'Vent'
        if stem not in NAMES:
            print('skipped (no name for it in NAMES):', z)
            continue
        name = NAMES[stem]
        with zipfile.ZipFile(os.path.join(SRC, z)) as zf:
            js = [n for n in zf.namelist() if n.lower().endswith('.json')]
            pn = [n for n in zf.namelist() if n.lower().endswith('.png')]
            if len(js) != 1 or len(pn) != 1:
                raise SystemExit(z + ': expected one PNG and one JSON')
            meta = json.loads(zf.read(js[0]))
            png = zf.read(pn[0])
        sp = meta['spritesheet']
        cell = sp['cell_size']['width']
        if sp['cell_size']['width'] != sp['cell_size']['height'] or sp['columns'] != 8:
            raise SystemExit(z + ': expected square cells and 8 columns (the 8 rotations)')
        rows = sp.get('rows') or []
        if rows and rows[0].get('directions') != DIRS:
            raise SystemExit(z + ': the rotations are not in the usual order')
        files[name + '.png'] = png
        out[name] = {'file': name + '.png', 'cell': cell, 'frames': 8, 'dirs': DIRS, 'from': z}
    return files, out

def main():
    files, man = build()
    man_text = json.dumps(man, indent=2) + '\n'
    if '--check' in sys.argv:
        ok = True
        for f, data in files.items():
            p = os.path.join(OUT, f)
            if not os.path.exists(p) or open(p, 'rb').read() != data:
                print('out of date:', f); ok = False
        p = os.path.join(OUT, 'traps.json')
        if not os.path.exists(p) or open(p).read() != man_text:
            print('out of date: traps.json'); ok = False
        print('ok' if ok else 'run python3 scripts/import_trap_art.py')
        sys.exit(0 if ok else 1)
    os.makedirs(OUT, exist_ok=True)
    for f, data in files.items():
        open(os.path.join(OUT, f), 'wb').write(data)
    open(os.path.join(OUT, 'traps.json'), 'w').write(man_text)
    for n, m in man.items():
        print(n, m['cell'], 'px cells, from', m['from'])

main()
