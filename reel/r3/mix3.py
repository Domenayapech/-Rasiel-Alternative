"""Sound design + mix for reel 3 ("The Boy Without a Cloud"). Voice on top; CC0 SFX from reel/sfx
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

THUNDER = 'weather/oga_sfx100v2_thunder_01.ogg'
WIND = 'weather/wind_0595.ogg'
RAIN = 'weather/rain-on-concrete_1289.ogg'
STREET = 'ambience/cheerful-street_2372.ogg'
STEPS = 'footsteps/footsteps-shoe-on-concrete_0514.ogg'

# ---------- 0-5: the cloud town (cheerful street) ----------
bed(STREET, 0, at(6), gain_db=-2, fin=0.05, fout=0.8)
cue('magic_ui/glockenspiel_0920.ogg', at(1, 'sun', -0.1), 'sfx', -6, max_len=2.0)
cue('weather/oga_loop_rain.ogg', at(2, 'rains', -0.1), 'sfx', -4, max_len=2.2)
cue(THUNDER, at(3, 'thunder', -0.05), 'sfx', -10, max_len=1.6)
cue('whoosh/oga_sfx100v2_air_03.ogg', at(1, 0, -0.2), 'sfx', -8)
cue('whoosh/oga_sfx100v2_air_03.ogg', at(2, 0, -0.2), 'sfx', -8)
put_synth(synth_drone(at(6) - at(5), 49), at(5), 'ambience', -4)       # "no cloud at all"
# ---------- 6-7: kids tease ----------
bed('ambience/children-in-the-street_0370.ogg', at(6), at(8), gain_db=-4, fin=0.2, fout=0.6)
cue('human/laughter-of-children_1660.ogg', at(6, 'end', -0.3), 'sfx', -4, max_len=1.8)
# ---------- 8-9: kitchen ----------
bed('water/boiling-water_0149.ogg', at(8), at(10), gain_db=-6)
# ---------- 10-12: memories (held in) ----------
cue('animals/barking-dog-inside_0112.ogg', at(10, 'dog', 0.2), 'sfx', -8, max_len=1.5)
cue('ambience/applause-150-people_0019.ogg', at(11, 'race', 0.1), 'sfx', -8, max_len=2.5)
cue('horror/heart-beat_0218.ogg', at(12), 'sfx', -4, max_len=at(13) - at(12))
# ---------- 13-19: the storm ----------
bed(WIND, at(13), at(22), gain_db=-2, fin=1.2, fout=1.0)
put_synth(synth_drone(at(20) - at(13), 41), at(13), 'ambience', -2)
cue(THUNDER, at(14, 'huge', -0.1), 'hit', -6, max_len=3.5)
cue(THUNDER, at(15, 'darker', 0), 'hit', -4, max_len=3.5)
cue(THUNDER, at(16, 'thunder', 0.1), 'hit', -2, max_len=4)
cue('doors/oga_slam_02.ogg', at(16, 'outside', 0.1), 'sfx', -8)
cue('weather/oga_sfx100v2_thunder_01.ogg', at(19, 2, 0), 'hit', 0, max_len=4)
put_synth(synth_boom(2.0, 60, 30), at(19, 2, 0), 'hit', -2)
# ---------- 20-21: search ----------
cue(STEPS, at(20), 'sfx', -6, max_len=at(22) - at(20))
cue('doors/door-knock_0095.ogg', at(21, 'house', 0), 'sfx', -6, max_len=1.2)
# ---------- 22-24: it follows him ----------
cue(STEPS, at(22, 'walked'), 'sfx', -4, max_len=at(23) - at(22, 'walked'))
cue(THUNDER, at(22, 'storm', 0), 'hit', -4, max_len=3)
t = at(23)
while t < at(23, 'end') - 0.2:
    cue(f'footsteps/oga_sfx100v2_footstep_wet_0{int(t * 7) % 3 + 1}.ogg', t, 'hit', -6); t += 0.27
cue(THUNDER, at(23, 'followed'), 'hit', -2, max_len=3)
cue('horror/heart-beat_0218.ogg', at(24), 'sfx', -2, max_len=at(25) - at(24))
put_synth(synth_riser(1.6), at(24, 'understood', -1.4), 'sfx', -4)
# ---------- 25-27: reveal ----------
put_synth(synth_drone(at(28) - at(25), 55), at(25), 'ambience', -2)
cue('bells_chimes/dreamcatcher_0040.ogg', at(26), 'sfx', -10, max_len=at(27) - at(26))
put_synth(synth_riser(1.2), at(27, 0, -1.2), 'sfx', -2)
put_synth(synth_boom(2.6, 65, 28), at(27, 3, -0.05), 'hit', 2)
cue(THUNDER, at(27, 3, 0), 'hit', 2, max_len=4.5)
# ---------- 28-31: let it out, the rain ----------
bed(WIND, at(28), at(29, 'end'), gain_db=-6, fin=0.4, fout=1.2)
cue(THUNDER, at(29, 'cried', 0.3), 'hit', -6, max_len=4)
bed(RAIN, at(29, 'cried', 0.2), at(32, 'over', 0.4), gain_db=2, fin=1.2, fout=1.5)
bed('weather/rain-on-puddle_1290.ogg', at(30), at(32, 'over', 0.4), gain_db=-4, fin=1.0, fout=1.5)
cue(STEPS, at(31, 'outside'), 'sfx', -6, max_len=2.5)
# ---------- 32-35: laugh, rainbow, warm pad to the end ----------
END = T['total']
C, F, G, Am = [261.6, 329.6, 392.0], [261.6, 349.2, 440.0], [246.9, 293.7, 392.0], [220.0, 261.6, 329.6]
pad = synth_pad(END - at(31) + 0.4, [C, Am, F, G, C, F, G, C])
put(mus, fit_sfx(pad, SR, VR, 'ambience', fade_out=0), at(31), 10 ** (-4 / 20))
cue('human/laughing-boy-of-16-months_0980.ogg', at(32, 'laughed', 0.1), 'sfx', -12, max_len=1.5)
cue('magic_ui/glockenspiel_0920.ogg', at(33, 'rainbow', -0.2), 'sfx', -2, max_len=3)
bed('ambience/city-garden-atmosphere_2457.ogg', at(33), END + 0.4, gain_db=-6, fin=1.0, fout=1.0)
cue('bells_chimes/oga_bell_02.ogg', at(34, 'sunny', 0), 'sfx', -6)
cue('whoosh/oga_sfx100v2_air_01.ogg', at(35, 0, -0.3), 'sfx', -6)

mix = voice + duck(fx, voice, SR) + duck(amb, voice, SR, -6) + duck(mus, voice, SR, -4)
mix = mix / max(1e-6, np.abs(mix).max()) * 0.95
sf.write(os.path.join(B, 'mix.wav'), mix, SR)
print('mix ok', round(len(mix) / SR, 1), 's; voice rms', round(20 * np.log10(VR), 1), 'fx rms', round(20 * np.log10(active_rms(fx + amb + mus, SR)), 1))
