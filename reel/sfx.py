"""Synthesized horror sound design + mix with voice. Writes build/mix.wav"""
import json, os
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, 'build')
SR = 44100
T = json.load(open(os.path.join(B, 'timing.json')))
L = {l['shot']: l for l in T['lines']}
N = int((T['total'] + 0.5) * SR)
mix = np.zeros(N); rng = np.random.default_rng(3)
t = np.arange(N) / SR

def add(sig, at, gain=1.0):
    i = int(at * SR); j = min(N, i + len(sig))
    if i < N: mix[i:j] += sig[: j - i] * gain
def env(n, a=0.005, r=0.2):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, max(1, na)); e[-nr:] *= np.exp(-np.linspace(0, 6, nr)); return e
def lowpass(x, k):  # crude one-pole
    y = np.zeros_like(x); a = k
    for i in range(1, len(x)): y[i] = y[i - 1] + a * (x[i] - y[i - 1])
    return y
def tone(f, d, typ='sin'):
    tt = np.arange(int(d * SR)) / SR
    return np.sin(2 * np.pi * f * tt) if typ == 'sin' else np.sign(np.sin(2 * np.pi * f * tt))
def noise(d): return rng.standard_normal(int(d * SR))
def seg(name, a=0, b=None):
    l = L[name]; return l['start'] + a, (l['end'] if b is None else l['start'] + b)

# ---- drone bed with intensity curve ----
pts = [(0, .35), (L['patryk_intro']['start'], .25), (L['mirror_early_smile']['start'], .5), (L['bath_smile']['start'], .2), (L['street_puddle']['start'], .35),
       (L['window_smile']['start'], .6), (L['blackout']['start'], .7), (L['hall_mirror_glow']['start'], .8), (L['patryk_freeze']['start'], 1.0),
       (L['hall_stop']['start'], 1.0), (L['hall_stop']['end'] - 0.3, 0.0), (L['empty_hall']['start'] + 0.2, .3), (L['words_change']['start'], .6),
       (L['thank_you']['start'], .9), (L['lights_on']['start'], .05), (L['fake_smile']['start'], .4), (L['trapped']['start'], .8), (T['total'] - 1.2, .9), (T['total'] - 0.9, 0)]
curve = np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t)
drone = (np.sin(2 * np.pi * 55 * t) + 0.7 * np.sin(2 * np.pi * 55.7 * t) + 0.5 * np.sin(2 * np.pi * 82.4 * t + np.sin(2 * np.pi * 0.2 * t))
         + 0.25 * np.sin(2 * np.pi * 116.5 * t) + 0.15 * np.sin(2 * np.pi * 233.1 * t * (1 + 0.002 * np.sin(2 * np.pi * 0.3 * t))))
air = lowpass(rng.standard_normal(N), 0.02) * 4
mix += (drone * 0.05 + air * 0.03) * curve * lfo

# eerie music-box melody (first act, light & wrong)
mel = [72, 75, 79, 78, 72, 75, 74, 71]
s0, s1 = 0.2, L['blackout']['start']
k = 0; x = s0
while x < s1:
    f = 440 * 2 ** ((mel[k % len(mel)] - 69) / 12) * (0.985 if k % 5 == 4 else 1)
    n = tone(f, 1.2) * 0.6 + tone(f * 2.01, 1.2) * 0.25; n *= np.exp(-np.linspace(0, 7, len(n)))
    add(n, x, 0.05); x += 0.55; k += 1

# ---- stingers ----
def stinger(at, g=0.5):
    d = 2.2; tt = np.arange(int(d * SR)) / SR
    s = sum(np.sin(2 * np.pi * f * tt * (1 - 0.04 * tt)) for f in [61.7, 311, 329.6, 466, 493.9, 987]) / 4
    s += noise(d) * 0.6 * np.exp(-tt * 6)
    add(s * np.exp(-tt * 1.8), at, g)
