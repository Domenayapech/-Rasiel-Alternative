"""One-word subtitles for a reel, placed low so they don't cover the action.

Usage: python tools/subs.py <reel_dir>   (reads build/timing.json, writes build/subs.ass)

Rules (user, Dec 2026):
- one word at a time, white bold with black outline;
- NOT in the middle of the frame: lower third, above Instagram's bottom UI
  (bottom ~420 px is covered by caption/buttons), so the scene stays visible;
- dynamic: each word pops in (scale + slight rise) so it reads fast and stays small.
"""
import json, os, sys

D = sys.argv[1] if len(sys.argv) > 1 else '.'
T = json.load(open(os.path.join(D, 'build/timing.json')))
SIZE = 92          # was 128 in the centre
Y = 1430           # baseline of the word (1920 tall frame), lower third
FIX = {'PATRICK': 'PATRYK'}   # TTS spelling -> on-screen spelling


def ts(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60
    return f"{h}:{m:02d}:{s:05.2f}"


out = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "", "[V4+ Styles]",
       "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
       f"Style: W,Inter Display Black,{SIZE},&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,7,3,2,60,60,0,1", "",
       "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
words = [w for l in T['lines'] for w in l['words']]
for i, w in enumerate(words):
    e = w['e'] + 0.12
    if i + 1 < len(words):
        e = min(e, words[i + 1]['s'])
    txt = w['w'].upper().strip('"')
    for a, b in FIX.items():
        txt = txt.replace(a, b)
    # pop: start 70% and 12 px lower, grow to 100% in 90 ms
    fx = f"{{\\move(540,{Y + 12},540,{Y},0,90)\\fscx70\\fscy70\\t(0,90,\\fscx100\\fscy100)}}"
    out.append(f"Dialogue: 0,{ts(w['s'])},{ts(max(e, w['s'] + 0.08))},W,,0,0,0,,{fx}{txt}")
open(os.path.join(D, 'build/subs.ass'), 'w').write('\n'.join(out) + '\n')
print(len(words), 'words ->', os.path.join(D, 'build/subs.ass'))
