"""'Ears': let Claude check audio it made without hearing it.
  python tools/ears.py voice.wav --emotion happy --text "I couldn't stop smiling"
  python tools/ears.py hit.wav --sfx "door slamming"
  python tools/ears.py mix.wav --mix          # voice vs music/SFX balance over time
Checks:
  emotion  - emotion2vec+ large (angry/happy/neutral/sad/...): is the intended emotion audible?
  words    - faster-whisper small.en: are all words spoken correctly?
  pitch    - librosa pyin: median Hz and range in semitones (bigger range = livelier)
  sfx      - LAION CLAP: does the sound match its label vs. common alternatives?
All free models from Hugging Face. Needs: funasr transformers faster-whisper librosa torch.
Note: fear/shout often read as neutral/happy in emotion2vec (no 'fear' class); use pitch too."""
import argparse, re, sys
import numpy as np, librosa

SFX_LABELS = ["chains rattling", "door slamming", "creaking door", "door knocking", "applause",
              "magic chime", "key turning in a lock", "footsteps", "glass breaking", "rain",
              "wind", "thunder", "water dripping", "fire crackling", "scream", "a man speaking",
              "monster growl", "heartbeat", "clock ticking", "whoosh", "explosion", "metal impact"]

def load(path, sr=16000):
    return librosa.load(path, sr=sr)[0]

_emo = None
def emotion(path):
    global _emo
    from funasr import AutoModel
    if _emo is None:
        _emo = AutoModel(model="emotion2vec/emotion2vec_plus_large", hub="hf", disable_update=True, log_level="ERROR")
    r = _emo.generate(path, granularity="utterance", extract_embedding=False)[0]
    s = sorted(((float(v), l.split('/')[-1]) for v, l in zip(r['scores'], r['labels'])), reverse=True)
    return [(l, round(v, 2)) for v, l in s[:3]]

_asr = None
def words(path):
    global _asr
    from faster_whisper import WhisperModel
    if _asr is None:
        _asr = WhisperModel('small.en', device='cpu', compute_type='int8')
    return ' '.join(s.text.strip() for s in _asr.transcribe(load(path))[0])

def word_match(said, expected):
    n = lambda t: re.findall(r"[a-z0-9']+", t.lower())
    e, s = n(expected), set(n(said))
    miss = [w for w in e if w not in s]
    return round(1 - len(miss) / max(1, len(e)), 2), miss

def pitch(path):
    w = load(path)
    f0, _, _ = librosa.pyin(w, fmin=70, fmax=500, sr=16000)
    f = f0[~np.isnan(f0)]
    if len(f) < 5: return None
    return int(np.median(f)), round(12 * np.log2(np.percentile(f, 95) / np.percentile(f, 5)), 1)

_clap = None
def sfx(path, label, labels=SFX_LABELS):
    global _clap
    import torch
    from transformers import ClapModel, ClapProcessor
    if _clap is None:
        _clap = (ClapModel.from_pretrained("laion/clap-htsat-unfused").eval(), ClapProcessor.from_pretrained("laion/clap-htsat-unfused"))
    m, p = _clap
    labels = list(dict.fromkeys([label] + labels))
    w = librosa.load(path, sr=48000, duration=10)[0]
    i = p(text=labels, audio=[w], sampling_rate=48000, return_tensors='pt', padding=True)
    with torch.no_grad(): pr = m(**i).logits_per_audio.softmax(-1)[0]
    top = [(labels[j], round(float(pr[j]), 2)) for j in pr.argsort(descending=True)[:3]]
    return round(float(pr[0]), 2), top

def mix_balance(path, win=1.0):
    """Loudness per second and peaks: flags seconds that jump >6 dB above the median."""
    w, sr = librosa.load(path, sr=16000)
    n = int(win * sr); k = len(w) // n
    db = 20 * np.log10(np.sqrt(np.mean(w[:k * n].reshape(k, n) ** 2, 1)) + 1e-9)
    med = np.median(db[db > -60]) if np.any(db > -60) else -60
    return round(float(med), 1), [(i, round(float(d - med), 1)) for i, d in enumerate(db) if d - med > 6]

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('files', nargs='+')
    a.add_argument('--emotion'); a.add_argument('--text'); a.add_argument('--sfx'); a.add_argument('--mix', action='store_true')
    o = a.parse_args()
    for f in o.files:
        print('==', f)
        if o.sfx:
            p, top = sfx(f, o.sfx); print(f'  sfx "{o.sfx}": {p}  top: {top}', 'OK' if top[0][0] == o.sfx else 'CHECK')
            continue
        if o.mix:
            med, loud = mix_balance(f); print(f'  median {med} dB; seconds >6 dB louder: {loud or "none"}')
            continue
        e = emotion(f); print('  emotion:', e, '' if not o.emotion else ('OK' if e[0][0] == o.emotion else 'CHECK (wanted ' + o.emotion + ')'))
        p = pitch(f); print('  pitch: median %s Hz, range %s semitones' % p if p else '  pitch: n/a')
        said = words(f); print('  words:', said)
        if o.text:
            sc, miss = word_match(said, o.text); print('  match:', sc, 'missing:', miss or '-')
