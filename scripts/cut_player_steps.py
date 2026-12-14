#!/usr/bin/env python3
"""Cut the player's footstep sounds out of the long recording.

Source: "Footstep concrete walking running scuff clean concrete dry hard 001" by freesound_community
on Pixabay (about 2.5 minutes of one person walking, running and scuffing on dry concrete).
Credit and licence: chapter CREDITS_ATTRIBUTIONS in docs/HORNFALL_MASTER.md.

    python3 scripts/cut_player_steps.py <source.mp3> [out dir, default sounds]

Writes step_player1..4.mp3: four single walking steps (start time in seconds below), each cut a
little before the foot lands, a quick fade at both ends, brought to the same peak, mono mp3.
The rest of the recording (running, scuffs, turns) is not used. Needs ffmpeg and numpy.
"""
import subprocess, sys, os, wave, tempfile
import numpy as np

STEPS = {  # name: time of the footfall in the source, seconds
    'step_player1': 1.27,
    'step_player2': 3.55,
    'step_player3': 8.34,
    'step_player4': 17.20,
}
PRE, LEN, FADE_IN, FADE_OUT, PEAK_DB = 0.02, 0.26, 0.003, 0.07, -4.0
SR = 44100

def main():
    src = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else 'sounds'
    os.makedirs(out, exist_ok=True)
    tmp = tempfile.mktemp(suffix='.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ac', '1', '-ar', str(SR), tmp], check=True)
    w = wave.open(tmp); a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768; w.close(); os.remove(tmp)
    for name, t in STEPS.items():
        i = int((t - PRE) * SR); seg = a[i:i + int(LEN * SR)].copy()
        fi, fo = int(FADE_IN * SR), int(FADE_OUT * SR)
        seg[:fi] *= np.linspace(0, 1, fi); seg[-fo:] *= np.linspace(1, 0, fo)
        seg *= 10 ** (PEAK_DB / 20) / max(1e-6, abs(seg).max())
        raw = tempfile.mktemp(suffix='.wav'); w = wave.open(raw, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((seg * 32767).astype(np.int16).tobytes()); w.close()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-codec:a', 'libmp3lame', '-q:a', '4', os.path.join(out, name + '.mp3')], check=True)
        os.remove(raw); print(name, 'from', t, 's')

if __name__ == '__main__':
    main()
