"""Voiceover: Kokoro am_adam, per-phrase emotion, then x1.35 tempo with raised pitch.
Writes build/voice.wav and build/timing.json (line + word timings)."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

MODELS = sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(HERE, 'build'); os.makedirs(B, exist_ok=True)
SR = 24000
k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))

# speed (kokoro), extra tempo, pitch factor, volume, vibrato (f,d), pause after chunk / line (s), highpass
EMO = {
 'whisper': dict(sp=0.82, pitch=0.97, vol=0.55, vib=None, gap=0.45, end=0.70, hp=250),
 'calm':    dict(sp=0.95, pitch=1.00, vol=0.85, vib=None, gap=0.25, end=0.35, hp=0),
 'uneasy':  dict(sp=0.90, pitch=0.98, vol=0.80, vib=(5, 0.05), gap=0.35, end=0.50, hp=0),
 'shock':   dict(sp=1.08, pitch=1.08, vol=1.15, vib=None, gap=0.30, end=0.70, hp=0),
 'happy':   dict(sp=1.10, pitch=1.07, vol=1.00, vib=None, gap=0.18, end=0.25, hp=0),
 'fear':    dict(sp=1.05, pitch=1.03, vol=0.85, vib=(7, 0.12), gap=0.25, end=0.40, hp=0),
 'terror':  dict(sp=1.15, pitch=1.06, vol=1.00, vib=(8, 0.20), gap=0.20, end=0.35, hp=0),
 'sad':     dict(sp=0.80, pitch=0.93, vol=0.65, vib=None, gap=0.55, end=0.90, hp=0),
 'relief':  dict(sp=1.05, pitch=1.03, vol=0.90, vib=(6, 0.06), gap=0.22, end=0.35, hp=0),
 'creepy':  dict(sp=0.82, pitch=0.92, vol=0.85, vib=None, gap=0.50, end=0.60, hp=0),
}
GLOBAL_TEMPO, GLOBAL_PITCH = 1.35, 1.08

def chunks(text):
    parts = re.split(r'(?<=\.\.\.)\s+|(?<=[.!?])\s+', text)
    return [p.strip() for p in parts if p.strip()]

def trim(a, thr=0.01):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0: return a
    return a[max(0, idx[0] - 240): idx[-1] + 480]

def fx(a, e):
    i, o = os.path.join(B, '_i.wav'), os.path.join(B, '_o.wav')
    sf.write(i, a, SR)
    f = [f"rubberband=tempo={GLOBAL_TEMPO}:pitch={GLOBAL_PITCH * e['pitch']}:formant=preserved"]
    if e['vib']: f.append(f"vibrato=f={e['vib'][0]}:d={e['vib'][1]}")
    if e['hp']: f.append(f"highpass=f={e['hp']},treble=g=4")
    f.append(f"volume={e['vol']}")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', i, '-af', ','.join(f), '-ar', str(SR), o], check=True)
    return sf.read(o)[0].astype(np.float32)

script = json.load(open(os.path.join(HERE, 'script.json')))
out, t, timing = [np.zeros(int(0.15 * SR), np.float32)], 0.15, []
for li, line in enumerate(script['lines']):
    e = EMO[line['emo']]
    L = dict(i=li, shot=line['shot'], emo=line['emo'], start=t, words=[])
    for c in chunks(line['t']):
        a, _ = k.create(c, voice='am_adam', speed=e['sp'], lang='en-us')
        a = fx(trim(a), e)
        a = trim(a, 0.005)
        dur = len(a) / SR
        words = c.split()
        w = np.array([len(re.sub(r'[^\w]', '', x)) + 2 for x in words], float)
        edges = np.concatenate([[0], np.cumsum(w) / w.sum()]) * dur
        for wi, word in enumerate(words):
            L['words'].append(dict(w=word.replace('Patrick', 'Patryk'), s=t + edges[wi], e=t + edges[wi + 1]))
        out.append(a); t += dur
        out.append(np.zeros(int(e['gap'] * SR), np.float32)); t += e['gap']
    extra = e['end'] - e['gap']
    out.append(np.zeros(int(max(0, extra) * SR), np.float32)); t += max(0, extra)
    L['end'] = t
    timing.append(L)
    print(f"{li:2d} {L['start']:6.2f}-{t:6.2f} {line['emo']:8s} {line['t'][:50]}")

v = np.concatenate(out)
sf.write(os.path.join(B, 'voice.wav'), v, SR)
json.dump(dict(total=t + 1.0, lines=timing), open(os.path.join(B, 'timing.json'), 'w'), indent=1)
print('TOTAL', round(t, 2))
