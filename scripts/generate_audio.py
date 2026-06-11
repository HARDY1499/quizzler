#!/usr/bin/env python3
"""Quizzler chiptune generator - NES-style square/triangle/noise synthesis."""
import numpy as np, wave

SR = 22050
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio')
os.makedirs(OUT, exist_ok=True)

NOTES = {'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
def f(name):
    if name == 'R': return 0.0
    n, octv = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTES[n] + (octv - 4) * 12 - 9) / 12)

def square(freq, dur, duty=0.5, vol=0.5, decay=3.0):
    t = np.arange(int(SR * dur)) / SR
    if freq == 0: return np.zeros(len(t))
    w = np.where((t * freq) % 1 < duty, 1.0, -1.0)
    env = np.exp(-t * decay)
    return w * env * vol

def tri(freq, dur, vol=0.5):
    t = np.arange(int(SR * dur)) / SR
    if freq == 0: return np.zeros(len(t))
    w = 2 * np.abs(2 * ((t * freq) % 1) - 1) - 1
    return w * vol

def noise(dur, vol=0.3, decay=18.0):
    t = np.arange(int(SR * dur)) / SR
    return np.random.uniform(-1, 1, len(t)) * np.exp(-t * decay) * vol

def seq(notes, beat, synth=square, **kw):
    """notes: list of (name, beats)"""
    return np.concatenate([synth(f(n), b * beat, **kw) for n, b in notes])

def save(name, data):
    data = data / max(1e-9, np.max(np.abs(data))) * 0.85
    pcm = (data * 32767).astype(np.int16)
    with wave.open(f'{OUT}/{name}.wav', 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(name, round(len(data)/SR, 1), 's')

def mix(*tracks):
    L = max(len(t) for t in tracks)
    out = np.zeros(L)
    for t in tracks: out[:len(t)] += t
    return out

# ---------------- THEME (menu) - 120 BPM, Am F C G, cheerful ----------------
B = 60 / 120 / 2  # 8th note
mel = [
    # Am
    ('A4',1),('C5',1),('E5',1),('C5',1),('A4',1),('C5',1),('E5',2),
    # F
    ('F4',1),('A4',1),('C5',1),('A4',1),('F4',1),('A4',1),('C5',2),
    # C
    ('G4',1),('C5',1),('E5',1),('G5',1),('E5',1),('C5',1),('G4',2),
    # G
    ('B4',1),('D5',1),('G5',1),('D5',1),('B4',1),('G4',1),('D5',2),
    # Am - variation
    ('E5',1),('D5',1),('C5',1),('B4',1),('A4',2),('C5',2),
    # F
    ('C5',1),('B4',1),('A4',1),('G4',1),('F4',2),('A4',2),
    # C
    ('E5',1),('F5',1),('G5',2),('E5',1),('C5',1),('G4',2),
    # G -> resolve
    ('D5',1),('B4',1),('G4',1),('B4',1),('D5',2),('R',2),
]
bass_pat = [('A2',2),('A2',2),('A2',2),('A2',2),('F2',2),('F2',2),('F2',2),('F2',2),
            ('C3',2),('C3',2),('C3',2),('C3',2),('G2',2),('G2',2),('G2',2),('G2',2)] * 2
harm = [(n, b) for n, b in mel]  # echo melody softly a 5th below where simple
melody = seq(mel, B, duty=0.5, vol=0.45, decay=2.0)
bass = seq(bass_pat, B, synth=tri, vol=0.4)
drums = np.concatenate([noise(B, vol=0.12 if i % 4 else 0.25) for i in range(64)])
save('theme', mix(melody, bass, drums))

# ---------------- BATTLE (match) - 160 BPM, Em C D B, driving ----------------
B2 = 60 / 160 / 2
mel2 = [
    ('E5',1),('E5',1),('G5',1),('E5',1),('B4',1),('E5',1),('G5',1),('A5',1),
    ('G5',1),('E5',1),('C5',1),('E5',1),('G5',2),('E5',2),
    ('A5',1),('G5',1),('F#5',1),('G5',1),('A5',1),('B5',1),('A5',1),('G5',1),
    ('F#5',1),('D5',1),('B4',1),('D5',1),('F#5',2),('D#5',2),
] * 2
bass2 = ([('E2',1),('E3',1)] * 4 + [('C2',1),('C3',1)] * 4 +
         [('D2',1),('D3',1)] * 4 + [('B1',1),('B2',1)] * 4) * 2
drums2 = np.concatenate([noise(B2, vol=0.3 if i % 4 == 0 else (0.18 if i % 2 == 0 else 0.08),
                               decay=14 if i % 4 == 0 else 25) for i in range(128)])
save('battle', mix(seq(mel2, B2, duty=0.25, vol=0.4, decay=4.0),
                   seq(bass2, B2, synth=tri, vol=0.45), drums2))

# ---------------- SFX ----------------
save('sfx_correct', seq([('C5',1),('E5',1),('G5',1),('C6',2)], 0.07, vol=0.6, decay=6))
save('sfx_wrong', mix(seq([('G3',1),('F#3',1),('F3',1),('E3',3)], 0.09, duty=0.25, vol=0.6, decay=4),
                      seq([('C#3',1),('C3',1),('B2',1),('A#2',3)], 0.09, duty=0.25, vol=0.4, decay=4)))
save('sfx_tick', square(f('A5'), 0.06, vol=0.4, decay=30))
save('sfx_match_found', seq([('G4',1),('C5',1),('E5',1),('G5',1),('E5',1),('G5',3)], 0.09, vol=0.6, decay=5))
save('sfx_victory', mix(
    seq([('C5',1),('C5',1),('C5',1),('C5',2),('A4',2),('B4',2),('C5',1),('B4',1),('C5',4)], 0.11, vol=0.5, decay=4),
    seq([('C3',2),('G3',2),('C3',2),('F3',2),('G3',2),('C3',4)], 0.11, synth=tri, vol=0.4)))
save('sfx_defeat', mix(
    seq([('E4',2),('D4',2),('C4',2),('B3',6)], 0.13, duty=0.25, vol=0.5, decay=3),
    seq([('A2',2),('G2',2),('F2',2),('E2',6)], 0.13, synth=tri, vol=0.4)))
save('sfx_countdown_go', seq([('C6',2),('R',1)], 0.1, vol=0.6, decay=8))
print('all done')
