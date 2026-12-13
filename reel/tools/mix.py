"""Mixing helpers: keep voice on top, SFX underneath.

Levels are set by loudness (RMS of the non-silent part), not by peak,
so a short loud hit and a long quiet drone end up where they should.

Rules (dB relative to the voice level):
  hit      -10   door slam, impact, key in lock (short, under/after speech)
  sfx      -14   chains, creaks, applause, magic chime
  ambience -24   room tone, wind, rain (whole scene)
While someone speaks, SFX are ducked a further DUCK_DB.
"""
import numpy as np

LEVELS = {"hit": -10.0, "sfx": -14.0, "ambience": -24.0}
DUCK_DB = -8.0


def active_rms(x, sr, floor_db=-45.0):
    """RMS over 20 ms frames that are not silence."""
    n = max(1, int(0.02 * sr))
    k = len(x) // n
    if k == 0:
        return float(np.sqrt(np.mean(x ** 2)) + 1e-9)
    fr = np.sqrt(np.mean(x[: k * n].reshape(k, n) ** 2, axis=1)) + 1e-9
    peak = fr.max()
    keep = fr[20 * np.log10(fr / peak) > floor_db + 20]  # drop near-silent frames
    return float(np.sqrt(np.mean(keep ** 2))) if len(keep) else float(peak)


def envelope(x, sr, win=0.05):
    n = max(1, int(win * sr))
    e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, mode="same"))
    return e


def fit_sfx(s, sr, voice_rms, kind="sfx", fade_out=0.3, max_len=None):
    """Scale an SFX to its level under a voice of loudness voice_rms."""
    s = np.asarray(s, dtype=np.float64)
    if max_len:
        s = s[: int(max_len * sr)]
    if fade_out and len(s) > fade_out * sr:
        f = int(fade_out * sr)
        s[-f:] *= np.linspace(1, 0, f)
    g = voice_rms * 10 ** (LEVELS[kind] / 20) / active_rms(s, sr)
    s = s * g
    # never let a transient peak above 70% of the voice's typical peak
    lim = voice_rms * 10 ** (9 / 20) * 0.7
    pk = np.abs(s).max()
    if pk > lim:
        s *= lim / pk
    return s


def duck(sfx_track, voice_track, sr, amount_db=DUCK_DB):
    """Lower sfx_track wherever voice_track is speaking."""
    L = min(len(sfx_track), len(voice_track))
    env = envelope(voice_track[:L], sr, 0.08)
    thr = active_rms(voice_track, sr) * 0.25
    talking = np.clip(env / thr, 0, 1)
    # smooth attack/release (~150 ms)
    n = int(0.15 * sr)
    talking = np.convolve(talking, np.ones(n) / n, mode="same")
    gain = 10 ** (amount_db * talking / 20)
    out = sfx_track.copy()
    out[:L] *= gain
    return out


class Mixer:
    """Two-track timeline: voice and SFX, mixed with ducking at the end."""

    def __init__(self, sr=44100, voice_rms=None):
        self.sr = sr
        self.voice = np.zeros(0)
        self.sfx = np.zeros(0)
        self.voice_rms = voice_rms
        self.cursor = 0

    def _grow(self, n):
        for name in ("voice", "sfx"):
            a = getattr(self, name)
            if len(a) < n:
                setattr(self, name, np.concatenate([a, np.zeros(n - len(a))]))

    @property
    def t(self):
        return self.cursor / self.sr

    def add_voice(self, x, gap=0.0):
        """Append speech at the cursor; returns its start time.
        SFX may run past a line and will sit (ducked) under the next one."""
        start = getattr(self, "cursor", 0)
        self._grow(start + len(x))
        self.voice[start : start + len(x)] += x
        if np.abs(x).max() > 1e-4:
            self._spoken = np.concatenate([getattr(self, "_spoken", np.zeros(0)), x])
            self.voice_rms = active_rms(self._spoken, self.sr)
        self.cursor = start + len(x) + int(gap * self.sr)
        self._grow(self.cursor)
        return start / self.sr

    def add_sfx(self, s, at, kind="sfx", max_len=None):
        s = fit_sfx(s, self.sr, self.voice_rms or 0.1, kind, max_len=max_len)
        i = int(at * self.sr)
        self._grow(i + len(s))
        self.sfx[i : i + len(s)] += s

    def render(self):
        L = max(len(self.voice), len(self.sfx))
        self._grow(L)
        return self.voice + duck(self.sfx, self.voice, self.sr)
