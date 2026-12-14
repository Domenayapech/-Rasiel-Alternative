// usage: node render.cjs <outdir> <fps> <worker> <nworkers> [times...]   (times => test stills)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [out, fps, wi, nw, ...times] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const timing = JSON.parse(fs.readFileSync(process.env.TIMING || path.join(__dirname, 'build/timing.json')));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('console', (m) => { if (m.type() === 'error') console.error('PAGE', m.text()); });
  page.on('pageerror', (e) => console.error('PAGEERR', e.message));
  await page.goto('file://' + path.join(__dirname, 'build/index.html') + '?w=1080&h=1920');
  await page.waitForFunction('window.ready === true');
  await page.evaluate((t) => window.setup(t), timing);
  const list = times.length ? times.map(Number) : (() => { const n = Math.ceil(timing.total * fps); const a = []; for (let i = +wi; i < n; i += +nw) a.push(i / fps); return a; })();
  const t0 = Date.now(); let done = 0;
  for (const t of list) {
    const name = times.length ? `t_${t.toFixed(2)}.jpg` : `f_${String(Math.round(t * fps)).padStart(5, '0')}.jpg`;
    const fp = path.join(out, name);
    if (!times.length && fs.existsSync(fp)) { done++; continue; }
    const b64 = await page.evaluate((t) => { window.renderAt(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.92).split(',')[1]; }, t);
    fs.writeFileSync(fp, Buffer.from(b64, 'base64'));
    done++; if (done % 50 === 0) console.log(`w${wi} ${done}/${list.length} ${((Date.now() - t0) / done).toFixed(0)}ms/f`);
  }
  console.log(`w${wi} done ${list.length} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  await browser.close();
})();
