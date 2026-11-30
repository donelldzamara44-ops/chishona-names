// The same 111 names again, this time through the bulk search the reference also names
// (GET /v-next/search/bulk-availability?domains[]=a&domains[]=b), twenty at a time, and compared with the first answers.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = import.meta.dirname;
const first = [...JSON.parse(readFileSync(join(dir, 'results.json'), 'utf8')), ...JSON.parse(readFileSync(join(dir, 'results-phrases.json'), 'utf8'))];
const names = first.map((r) => r.domain);
const calls = [];
for (let i = 0; i < names.length; i += 20) {
  const part = names.slice(i, i + 20);
  const url = `https://api.namefi.io/v-next/search/bulk-availability?${part.map((d) => `domains[]=${d}`).join('&')}`;
  const t = Date.now();
  let status = null;
  let body = null;
  let error = null;
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(60000) });
    status = r.status;
    body = await r.json().catch(() => null);
  } catch (e) {
    error = String(e?.message ?? e);
  }
  calls.push({ asked_at: new Date().toISOString(), names: part, status, ms: Date.now() - t, error, body });
  console.log(`batch ${i / 20 + 1}: ${part.length} names, HTTP ${status ?? '-'}, ${Date.now() - t} ms${error ? `, ${error}` : ''}`);
  await new Promise((r) => setTimeout(r, 1500));
}
writeFileSync(join(dir, 'results-bulk.json'), JSON.stringify(calls, null, 1));

// Compare. The bulk answer's shape is read as it comes: a list of {domain, availability}, or an object keyed by name.
const second = new Map();
for (const c of calls) {
  const b = c.body;
  const list = Array.isArray(b) ? b : Array.isArray(b?.results) ? b.results : Array.isArray(b?.domains) ? b.domains : Array.isArray(b?.data) ? b.data : null;
  if (list) for (const x of list) if (x?.domain) second.set(x.domain, x.availability);
  else if (b && typeof b === 'object') for (const [k, v] of Object.entries(b)) if (v && typeof v === 'object' && 'availability' in v) second.set(k, v.availability);
}
let same = 0;
const differ = [];
const missing = [];
for (const r of first) {
  if (!second.has(r.domain)) missing.push(r.domain);
  else if (second.get(r.domain) === r.answer.availability) same += 1;
  else differ.push(`${r.domain}: first ${r.answer.availability}, bulk ${second.get(r.domain)}`);
}
console.log(`same ${same} of ${first.length}; differ ${differ.length}; missing ${missing.length}`);
if (differ.length) console.log(differ.join('\n'));
if (missing.length) console.log('missing:', missing.slice(0, 12).join(' '));
if (!second.size) console.log('shape of first body:', JSON.stringify(calls[0]?.body)?.slice(0, 600));
