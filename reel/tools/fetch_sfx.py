"""Build the reel SFX library from BigSoundBank (all sounds CC0).
Writes reel/sfx/<category>/<slug>_<id>.ogg and reel/sfx/catalog.json. Re-runnable (skips existing)."""
import html, json, os, re, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, 'sfx')
UA = {'User-Agent': 'Mozilla/5.0 (reel-sfx-library)'}
PER_QUERY = 5
MAX_LEN = {'ambience': 90, 'weather': 90}

CATS = {
    'chains': ['chain', 'chain rattle', 'padlock'],
    'impact_metal': ['metal impact', 'metal hit', 'anvil', 'metal door slam', 'pipe'],
    'impact_wood': ['wood impact', 'wood crack', 'wood hit', 'branch break'],
    'impact_glass': ['glass break', 'glass shatter', 'glass clink', 'bottle'],
    'impact_misc': ['thud', 'body fall', 'stone', 'rock fall', 'cardboard'],
    'doors': ['door knock', 'door creak', 'door slam', 'door open', 'key lock', 'creaking'],
    'footsteps': ['footsteps wood', 'footsteps gravel', 'footsteps stairs', 'running', 'footsteps snow'],
    'water': ['drip', 'water drop', 'splash', 'bubbles', 'river', 'water pour'],
    'weather': ['thunder', 'rain', 'wind', 'storm'],
    'fire': ['fire', 'match', 'fireplace'],
    'horror': ['heartbeat', 'creepy', 'growl', 'monster', 'scrape', 'eerie'],
    'human': ['shush', 'whisper', 'breath', 'gasp', 'sigh', 'scream', 'laugh', 'yawn', 'snore'],
    'clock_mechanical': ['clock', 'tick', 'gear', 'switch', 'click', 'mechanism'],
    'electric': ['electric', 'spark', 'buzz', 'neon', 'power'],
    'whoosh': ['whoosh', 'swoosh', 'swish'],
    'animals': ['owl', 'crow', 'dog bark', 'wolf', 'cat', 'bird', 'cricket', 'bat'],
    'bells_chimes': ['bell', 'church bell', 'chime', 'gong'],
    'vehicles': ['car', 'bus', 'train', 'engine', 'horn'],
    'objects': ['paper', 'cloth', 'phone', 'keys', 'zipper', 'book', 'coin'],
    'ambience': ['night', 'forest', 'city', 'room tone', 'cave', 'crowd', 'school'],
    'magic_ui': ['magic', 'sparkle', 'pop', 'notification'],
}

def get(url, tries=4):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception:
            time.sleep(4 * (i + 1))
    return None

ITEM = re.compile(r"<h2[^>]*><a href='/([^']+)-s(\d+)\.html'>([^<]+)</a>.*?</h2>.*?<div>(.*?)<a href='/categories\.html'>UCS Category</a>: <a [^>]+>([^<]+)</a>\. Length: (\d+):(\d+)\.</div>", re.S)

def main():
    import sys
    only = set(sys.argv[1].split(',')) if len(sys.argv) > 1 else None
    cat_path = os.path.join(OUT, 'catalog.json')
    catalog = json.load(open(cat_path)) if os.path.exists(cat_path) else {}
    seen = {v['id'] for v in catalog.values()}
    for cat, queries in CATS.items():
        os.makedirs(os.path.join(OUT, cat), exist_ok=True)
        for q in queries:
            if only and q not in only: continue
            page = get('https://bigsoundbank.com/search?q=' + urllib.parse.quote(q))
            if not page: print('!! search failed', q); continue
            n = 0
            for slug, sid, title, desc, ucs, mm, ss in ITEM.findall(page.decode('utf-8', 'ignore')):
                length = int(mm) * 60 + int(ss)
                if sid in seen or length > MAX_LEN.get(cat, 30) or length < 1: continue
                fn = f"{cat}/{slug[:40]}_{sid}.ogg"
                data = get(f'https://bigsoundbank.com/UPLOAD/ogg/{sid}.ogg')
                if not data or len(data) < 2000: continue
                open(os.path.join(OUT, fn), 'wb').write(data)
                catalog[fn] = dict(id=sid, title=html.unescape(title), desc=html.unescape(re.sub('<[^>]+>', '', desc)).strip(),
                                   ucs=ucs, seconds=length, query=q, category=cat, license='CC0 1.0',
                                   source=f'https://bigsoundbank.com/{slug}-s{sid}.html')
                seen.add(sid); n += 1
                time.sleep(2.5)
                if n >= PER_QUERY: break
            print(f'{cat:18s} {q:18s} +{n}')
            json.dump(catalog, open(cat_path, 'w'), indent=1, ensure_ascii=False)
            time.sleep(8)
    print('total', len(catalog))

if __name__ == '__main__':
    main()
