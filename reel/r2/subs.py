import json, os
H = os.path.dirname(os.path.abspath(__file__)); T = json.load(open(os.path.join(H, 'build/timing.json')))
def ts(x):
    h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f"{h}:{m:02d}:{s:05.2f}"
out = ["[Script Info]", "ScriptType: v4.00+", "PlayResX: 1080", "PlayResY: 1920", "", "[V4+ Styles]",
 "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
 "Style: W,Inter Display Black,128,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,9,4,5,40,40,0,1", "",
 "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
words = [w for l in T['lines'] for w in l['words']]
for i, w in enumerate(words):
    e = w['e'] + 0.12
    if i + 1 < len(words): e = min(e, words[i + 1]['s'])
    txt = w['w'].upper().strip('"').replace('PATRICK', 'PATRYK')
    out.append(f"Dialogue: 0,{ts(w['s'])},{ts(max(e, w['s'] + 0.08))},W,,0,0,0,,{{\\fscx80\\fscy80\\t(0,80,\\fscx100\\fscy100)}}{txt}")
open(os.path.join(H, 'build/subs.ass'), 'w').write('\n'.join(out) + '\n'); print(len(words), 'words')
