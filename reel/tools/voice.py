"""Character voices with emotions (Chatterbox TTS, voice cloned from reel/voices/<name>.wav).
    from voice import Cast
    cast = Cast()
    wav = cast.say('patryk', "No! Stop!", 'shout')   # mono float32 @ 24 kHz
Rules: one fixed reference + fixed seed per character (same voice in every video);
no per-line pitch shifting; speed only via one constant per character (pitch-neutral);
every line loudness-normalised so there are no jumps between lines."""
import json, os, subprocess, tempfile
import numpy as np, soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = os.path.join(ROOT, 'voices')

# emotion -> (exaggeration, cfg_weight, level_dB, extra ffmpeg filter)
EMOTIONS = {
    'calm':    (0.50, 0.50,  0, ''),
    'happy':   (0.70, 0.45,  0, ''),
    'excited': (0.85, 0.40,  1, ''),
    'sad':     (0.45, 0.50, -3, ''),
    'fear':    (0.70, 0.40, -1, ''),
    'whisper': (0.35, 0.40, -8, 'highpass=f=180,treble=g=3'),
    'terror':  (0.90, 0.35,  1, ''),
    'shout':   (1.00, 0.35,  3, ''),
    'angry':   (0.90, 0.40,  2, ''),
    'creepy':  (0.60, 0.40, -2, ''),
    'surprise':(0.80, 0.40,  1, ''),
}

class Cast:
    def __init__(self, device='cpu'):
        from chatterbox.tts import ChatterboxTTS
        self.m = ChatterboxTTS.from_pretrained(device=device)
        self.sr = self.m.sr
        self.cast = json.load(open(os.path.join(VOICES, 'cast.json')))

    def say(self, who, text, emotion='calm'):
        import torch
        c = self.cast[who]; ex, cfg, db, flt = EMOTIONS[emotion]
        if emotion in c.get('emotions', {}): ex, cfg = c['emotions'][emotion]   # per-character tuning (keeps pitch steady)
        torch.manual_seed(c['seed'])
        w = self.m.generate(text, audio_prompt_path=os.path.join(VOICES, c['ref']),
                            exaggeration=min(1.2, ex * c.get('ex_scale', 1.0)), cfg_weight=cfg).squeeze().numpy()
        return self._post(w, c['tempo'], db, flt)

    def _post(self, w, tempo, db, flt):
        idx = np.where(np.abs(w) > 0.01)[0]
        if len(idx): w = w[max(0, idx[0] - 600): idx[-1] + 2400]
        with tempfile.TemporaryDirectory() as d:
            i, o = os.path.join(d, 'i.wav'), os.path.join(d, 'o.wav')
            sf.write(i, w, self.sr)
            f = [f'atempo={tempo}'] if abs(tempo - 1) > 1e-3 else []
            if flt: f.append(flt)
            f.append('afade=t=in:d=0.01')
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', i, '-af', ','.join(f), '-ar', str(self.sr), o], check=True)
            w = sf.read(o)[0].astype(np.float32)
        rms = np.sqrt(np.mean(w[np.abs(w) > 0.02] ** 2)) if np.any(np.abs(w) > 0.02) else 1e-3
        w *= (10 ** ((-20 + db) / 20)) / rms          # every line at the same loudness (+/- emotion offset)
        return np.clip(w, -0.98, 0.98)
