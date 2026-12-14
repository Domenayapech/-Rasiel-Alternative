"""Sound design + mix for reel 4 ("The Boy Who Wanted to Fly"). Voice on top; CC0 SFX from reel/sfx
under it, levels/ducking from tools/mix.py. Writes build/mix.wav."""
import json, os, re, sys
import numpy as np, soundfile as sf, librosa
H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, 'build')
sys.path.insert(0, os.path.join(H, '..', 'tools'))
from sfx_lib import load
from mix import fit_sfx, duck, active_rms
SR = 44100
SFX = os.path.join(H, '..', 'sfx')
T = json.load(open(os.path.join(B, 'timing.json'))); L = T['lines']
voice = librosa.resample(sf.read(os.path.join(B, 'voice.wav'))[0].astype(np.float64), orig_sr=24000, target_sr=SR)
N = int((T['total'] + 0.5) * SR)
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
VR = active_rms(voice, SR)
fx = np.zeros(N); amb = np.zeros(N); mus = np.zeros(N)
norm = lambda w: re.sub(r'[^a-z]', '', w.lower())

def at(li, w=None, off=0.0):
    """line li start; w = word index, a word (first match), or 'end'"""
    l = L[li]
    if w is None: return l['start'] + off
    if w == 'end': return l['end'] + off
    if isinstance(w, str):
        for x in l['words']:
            if norm(x['w']) == w: return x['s'] + off
        raise KeyError((li, w))
    return l['words'][w]['s'] + off

def put(track, x, t, gain=1.0):
    i = int(t * SR); x = x[: max(0, N - i)]
    if i < 0: x = x[-i:]; i = 0
    track[i:i + len(x)] += x * gain

S = lambda name: load(os.path.join(SFX, name), SR).astype(np.float64)

def cue(name, t, kind='sfx', gain_db=0.0, max_len=None, fade=0.3, start=0.0):
    x = S(name)[int(start * SR):]
    put(fx, fit_sfx(x, SR, VR, kind, fade_out=fade, max_len=max_len), t, 10 ** (gain_db / 20))

def bed(name, t0, t1, kind='ambience', gain_db=0.0, fin=0.4, fout=0.6, start=0.0, track=None):
    x = S(name)[int(start * SR):]; n = int((t1 - t0) * SR)
    if n <= 0: return
    y = np.tile(x, int(np.ceil(n / len(x))))[:n]
    y = fit_sfx(y, SR, VR, kind, fade_out=0)
    e = np.ones(n); a, b = int(fin * SR), int(fout * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[-b:] *= np.linspace(1, 0, b)
    put(amb if track is None else track, y * e, t0, 10 ** (gain_db / 20))

def synth_boom(dur=2.2, f0=70, f1=32):
    t = np.arange(int(dur * SR)) / SR
    f = f0 * (f1 / f0) ** (t / dur); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 2.2) + 0.25 * np.random.default_rng(1).normal(size=len(t)) * np.exp(-t * 18)
def synth_drone(dur, base=55):
    t = np.arange(int(dur * SR)) / SR
    x = sum(np.sin(2 * np.pi * base * k * (1 + 0.003 * np.sin(2 * np.pi * 0.11 * t * k)) * t) / k for k in (1, 1.5, 2, 3))
    return x * (0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * t))
def synth_riser(dur=2.5):
    t = np.arange(int(dur * SR)) / SR
    n = librosa.effects.preemphasis(np.random.default_rng(2).normal(size=len(t))) * (t / dur) ** 2
    return n * 0.5 + np.sin(2 * np.pi * np.cumsum(200 + 900 * (t / dur) ** 2) / SR) * (t / dur) ** 3 * 0.5