stinger(L['mirror_early_smile']['start'] + 0.25, 0.35)
ws = L['window_smile']; stinger(ws['start'] + (ws['end'] - ws['start']) * 1 / 1.8 + 0.2, 0.45)
stinger(L['mirror_write']['start'] + 1.2, 0.3)
sp = L['spin']; stinger(sp['start'] + (sp['end'] - sp['start']) * 1.2 / 2.2, 0.7)
stinger(L['thank_you']['start'] + 0.1, 0.55)
fs = L['fake_smile']; stinger(fs['start'] + (fs['end'] - fs['start']) / 2.3 + 0.9, 0.6)
stinger(T['total'] - 1.2, 0.8)

# whoosh on the spin
d = 0.6; w = lowpass(noise(d), 0.15) * np.sin(np.linspace(0, np.pi, int(d * SR))) ** 2
add(w * 3, sp['start'] + (sp['end'] - sp['start']) * 1.2 / 2.2 - 0.2, 0.5)

# power-down at blackout
bo = L['blackout']['start'] + 2.0; d = 1.5; tt = np.arange(int(d * SR)) / SR
pd = np.sin(2 * np.pi * np.cumsum(np.linspace(120, 20, len(tt))) / SR) * np.exp(-tt * 1.5); add(pd, bo, 0.5)
add(noise(0.08) * env(int(0.08 * SR), 0.001, 0.05), bo, 0.5)

# flashlight click
c = np.concatenate([noise(0.01) * 0.8, np.zeros(400), noise(0.008) * 0.5]); add(c, L['hall_flashlight']['start'] + 0.6, 0.6)

# heartbeat (freeze .. footsteps)
a, b = L['patryk_freeze']['start'], L['hall_behind']['start'] + 1
def thump(f=50, d=0.25, g=1):
    tt = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * f * tt * (1 - 0.5 * tt)) * np.exp(-tt * 18) * g
x = a
while x < b: add(thump(48), x, 0.9); add(thump(44, g=0.7), x + 0.18, 0.9); x += 1 / 2.2

# footsteps: slow, heavy, getting closer
a, b = L['hall_behind']['start'] + 0.6, L['hall_stop']['start'] + 1.8
x = a; i = 0; n_total = (b - a) / 0.85
while x < b:
    g = 0.25 + 0.75 * (i / n_total)
    st = thump(70, 0.35) + lowpass(noise(0.35), 0.08) * np.exp(-np.linspace(0, 10, int(0.35 * SR))) * 2
    add(st, x, g * 0.8); x += 0.85; i += 1

# knocks on word times
for wd in L['door_knock']['words'][:3]:
    kn = thump(110, 0.3) + lowpass(noise(0.3), 0.3) * np.exp(-np.linspace(0, 25, int(0.3 * SR))) * 1.5
    add(kn, wd['s'] - 0.05, 1.0)

# clock ticks + fridge hum (normal house)
a, b = seg('normal_house'); x = a
while x < b: add(noise(0.01) * env(int(0.01 * SR), 0.0005, 0.008), x, 0.25); x += 1.0
i0, i1 = int(a * SR), int(b * SR); mix[i0:i1] += np.sin(2 * np.pi * 60 * t[i0:i1]) * 0.015

# glass pounding, muffled (trapped + outro)
a, b = L['trapped']['start'], T['total'] - 1.3; x = a + 0.2
while x < b:
    add(lowpass(thump(90, 0.3) + noise(0.3) * np.exp(-np.linspace(0, 30, int(0.3 * SR))), 0.08) * 3, x, 0.35); x += np.pi / 7 * 2
# end glitch burst
add(noise(0.5) * (np.sign(np.sin(np.linspace(0, 80, int(0.5 * SR)))) * 0.5 + 0.5), T['total'] - 1.25, 0.25)

# ---- voice ----
v, vsr = sf.read(os.path.join(B, 'voice.wav'))
vi = np.interp(np.arange(int(len(v) * SR / vsr)) / SR, np.arange(len(v)) / vsr, v)
vv = np.zeros(N); vv[: min(N, len(vi))] = vi[:N]
# duck bed under voice
venv = lowpass(np.abs(vv), 0.0005) * 8
duck = 1 / (1 + np.clip(venv, 0, 2) * 0.6)
out = mix * duck + vv * 1.35
out = np.tanh(out * 1.1) * 0.9
out /= max(1e-6, np.abs(out).max() / 0.95)
sf.write(os.path.join(B, 'mix.wav'), np.stack([out, out], 1), SR)
print('ok', len(out) / SR)
