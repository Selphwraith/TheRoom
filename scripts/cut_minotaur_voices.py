#!/usr/bin/env python3
"""Cuts the ten Minotaur voice files out of one recording (docs/HORNFALL_MASTER.md (SOUNDS), Minotaur voices).

Source: "Monster Growls and Grunt" by LaurenPonder, https://freesound.org/s/638897/ , CC BY 4.0
(see docs/HORNFALL_MASTER.md (CREDITS_ATTRIBUTIONS)). Usage:  python3 scripts/cut_minotaur_voices.py <source.wav> [out dir, default sounds]

Each cut is a time range in the source. The cuts are faded in and out, levelled to one loudness
(the game sets the final volume per kind) and saved as mono mp3. Change a range here to re-cut it.
"""
import sys, wave, subprocess, os
import numpy as np

# name: (start s, end s, fade out s, what it is in the source)
CUTS = {
  'mino_snort1':  (15.47, 15.80, 0.06, 'the second short grunt pulse of the grunt at 15.3 s'),
  'mino_snort2':  (15.29, 15.49, 0.05, 'the first, shorter grunt pulse'),
  'mino_snort3':  (0.10, 0.45, 0.08, 'the short rough burst that opens the first growl'),
  'mino_growl1':  (12.45, 14.15, 0.25, 'the lowest, longest growl'),
  'mino_growl2':  (3.34, 4.84, 0.2, 'a mid growl with a rough edge'),
  'mino_growl3':  (8.26, 9.36, 0.18, 'a quiet, higher growl'),
  'mino_notice1': (17.57, 18.84, 0.15, 'a growl that builds to a sharp peak'),
  'mino_notice2': (6.35, 7.55, 0.15, 'a growl with a hard bark at the start'),
  'mino_roar1':   (19.75, 21.90, 0.3, 'the big roar with the long tail'),
  'mino_roar2':   (26.19, 27.95, 0.2, 'the loudest roar'),
}
TARGET_RMS_DB = -20.0   # every file levelled to this loudness
PEAK_LIMIT = 0.89       # about -1 dBFS after a soft limit

def main():
    src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'sounds'
    w = wave.open(src); sr = w.getframerate(); assert w.getnchannels() == 1
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    for name, (a, b, fo, _) in CUTS.items():
        s = x[int(a * sr):int(b * sr)].copy()
        fi = int(0.004 * sr); s[:fi] *= np.linspace(0, 1, fi)
        fn = int(fo * sr); s[-fn:] *= np.linspace(1, 0, fn) ** 1.5
        rms = np.sqrt((s ** 2).mean()); s *= 10 ** (TARGET_RMS_DB / 20) / rms
        s = np.tanh(s / PEAK_LIMIT) * PEAK_LIMIT   # a soft limit, no hard clipping
        tmp = os.path.join(out, name + '.tmp.wav')
        ww = wave.open(tmp, 'wb'); ww.setnchannels(1); ww.setsampwidth(2); ww.setframerate(sr)
        ww.writeframes((s * 32767).astype(np.int16).tobytes()); ww.close()
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-codec:a', 'libmp3lame', '-q:a', '4', os.path.join(out, name + '.mp3')], check=True)
        os.remove(tmp)
        print(f'{name}: {a:.2f}-{b:.2f} s, {b - a:.2f} s')

if __name__ == '__main__':
    main()
