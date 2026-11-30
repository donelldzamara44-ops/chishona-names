// Asks Namefi's open availability search (no account; their llms.txt names it for exactly this) about each word as a
// .com, one request at a time with a pause, and keeps every answer as it came, with the time it was asked.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = import.meta.dirname;
const words = JSON.parse(readFileSync(join(dir, 'words.json'), 'utf8'));
const out = [];
for (const [word, meaning] of words) {
  const domain = `${word}.com`;
  let answer = null;
  let error = null;
  try {
    const r = await fetch(`https://api.namefi.io/v-next/search/availability?domain=${domain}`, { signal: AbortSignal.timeout(20000) });
    if (r.ok) answer = await r.json();
    else error = `HTTP ${r.status}`;
  } catch (e) {
    error = String(e?.message ?? e);
  }
  out.push({ word, meaning: meaning, domain, asked_at: new Date().toISOString(), answer, error });
  console.log(`${domain}\t${error ?? (answer.availability ? 'FREE' : 'taken')}\t${answer?.isPremium ? 'premium' : ''}\t${answer?.pricingDetails?.registrationPrice?.price?.amount ?? ''}`);
  await new Promise((r) => setTimeout(r, 1200));
}
writeFileSync(join(dir, 'results.json'), JSON.stringify(out, null, 1));
