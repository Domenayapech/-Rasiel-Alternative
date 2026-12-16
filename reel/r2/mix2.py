"""Sound design + mix for reel 2. Voice on top; real SFX from reel/sfx (CC0) under it,
levels/ducking from tools/mix.py. Writes build/mix.wav (44.1 kHz stereo-ready mono)."""
import json, os, sys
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
fx = np.zeros(N); amb = np.zeros(N)

def at(li, w=None, off=0.0):
    """time of line li start (w=None), word index w start, or 'end' of line"""
    if w is None: return L[li]['start'] + off
    if w == 'end': return L[li]['end'] + off
    return L[li]['words'][w]['s'] + off

def put(track, x, t, gain=1.0):
    i = int(t * SR); x = x[: max(0, N - i)]
    if i < 0: x = x[-i:]; i = 0
    track[i:i + len(x)] += x * gain

def S(name):
    return load(os.path.join(SFX, name), SR).astype(np.float64)

def cue(name, t, kind='sfx', gain_db=0.0, max_len=None, fade=0.3, start=0.0):
    x = S(name)[int(start * SR):]
    x = fit_sfx(x, SR, VR, kind, fade_out=fade, max_len=max_len)
    put(fx, x, t, 10 ** (gain_db / 20))

def bed(name, t0, t1, kind='ambience', gain_db=0.0, fin=0.4, fout=0.6, start=0.0):
    """looped ambience between t0..t1 with fades"""
    x = S(name)[int(start * SR):]; n = int((t1 - t0) * SR)
    if n <= 0: return
    reps = int(np.ceil(n / len(x))); y = np.tile(x, reps)[:n]
    y = fit_sfx(y, SR, VR, kind, fade_out=0)
    e = np.ones(n); a, b = int(fin * SR), int(fout * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[-b:] *= np.linspace(1, 0, b)
    put(amb, y * e, t0, 10 ** (gain_db / 20))

def synth_boom(dur=2.2, f0=70, f1=32):
    t = np.arange(int(dur * SR)) / SR
    f = f0 * (f1 / f0) ** (t / dur); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 2.2) + 0.25 * np.random.default_rng(1).normal(size=len(t)) * np.exp(-t * 18)
    return x
def synth_drone(dur, base=55):
    t = np.arange(int(dur * SR)) / SR
    x = sum(np.sin(2 * np.pi * base * k * (1 + 0.003 * np.sin(2 * np.pi * 0.11 * t * k)) * t) / k for k in (1, 1.5, 2, 3))
    return x * (0.7 + 0.3 * np.sin(2 * np.pi * 0.07 * t))
def synth_riser(dur=2.5):
    t = np.arange(int(dur * SR)) / SR
    n = np.random.default_rng(2).normal(size=len(t))
    n = librosa.effects.preemphasis(n) * (t / dur) ** 2
    s = np.sin(2 * np.pi * np.cumsum(200 + 900 * (t / dur) ** 2) / SR) * (t / dur) ** 3 * 0.5
    return n * 0.5 + s

def put_synth(x, t, kind, gain_db=0.0, track=None):
    x = fit_sfx(x, SR, VR, kind, fade_out=0.2)
    put(fx if track is None else track, x, t, 10 ** (gain_db / 20))

# ---------------- timeline ----------------
F = at(0, 8)                                  # the freeze ("stops")
RAIN = 'weather/rain-on-concrete_1289.ogg'
TICK = 'clock_mechanical/grandfather-clock-ticking_1567.ogg'
# 0. hook: rain + ticking, midnight bell on "midnight", freeze = hard silence
bed(RAIN, 0, F, gain_db=6, fin=0.05, fout=0.04)
bed(TICK, 0, F, kind='ambience', gain_db=6, fin=0.05, fout=0.04)
cue('bells_chimes/bell-1-o-clock_3446.ogg', at(0, 6, -0.1), 'hit', -2, max_len=6)
cue('whoosh/oga_sfx100v2_air_01.ogg', F - 0.35, 'sfx', 0)
put_synth(synth_boom(2.5, 60, 28), F, 'hit', 0)
# frozen world: slow ticking + drone, lines 1..5 and the whole frozen night
FROZEN_END = at(29)                           # town comes back to life
bed(TICK, F + 0.6, at(6), gain_db=-4)
put_synth(synth_drone(at(6) - F), F + 0.3, 'ambience', 2)
# 2. montage cut whooshes
for w in (0, 2, 7):
    cue('whoosh/oga_sfx100v2_air_03.ogg', at(2, w, -0.15), 'sfx', -4)
