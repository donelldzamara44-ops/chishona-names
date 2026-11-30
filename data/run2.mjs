// Part 1: the two-word phrases, asked of Namefi's open availability search, as run.mjs asks the single words.
// Part 2: for each single word that is taken, what answers at the name today: does it resolve, where does the front
// page end up, and what is its title. Only the address it lands on and the <title> are kept; nothing else is read.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve4 } from 'node:dns/promises';
import { join } from 'node:path';

const dir = import.meta.dirname;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const phrases = JSON.parse(readFileSync(join(dir, 'phrases.json'), 'utf8'));
const out2 = [];
for (const [joined, spaced, meaning] of phrases) {
  const domain = `${joined}.com`;
  let answer = null;
  let error = null;
  try {
    const r = await fetch(`https://api.namefi.io/v-next/search/availability?domain=${domain}`, { signal: AbortSignal.timeout(20000) });
    if (r.ok) answer = await r.json();
    else error = `HTTP ${r.status}`;
  } catch (e) {
    error = String(e?.message ?? e);
  }
  out2.push({ phrase: spaced, meaning: meaning, domain, asked_at: new Date().toISOString(), answer, error });
  console.log(`P\t${domain}\t${error ?? (answer.availability ? 'FREE' : 'taken')}\t${answer?.isPremium ? 'premium' : ''}\t${answer?.pricingDetails?.registrationPrice?.price?.amount ?? ''}`);
  await pause(1200);
}
writeFileSync(join(dir, 'results-phrases.json'), JSON.stringify(out2, null, 1));

const singles = JSON.parse(readFileSync(join(dir, 'results.json'), 'utf8'));
const out3 = [];
for (const row of singles) {
  const rec = { domain: row.domain, checked_at: new Date().toISOString(), resolves: false, lands_on: null, status: null, title: null, error: null };
  try {
    await resolve4(row.domain);
    rec.resolves = true;
  } catch (e) {
    rec.error = `dns: ${e?.code ?? e}`;
  }
  if (rec.resolves) {
    try {
      const r = await fetch(`http://${row.domain}/`, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Mozilla/5.0 (name census; read-only)' } });
      rec.status = r.status;
      rec.lands_on = new URL(r.url).host;
      const text = (await r.text()).slice(0, 60000);
      const m = /<title[^>]*>([^<]{0,200})/i.exec(text);
      rec.title = m ? m[1].replace(/\s+/g, ' ').trim() : null;
    } catch (e) {
      rec.error = `http: ${String(e?.cause?.code ?? e?.name ?? e)}`;
    }
  }
  out3.push(rec);
  console.log(`S\t${rec.domain}\t${rec.resolves ? 'resolves' : 'no-dns'}\t${rec.status ?? ''}\t${rec.lands_on ?? ''}\t${(rec.title ?? rec.error ?? '').slice(0, 70)}`);
  await pause(300);
}
writeFileSync(join(dir, 'results-live.json'), JSON.stringify(out3, null, 1));
