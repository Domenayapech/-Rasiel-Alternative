"""Use the SFX library in sound design.
    from sfx_lib import find, load
    p = find('door knock')            # best match by title/description/category
    x = load(p, sr=44100)             # mono float numpy array
CLI: python tools/sfx_lib.py "chain rattle"   -> lists matches
     python tools/sfx_lib.py --catalog        -> writes sfx/CATALOG.md"""
import json, os, re, subprocess, sys, tempfile
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'sfx')

def catalog():
    return json.load(open(os.path.join(ROOT, 'catalog.json')))

def search(query, category=None, max_seconds=None):
    words = query.lower().split()
    out = []
    for fn, v in catalog().items():
        if category and v['category'] != category: continue
        if max_seconds and v['seconds'] > max_seconds: continue
        hay = f"{v['title']} {v['desc']} {v['ucs']} {v['category']} {v['query']}".lower()
        title = v['title'].lower()
        has = lambda w, t: re.search(r'\b' + re.escape(w) + r's?\b', t) is not None
        score = sum(3 if has(w, title) else 1 if has(w, hay) else 0 for w in words)
        if all(has(w, hay) for w in words): score += 5
        if v['query'].lower() == query.lower(): score += 4
        if score: out.append((score, fn, v))
    return sorted(out, key=lambda x: -x[0])

def find(query, category=None, max_seconds=None, nth=0):
    r = search(query, category, max_seconds)
    if not r: raise KeyError(f'no sound for "{query}"')
    return os.path.join(ROOT, r[min(nth, len(r) - 1)][1])

def load(path, sr=44100):
    with tempfile.NamedTemporaryFile(suffix='.f32') as t:
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', t.name], check=True)
        return np.fromfile(t.name, dtype=np.float32)

def write_catalog_md():
    c = catalog(); cats = {}
    for fn, v in c.items(): cats.setdefault(v['category'], []).append((fn, v))
    lines = ['# Библиотека звуков', '', f'Всего звуков: {len(c)}. Источник: BigSoundBank, лицензия CC0: можно использовать без указания автора.', '',
             'Поиск по смыслу: `python tools/sfx_lib.py "door knock"`.', '']
    for cat in sorted(cats):
        lines += [f'## {cat} ({len(cats[cat])})', '', '| Файл | Что это | Сек |', '|---|---|---|']
        for fn, v in sorted(cats[cat]):
            d = v['desc'].replace('|', '/')[:110]
            lines.append(f"| `{fn}` | **{v['title']}**: {d} | {v['seconds']} |")
        lines.append('')
    open(os.path.join(ROOT, 'CATALOG.md'), 'w').write('\n'.join(lines))

if __name__ == '__main__':
    if sys.argv[1:] == ['--catalog']: write_catalog_md(); print('CATALOG.md written')
    else:
        for s, fn, v in search(' '.join(sys.argv[1:]))[:10]: print(s, fn, '-', v['title'], f"({v['seconds']}s)")