def synth_pad(dur, chords, fin=1.5, fout=2.0):
    """soft warm major pad: list of chords (Hz lists), evenly spread over dur"""
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n); seg = n // len(chords)
    for ci, ch in enumerate(chords):
        a, b = ci * seg, n if ci == len(chords) - 1 else (ci + 1) * seg
        tt = t[a:b]; y = sum(np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.5) for f in ch)
        e = np.ones(b - a); k = min(int(0.4 * SR), (b - a) // 3); e[:k] = np.linspace(0, 1, k); e[-k:] = np.linspace(1, 0, k)
        x[a:b] += y * e
    e = np.ones(n); x *= e
    x[: int(fin * SR)] *= np.linspace(0, 1, int(fin * SR)); x[-int(fout * SR):] *= np.linspace(1, 0, int(fout * SR))
    return x * (1 + 0.15 * np.sin(2 * np.pi * 0.25 * t))

def put_synth(x, t, kind, gain_db=0.0, track=None):
    put(fx if track is None else track, fit_sfx(x, SR, VR, kind, fade_out=0.2), t, 10 ** (gain_db / 20))

WIND = 'weather/wind_0595.ogg'
NIGHT = 'ambience/paris-by-night_0680.ogg'
CROWD = 'ambience/spanish-crowd_0825.ogg'
FOREST = 'ambience/forest_0100.ogg'
END = T['total']
Am, F, C, G, Em, Dm = [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [261.6, 329.6, 392.0], [196.0, 246.9, 293.7], [164.8, 196.0, 246.9], [146.8, 174.6, 220.0]
def pad(t0, t1, chords, gain_db=-4):
    x = synth_pad(t1 - t0, chords); put(mus, fit_sfx(x, SR, VR, 'ambience', fade_out=0), t0, 10 ** (gain_db / 20))

# ---------- 0-2: lantern night in the square ----------
bed(NIGHT, 0, at(3), gain_db=-4, fin=0.05, fout=0.6)
bed(CROWD, 0, at(2), gain_db=-8, fin=0.05, fout=0.8)
cue('ambience/applause-150-people_0019.ogg', at(0, 'fly', 0.1), 'sfx', -12, max_len=2.5)
pad(0, at(2), [C, G, Am, F], -6)
cue('magic_ui/glockenspiel_0920.ogg', at(1, 'stars', -0.1), 'sfx', -8, max_len=2.0)
cue('whoosh/oga_sfx100v2_air_03.ogg', at(2, 'falls', -0.1), 'sfx', -6)
put_synth(synth_drone(at(3) - at(2), 49), at(2), 'ambience', -6)
# ---------- 3-8: Patryk, the birthday ----------
bed(NIGHT, at(3), at(9), gain_db=-6)
cue('human/laughter-of-children_1660.ogg', at(5, 'fly', 0.2), 'sfx', -8, max_len=1.6)
cue('objects/felt-coloring_1426.ogg', at(6, 'wrote', 0), 'sfx', -8, max_len=2.5)
bed(CROWD, at(7), at(9, 'end'), gain_db=-8, fin=0.5, fout=1.0)
# ---------- 9-13: release, wind, fall ----------
cue('ambience/applause-300-people_0020.ogg', at(9, 'go', 0.2), 'sfx', -10, max_len=3.5)
pad(at(9), at(10), [C, G], -6)
bed(WIND, at(10), at(12, 'end'), gain_db=0, fin=0.3, fout=1.0)
put_synth(synth_riser(1.2), at(10, 'changed', -1.0), 'sfx', -6)
cue('objects/newspaper-is-torn_0671.ogg', at(11, 'shook', 0), 'sfx', -8, max_len=1.2)
cue('fire/cigarette-ignition_2131.ogg', at(11, 'out', -0.1), 'sfx', -6, max_len=0.6, start=0.4)
put_synth(synth_boom(1.8, 70, 34), at(11, 'fell', 0), 'hit', -4)
put_synth(synth_drone(at(15) - at(12), 44), at(12), 'ambience', -6)
# ---------- 14: bedroom ----------
cue('clock_mechanical/grandfather-clock-ticking_1567.ogg', at(14), 'sfx', -10, max_len=at(15) - at(14))
# ---------- 15-19: the forest ----------
bed(FOREST, at(15), at(23), gain_db=-4, fin=0.6, fout=1.0)
cue('animals/owls_0429.ogg', at(16, 'cold', 0), 'sfx', -10, max_len=3)
cue('impact_wood/steps-on-the-twigs_1301.ogg', at(15, 'went', 0), 'sfx', -6, max_len=at(17) - at(15, 'went'))
put_synth(synth_riser(1.4), at(17, 0, -1.3), 'sfx', -6)
cue('magic_ui/glockenspiel_0920.ogg', at(17, 'thousands', 0), 'sfx', -4, max_len=3)
pad(at(17), at(20), [Am, F, C, G], -6)
cue('objects/news-paper-pages_1250.ogg', at(19, 0, -0.2), 'sfx', -10, max_len=2.5)
# ---------- 20-24: the keeper, building ----------
cue('impact_wood/steps-on-the-twigs_1301.ogg', at(20, 0, -0.8), 'sfx', -10, max_len=1.5)
pad(at(20), at(23), [Dm, Am, F, G], -8)
cue('doors/creaking-barn-door_0539.ogg', at(23, 'string', -0.2), 'sfx', -10, max_len=2)
cue('objects/news-paper-pages_1250.ogg', at(23, 'lantern', 0), 'sfx', -10, max_len=2)
cue('fire/cigarette-ignition_2131.ogg', at(24, 'lit', -0.1), 'sfx', -4, max_len=1.5)
put_synth(synth_riser(2.0), at(24, 'end', -1.6), 'sfx', -6)
# ---------- 25-28: flight ----------
pad(at(25), at(29, 'end'), [C, G, Am, F, C, G, F, C], -3)
bed(WIND, at(25), at(29), gain_db=-8, fin=0.5, fout=1.0)
cue('doors/creaking-barn-door_0539.ogg', at(25, 0, 0), 'sfx', -10, max_len=1.5)
cue('ambience/applause-600-people_0021.ogg', at(27, 'looked', 0), 'sfx', -10, max_len=3.5)
# ---------- 29-32: the stars / twist ----------
put_synth(synth_drone(at(33) - at(30), 55), at(30), 'ambience', -4)
cue('bells_chimes/dreamcatcher_0040.ogg', at(29, 'close', 0), 'sfx', -8, max_len=at(31) - at(29, 'close'))
put_synth(synth_boom(2.2, 60, 30), at(30, 'lanterns', -0.05), 'hit', -4)
pad(at(31), at(33), [Am, Em, F, C], -6)
# ---------- 33: cta ----------
pad(at(33), END + 0.4, [C, F, G, C], -4)
cue('whoosh/oga_sfx100v2_air_01.ogg', at(33, 0, -0.3), 'sfx', -8)
cue('bells_chimes/oga_bell_02.ogg', at(33, 'comments', 0), 'sfx', -8)
mix = voice + duck(fx, voice, SR) + duck(amb, voice, SR, -6) + duck(mus, voice, SR, -4)
mix = mix / max(1e-6, np.abs(mix).max()) * 0.95
sf.write(os.path.join(B, 'mix.wav'), mix, SR)
print('mix ok', round(len(mix) / SR, 1), 's; voice rms', round(20 * np.log10(VR), 1), 'fx rms', round(20 * np.log10(active_rms(fx + amb + mus, SR)), 1))
