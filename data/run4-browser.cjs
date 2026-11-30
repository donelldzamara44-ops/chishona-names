// Opens each doubtful name in a real browser (the installed Microsoft Edge), once, and keeps what a person would
// see: a picture of the page, the address it ends on, its title and the HTTP status. It clicks nothing, fills
// nothing, and does not try to pass any bot check: a check page is recorded as a check page.
const fs = require('fs');
const path = require('path');
const { chromium } = require('C:/atlas/personal/joinery-configurator-phase2/apps/web/node_modules/@playwright/test');

const NAMES = ['hama', 'nzira', 'nzou', 'musika', 'imba', 'upfumi', 'nyasha', 'ropafadzo', 'mukuru', 'sadza', 'mbira', 'rufaro', 'kumusha', 'tatenda'];
const out = path.join(__dirname, 'shots');
fs.mkdirSync(out, { recursive: true });

(async () => {
  const b = await chromium.launch({ channel: 'msedge' });
  const rows = [];
  for (const n of NAMES) {
    const c = await b.newContext({ viewport: { width: 1024, height: 640 }, acceptDownloads: false });
    const p = await c.newPage();
    const rec = { name: `${n}.com`, opened_at: new Date().toISOString(), status: null, ends_on: null, title: null, error: null };
    try {
      const r = await p.goto(`http://${n}.com/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await p.waitForTimeout(3500);
      rec.status = r ? r.status() : null;
      rec.ends_on = p.url();
      rec.title = (await p.title()).slice(0, 140);
    } catch (e) {
      rec.error = String(e.message || e).split('\n')[0].slice(0, 160);
      rec.ends_on = p.url();
    }
    try { await p.screenshot({ path: path.join(out, `${n}.png`) }); } catch { /* the page never painted */ }
    rows.push(rec);
    console.log(`${rec.name}\t${rec.status ?? '-'}\t${rec.ends_on}\t${rec.title ?? rec.error}`);
    await c.close();
  }
  fs.writeFileSync(path.join(__dirname, 'browser-visits.json'), JSON.stringify(rows, null, 1));
  // One sheet of all the pictures, to look at in one go.
  const sheet = await b.newPage({ viewport: { width: 1500, height: 1560 } });
  const cells = rows.map((r) => {
    const f = path.join(out, `${r.name.replace('.com', '')}.png`);
    const img = fs.existsSync(f) ? `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">` : '<div class="none">no picture</div>';
    return `<figure>${img}<figcaption><b>${r.name}</b> ${r.status ?? ''} ${r.error ? 'FAILED: ' + r.error.replace(/</g, '&lt;') : (r.title || '').replace(/</g, '&lt;')}</figcaption></figure>`;
  }).join('');
  await sheet.setContent(`<style>body{margin:12px;font:15px Segoe UI,sans-serif;background:#fff}div.g{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}figure{margin:0;border:1px solid #bbb}img{width:100%;display:block}figcaption{padding:6px 8px;font-size:14px}b{font-size:16px}.none{height:210px;display:grid;place-items:center;background:#eee}</style><div class="g">${cells}</div>`);
  await sheet.screenshot({ path: path.join(__dirname, 'sheet.png'), fullPage: true });
  await b.close();
})();
