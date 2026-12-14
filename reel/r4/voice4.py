"""Voiceover for reel 4: character voices (tools/voice.py Cast), per-line cache,
word timings from faster-whisper. Writes build/voice.wav (24 kHz) + build/timing.json."""
import json, os, re, sys, hashlib
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(H, 'build'); C = os.path.join(B, 'lines')
os.makedirs(C, exist_ok=True)
sys.path.insert(0, os.path.join(H, '..', 'tools'))
END = {'calm': .35, 'happy': .25, 'excited': .22, 'sad': .7, 'fear': .4, 'whisper': .55, 'terror': .3, 'shout': .35, 'angry': .3, 'creepy': .6, 'surprise': .3}
script = json.load(open(os.path.join(H, 'script.json')))
cast = None; SR = 24000
from faster_whisper import WhisperModel
asr = WhisperModel('small.en', device='cpu', compute_type='int8')
import librosa
out, t, timing = [np.zeros(int(.2 * SR), np.float32)], .2, []
for i, L in enumerate(script['lines']):
    spoken = L['t'].replace('Patryk', 'Patrick')
    f = os.path.join(C, f"{i:02d}_" + hashlib.md5((L['who'] + L['emo'] + spoken + json.dumps(json.load(open(os.path.join(H, '..', 'voices', 'cast.json')))[L['who']])).encode()).hexdigest()[:8] + '.wav')
    if os.path.exists(f): a = sf.read(f)[0].astype(np.float32)
    else:
        if cast is None:
            from voice import Cast; cast = Cast()
        a = cast.say(L['who'], spoken, L['emo']); sf.write(f, a, SR)
    dur = len(a) / SR
    # word timings
    segs, _ = asr.transcribe(librosa.resample(a, orig_sr=SR, target_sr=16000), word_timestamps=True)
    ww = [w for s in segs for w in s.words]
    words = L['t'].split()
    if len(ww) == len(words): ts = [(w.start, w.end) for w in ww]
    else:
        wt = np.array([len(re.sub(r'[^\w]', '', x)) + 2 for x in words], float); e = np.concatenate([[0], np.cumsum(wt) / wt.sum()]) * dur
        ts = list(zip(e[:-1], e[1:]))
    T = dict(i=i, shot=L['shot'], who=L['who'], emo=L['emo'], start=t, words=[dict(w=w, s=t + s, e=t + e) for w, (s, e) in zip(words, ts)], aligned=len(ww) == len(words))
    out.append(a); t += dur
    g = END[L['emo']]; out.append(np.zeros(int(g * SR), np.float32)); t += g
    T['end'] = t; timing.append(T)
    print(f"{i:2d} {T['start']:6.2f}-{t:6.2f} {L['who']:8s} {L['emo']:8s} al={T['aligned']} {L['t'][:45]}", flush=True)
sf.write(os.path.join(B, 'voice.wav'), np.concatenate(out), SR)
json.dump(dict(total=t + 1.2, lines=timing), open(os.path.join(B, 'timing.json'), 'w'), indent=1)
print('TOTAL', round(t, 2))
