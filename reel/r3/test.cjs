// node test.cjs <timing.json> <outdir> [shotFilter]  -> one still per segment (first rep), mid-time
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => {
  const [tf, out, filt] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const timing = JSON.parse(fs.readFileSync(tf));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 540, height: 960 } });
  p.on('pageerror', (e) => console.error('PAGEERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.error('PAGE', m.text()); });
  await p.goto('file://' + path.join(__dirname, 'build/index.html') + '?w=540&h=960'); await p.waitForFunction('window.ready === true');
  await p.evaluate((t) => window.setup(t), timing);
  const segs = (await p.evaluate(() => window.segInfo())).filter((s) => s.rep === 0 && (!filt || filt.split(',').includes(s.shot)));
  for (const s of segs) { const t = s.s + (s.e - s.s) * 0.6;
    const b64 = await p.evaluate((t) => { window.renderAt(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.8).split(',')[1]; }, t);
    fs.writeFileSync(path.join(out, `${String(Math.round(s.s*10)).padStart(4,'0')}_${s.shot}_${s.k}.jpg`), Buffer.from(b64, 'base64')); }
  console.log('stills', segs.length); await b.close();
})();