# 6. bed: alarm clock ticks then stops
cue('clock_mechanical/clock_0007.ogg', at(6), 'sfx', -2, max_len=1.6)
# 7-8 kitchen frozen: quiet heartbeat; blink -> pot boils again
cue('horror/heart-beat_0218.ogg', at(7, 3), 'sfx', -6, max_len=5)
bed('water/boiling-water_0149.ogg', at(8, 'end', -0.3), at(11), gain_db=0)
# 10. mom_hug -> storm flashback with thunder
cue('weather/oga_sfx100v2_thunder_01.ogg', at(10, 11), 'hit', -2, max_len=4)
# 11. sneak out: creaky door
cue('doors/creaking-closet-door_0305.ogg', at(11, 0), 'sfx', -2, max_len=2.5)
# frozen night bed from line 11 to the tower
bed(TICK, at(11), at(21), gain_db=-6)
put_synth(synth_drone(at(29) - at(11), 49), at(11), 'ambience', 0)
# 12. fun: tiny ping on the raindrop, spring on the fry
cue('bells_chimes/oga_bell_02.ogg', at(12, 1, 0.1), 'sfx', -4)
cue('clock_mechanical/oga_spring_05.ogg', at(12, 'end', -0.9), 'sfx', -4)
# 13. lamps flicker
cue('clock_mechanical/electric-switch_0026.ogg', at(13, 3), 'sfx', -4, max_len=1.2)
# 15-16 stranger: slow footsteps + heartbeat
cue('footsteps/footsteps-shoe-on-concrete_0514.ogg', at(15), 'sfx', -2, max_len=at(17) - at(15))
cue('horror/heart-beat_0218.ogg', at(16), 'sfx', -2, max_len=at(18) - at(16) + 0.5)
# 17 he turns: sting
put_synth(synth_riser(1.6), at(17, 7, -1.6), 'sfx', -2)
put_synth(synth_boom(), at(17, 7, -0.05), 'hit', 2)
# 19 run: fast wet footsteps
t = at(19)
while t < at(20, 'end') - 0.4:
    cue(f'footsteps/oga_sfx100v2_footstep_wet_0{int(t * 7) % 3 + 1}.ogg', t, 'hit', -6); t += 0.27
# 20 run_corner: he's already there -> boom
put_synth(synth_boom(1.8, 90, 40), at(20, 'end', -1.4), 'hit', 0)
# 21 tower: heavy door shut
cue('doors/oga_door_close_03.ogg', at(21, 'end', -0.6), 'hit', 0)
# 22-28 inside: machine bed + ratchet when the key turns
bed('clock_mechanical/oga_sfx100v2_loop_machine_02.ogg', at(22), at(29), gain_db=-2)
cue('clock_mechanical/large-ratchet_0795.ogg', at(22, 16), 'sfx', -4, max_len=3)
# 28 "Once. Twice." ratchet clicks on the words, then chime
cue('clock_mechanical/large-ratchet_0795.ogg', at(28, 11, -0.1), 'hit', -2, max_len=0.8, start=2.0)
cue('clock_mechanical/large-ratchet_0795.ogg', at(28, 12, -0.1), 'hit', -2, max_len=0.8, start=4.0)
cue('clock_mechanical/2-pendulum-chimes_3361.ogg', at(28, 'end', -0.2), 'sfx', 0, max_len=5)
# 29 alive again: rain swells back, bus, laughter
put_synth(synth_riser(1.2), at(29, 0, -1.2), 'sfx', -6)
bed(RAIN, at(29), at(35, 'end') + 1.0, gain_db=6, fin=0.3, fout=1.5)
cue('vehicles/bus-horn_3594.ogg', at(29, 13), 'sfx', -2, max_len=1.5)
cue('human/laughter-of-children_1660.ogg', at(29, 16), 'sfx', -2, max_len=2.0)
# 30 walk home: wet steps
t = at(30)
while t < at(30, 'end'):
    cue(f'footsteps/oga_sfx100v2_footstep_wet_0{int(t * 5) % 3 + 1}.ogg', t, 'sfx', -2); t += 0.45
# 31-33 the key: heartbeat, then a slow wind-up ticking
cue('horror/heart-beat_0218.ogg', at(31, 8), 'sfx', -2, max_len=at(33) - at(31, 8))
cue('clock_mechanical/clock_0007.ogg', at(33, 0), 'sfx', 2, max_len=at(35, 'end') - at(33) + 1.5)
put_synth(synth_boom(2.6, 55, 26), at(33, 1), 'hit', 2)
# 34 twist: one deep pendulum chime
cue('clock_mechanical/1-pendulum-chime_3360.ogg', at(34, 13), 'sfx', 0, max_len=6)

mix = voice + duck(fx, voice, SR) + duck(amb, voice, SR, -6)
mix = mix / max(1e-6, np.abs(mix).max()) * 0.95
sf.write(os.path.join(B, 'mix.wav'), mix, SR)
print('mix ok', round(len(mix) / SR, 1), 's; voice rms', round(20 * np.log10(VR), 1), 'fx rms', round(20 * np.log10(active_rms(fx + amb, SR)), 1))
