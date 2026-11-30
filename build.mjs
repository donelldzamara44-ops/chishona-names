// Builds the page for Namefi from the raw answers in data/. Run from this folder:  node build.mjs
// It writes site/index.html (a whole page, for plain hosting) and site/artifact.html (the same content without the
// document shell, for a private preview). The sentences are written here; every count in them is worked from the
// files, and the build stops if a sentence would no longer be true.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = import.meta.dirname;
// Where the page is written: "docs" (what GitHub Pages serves) unless another folder is named: node build.mjs site
const OUT = process.argv[2] ?? 'docs';
const read = (f) => JSON.parse(readFileSync(join(dir, 'data', f), 'utf8'));
const singles = read('results.json');
const phrases = read('results-phrases.json');
const live = new Map(read('results-live.json').map((r) => [r.domain, r]));
const classes = read('classes.json');
const site = read('links.json');
const bulk = read('results-bulk.json');
const all = [...singles, ...phrases];

const esc = (s) => String(s ?? '').replace(/&(mdash|amp|#8211|#8217);/g, (m, e) => ({ mdash: '—', amp: '&', '#8211': '–', '#8217': '’' })[e])
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const must = (ok, what) => { if (!ok) throw new Error(`The page would say something untrue: ${what}`); };

// The second run (the bulk search) must agree with the first on every name, or the page may not say it does.
const bulkSaid = new Map(bulk.flatMap((c) => (Array.isArray(c.body) ? c.body : c.body?.results ?? c.body?.domains ?? c.body?.data ?? []).map((x) => [x.domain, x.availability])));
for (const r of all) must(bulkSaid.get(r.domain) === r.answer.availability, `the bulk run differs at ${r.domain}`);
const bulkSeconds = Math.round(bulk.reduce((a, c) => a + c.ms, 0) / 1000);

const KINDS = [
  ['dead', 'Gave no address', 'the lookup returned no IPv4 address; the name may still carry email'],
  ['resale', 'Lands on a domain seller', 'the front page redirects to a seller of names'],
  ['broken', 'Failed or expired', 'it failed in a real browser too, or showed an expired or unconnected site'],
  ['other', 'Working, as something else', 'a brand, a surname, an acronym, a word in another language, or a redirect elsewhere'],
  ['region', 'Working, and from the region', 'its title, or what I know of the name, ties it to southern Africa'],
  ['placeholder', 'A placeholder', '"coming soon", or a host\'s or registrar\'s default page'],
  ['untold', 'Answered, I could not tell', 'no title, a title that is only the name, or a bot check'],
];
const kindOf = new Map();
for (const [k] of KINDS) for (const w of classes[k]) { must(!kindOf.has(w), `${w} is sorted twice`); kindOf.set(w, k); }
for (const s of singles) must(kindOf.has(s.word), `no class for ${s.word}`);
must(kindOf.size === singles.length, 'a sorted word is not in the list');
const count = (k) => classes[k].length;

const takenSingles = singles.filter((s) => s.answer.availability === false).length;
const freePhrases = phrases.filter((p) => p.answer.availability === true);
const price = singles[0].answer.pricingDetails.registrationPrice.price.amount;
// "What I noticed in your answers": each of these is checked on all 111 before the page may say it.
for (const r of all) {
  const d = r.answer.pricingDetails;
  must(d.registrationPrice.price.amount === price && d.renewalPrice.price.amount === price && d.importPrice.price.amount === price, `another price at ${r.domain}`);
  must(r.answer.isPremium === false, `${r.domain} is premium`);
  must(r.answer.importable === !r.answer.availability, `importable is not the opposite of available at ${r.domain}`);
  must(r.answer.registrarKey === 'dynadot', `another registrarKey at ${r.domain}`);
}
const t0 = singles[0].asked_at.slice(11, 16);
const t1 = phrases[phrases.length - 1].asked_at.slice(11, 16);
const seller = (w) => live.get(`${w}.com`)?.lands_on ?? '';
const onHuge = classes.resale.filter((w) => seller(w).includes('hugedomains'));
for (const w of ['mvura', 'chikoro', 'mazvita']) must(onHuge.includes(w), `${w} does not land on HugeDomains`);

// The ten the candidate would take first, each with who would want it. The meanings come from the data files.
const FIRST = read('first-ten.json');
const byJoined = new Map(phrases.map((p) => [p.domain.replace('.com', ''), p]));
for (const [j] of FIRST) must(byJoined.get(j)?.answer.availability === true, `${j} is not free`);
must(FIRST.length === 10, 'the list is not ten names');

const firstRows = FIRST.map(([j, who], i) => {
  const p = byJoined.get(j);
  return `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><div><p class="dom">${esc(p.domain)}</p><p class="say"><em>${esc(p.phrase)}</em> · ${esc(p.meaning)}</p><p class="who">${esc(who)}</p></div></li>`;
}).join('\n');

const phraseRows = phrases.map((p) => {
  const free = p.answer.availability;
  return `<tr><td class="mono">${esc(p.domain)}</td><td><em>${esc(p.phrase)}</em></td><td>${esc(p.meaning)}${classes.readings?.[p.domain] ? ` <span class="note">${esc(classes.readings[p.domain])}</span>` : ''}</td><td><span class="chip ${free ? 'free' : 'gone'}">${free ? 'Free' : 'Taken'}</span></td></tr>`;
}).join('\n');

const bar = KINDS.filter(([k]) => count(k)).map(([k, label]) => `<span class="seg k-${k}" style="flex:${count(k)}" title="${esc(label)}: ${count(k)}"><b>${count(k)}</b></span>`).join('');
const legend = KINDS.filter(([k]) => count(k)).map(([k, label, note]) => `<li><span class="dot k-${k}"></span><b>${count(k)}</b> ${esc(label)} <span class="note">${esc(note)}</span></li>`).join('\n');

const singleRows = KINDS.flatMap(([k, label]) => classes[k].map((w) => {
  const s = singles.find((x) => x.word === w);
  const l = live.get(s.domain);
  const saw = !l.resolves ? 'no IPv4 address'
    : l.error ? `has an address; my script's visit failed (${l.error.replace('http: ', '')})`
      : `${l.lands_on}${l.status && l.status !== 200 ? ` · HTTP ${l.status}` : ''}${l.title ? ` · “${l.title}”` : ' · no title'}`;
  const mine = classes.seen?.[w] ? ` <span class="mine">By hand: ${esc(classes.seen[w])}</span>` : '';
  return `<tr><td class="mono">${esc(s.domain)}</td><td>${esc(s.meaning)}</td><td class="saw">${esc(saw)}${mine}</td><td><span class="tag k-${k}">${esc(label)}</span></td></tr>`;
})).join('\n');

// Who sorted the single words. Until the candidate has checked them himself the page says so and is not ready.
const rev = classes.reviewed;
const sortedBy = rev?.by
  ? `Claude Code sorted the ${singles.length} single words first, from one script visit each. I then had the ${rev.opened} doubtful ones opened in a real browser, judged each from what loaded, and ${rev.changed.length} names changed class. The table shows what the script read and, where a name was opened again, what was seen.`
  : `Claude Code sorted the ${singles.length} single words, from one title each. I have not yet checked that sorting by hand.`;
// "What I got wrong first": each example is checked against the files before the page may say it.
const was = (w, k) => must(classes[k].includes(w), `${w} is not sorted as ${k}`);
if (rev?.by) {
  was('hama', 'other'); was('musika', 'broken'); was('kumusha', 'resale'); was('mukuru', 'region');
  must(live.get('hama.com').error?.includes('UNABLE_TO_VERIFY_LEAF_SIGNATURE'), 'the first hama error is not the certificate one');
  must(live.get('musika.com').resolves === true && live.get('musika.com').error?.includes('ENOTFOUND'), 'the first musika record is not the contradiction');
  must(!FIRST_KEYS().includes('vakaimba') && classes.readings?.['vakaimba.com'], 'vakaimba is still in the ten, or its second reading is not recorded');
}
function FIRST_KEYS() { return read('first-ten.json').map(([j]) => j); }
const wrongFirst = rev?.by ? `
  <section>
    <h2>What I got wrong first, and how it was caught</h2>
    <div class="prose">
      <p>The first sorting, kept in this page’s history, filed 8 names as broken and 24 as “could not tell”, from one script visit each. A review found that it trusted the script too much. So the ${rev.opened} doubtful names were opened again in a real browser on ${esc(rev.on)}, and I judged each from what loaded.</p>
      <p><em>hama.com</em>: the script reported a certificate error and the name was filed as broken. In a browser it forwards to countries.hama.com: Hama International, a working company site. The first browser visit showed the page but timed out before it was recorded, so it was opened once more with a longer wait (HTTP 200, with its title; both visits are in the record). The certificate error was the script’s.</p>
      <p><em>musika.com</em>: the first record said both “has an address” and “not found”. It forwards to another address that does not exist. Still dead, and now I know why.</p>
      <p><em>mukuru.com</em>: a bot check hid the page, so it was filed under “could not tell”. I know that name. It is Mukuru, the money-transfer company many families here use, and it holds the one-word name while <em>tumiramari.com</em> was free.</p>
      <p><em>kumusha.com</em>: filed under “could not tell”. It forwards to a seller’s for-sale page.</p>
      <p><em>vakaimba</em>: I had it in my ten as <em>vaka imba</em>, “build a house”. Joined up it also reads as “they sang”. It is out of the ten.</p>
      <p>What I do differently now: one automated visit is not evidence. The doubtful ones get opened in a real browser before anything is counted.</p>
    </div>
  </section>` : '';
if (!rev?.by) console.warn('NOT READY TO PUBLISH: the sorting of the single words has not been checked by hand (data/classes.json "reviewed").');

const css = readFileSync(join(dir, 'page.css'), 'utf8');

const body = (extra) => `
<div class="wrap">
  <div class="top"><span>Donell Dzamara · Zimbabwe</span><span>Made for the Namefi team · ${esc(site.dated)}</span></div>

  <h1>The ChiShona we actually speak <span>is still free.</span></h1>
  <p class="lede">ChiShona is my first language. Before applying to Namefi I asked your open search about ${all.length} names in it. The ${singles.length} single words are all taken as .com, as a domain person would expect. The everyday phrases, the way people really say things, mostly are not.</p>

  <div class="stats">
    <div><b>${freePhrases.length} of ${phrases.length}</b><span>everyday phrases were free</span></div>
    <div><b>${takenSingles} of ${singles.length}</b><span>single words were already taken as .com</span></div>
    <div><b>$${price.toFixed(2)}</b><span>a year to register each free one, as your search priced it</span></div>
  </div>

  <section>
    <h2>Ten I would register first</h2>
    <p class="sub">A business here does not name itself “money”. It says the thing people say out loud. All ten were free in both runs.</p>
    <ol class="first">
${firstRows}
    </ol>
    <div class="files"><a class="btn" href="https://namefi.io/cart/add-from-url?add_to_cart=${FIRST.map(([j]) => `${j}.com`).join(',')}">Put all ten in a Namefi cart</a></div>
    <p class="sub">That button is your own add-to-cart link from the API reference. It only fills a cart; nothing is bought by opening it.</p>
    <details>
      <summary>All ${phrases.length} phrases, free and taken</summary>
      <div class="scroll"><table>
        <thead><tr><th>Name</th><th>Written properly</th><th>Meaning</th><th>Your search said</th></tr></thead>
        <tbody>
${phraseRows}
        </tbody>
      </table></div>
    </details>
  </section>

  <section>
    <h2>What sits on the ${singles.length} single words</h2>
    <p class="sub">My script opened the front page of each taken name once and kept two things: where it lands, and its title. One automated visit is weak evidence, so this is a count of what was seen, not a verdict on any name.</p>
    <div class="bar" role="img" aria-label="How the ${singles.length} taken names sort">${bar}</div>
    <ul class="legend">
${legend}
    </ul>
    <div class="prose">
      <p><em>mvura</em> is water. <em>chikoro</em> is school. <em>mazvita</em> is thank you. All three redirect to HugeDomains, a seller of names${onHuge.length > 3 ? `, and so do ${onHuge.length - 3} more of the ${singles.length}` : ''}. To a seller they are a few letters. To a speaker they are water, school and thank you, and a speaker can tell in a second which names carry weight at home.</p>
      <p>${sortedBy}</p>
    </div>
    <details>
      <summary>All ${singles.length} words, with what was read on each</summary>
      <div class="scroll"><table>
        <thead><tr><th>Name</th><th>Meaning</th><th>Where it lands · its title</th><th>Sorted as</th></tr></thead>
        <tbody>
${singleRows}
        </tbody>
      </table></div>
    </details>
  </section>

${wrongFirst}

  <section>
    <h2>What I noticed in your answers</h2>
    <div class="prose">
      <p>All ${all.length} answers, free or taken, carried the same three prices: <code>$${price.toFixed(2)}</code> to register, to renew and to import, with <code>isPremium: false</code>. So the price in an answer says nothing about what a taken name would cost from the person holding it.</p>
      <p><code>importable</code> was <code>true</code> on every taken name and <code>false</code> on every free one. I read that as: a name somebody already holds can be brought to Namefi and tokenized. If I have that wrong, it is the first thing I would want corrected.</p>
      <p>The question I would ask on day one: <em>mvura.com</em> sits with a domain seller. What would it take for a name like that to be held and traded on Namefi instead?</p>
    </div>
  </section>

  <section>
    <h2>What I would build for you</h2>
    <div class="prose">
      <p>When someone searches a word that is taken, suggest the phrase people actually say, checked against your bulk search. <em>mari.com</em> is gone; <em>tumiramari.com</em> was free. It needs a speaker to write the phrases, and it would work for any language your team does not have yet. This page is that idea done once by hand.</p>
    </div>
  </section>

  <section>
    <h2>How I made this</h2>
    <div class="prose">
      <p>I build by directing AI agents. The meanings and the joined phrases are mine to answer for: I am a native speaker and I checked each one. Claude Code wrote the scripts and ran them. It called <code>GET /v-next/search/availability</code> once for each name with a pause between calls and kept every answer exactly as it came, on 28 November 2026 between ${t0} and ${t1} UTC. No account, no key: your open search made this possible.</p>
      <p>After that run I found <code>/v-next/search/bulk-availability</code> in your reference: I had asked one name at a time when I could have sent lists. So I ran all ${all.length} again through it, in ${bulk.length} calls that took about ${bulkSeconds} seconds together. Every answer matched the first run.</p>
      <p>“Free” and “taken” are your search’s words at that minute, not mine.</p>
    </div>
    ${extra}
  </section>

  <footer>
    <p>Donell Dzamara. I build software by directing AI agents.</p>
    <div class="files">${site.portfolio ? `<a class="btn" href="${esc(site.portfolio)}">See what I have built</a>` : ''}${site.repo ? `<a class="btn quiet" href="${esc(site.repo)}">This page’s repository</a>` : ''}<a class="btn quiet" href="${esc(site.linkedin)}">LinkedIn</a></div>
  </footer>
</div>`;

const FILES = ['results.json', 'results-phrases.json', 'results-bulk.json', 'results-live.json', 'browser-visits.json', 'classes.json', 'first-ten.json', 'words.json', 'phrases.json', 'run.mjs', 'run2.mjs', 'run3.mjs', 'run4-browser.cjs'];
const dataLinks = `<div class="files"><a class="btn quiet" href="data/results.json">Raw answers: single words</a><a class="btn quiet" href="data/results-phrases.json">Raw answers: phrases</a><a class="btn quiet" href="data/results-bulk.json">The bulk run</a><a class="btn quiet" href="data/results-live.json">The script’s visits</a><a class="btn quiet" href="data/browser-visits.json">The real-browser visits</a><a class="btn quiet" href="data/classes.json">How the words are sorted</a>${site.repo ? `<a class="btn quiet" href="${esc(site.repo)}/commits/main">The history of this page</a>` : ''}</div>`;
const title = 'ChiShona names, checked with Namefi';
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${freePhrases.length} of ${phrases.length} everyday ChiShona phrases are free as .com; all ${singles.length} single words are taken. Checked with Namefi's open search by a native speaker.">
<style>${css}</style>
</head>
<body>${body(dataLinks)}
</body>
</html>
`;
mkdirSync(join(dir, OUT, 'data'), { recursive: true });
for (const f of FILES) copyFileSync(join(dir, 'data', f), join(dir, OUT, 'data', f));
writeFileSync(join(dir, OUT, 'index.html'), page);
// A private preview copy without the document shell, only for the working folder.
if (OUT === 'site') writeFileSync(join(dir, OUT, 'artifact.html'), `<title>${title}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n<style>${css}</style>\n${body('<p class="sub">The raw answers and the three scripts are published beside the page when it goes online.</p>')}\n`);
console.log(`built: ${takenSingles}/${singles.length} singles taken, ${freePhrases.length}/${phrases.length} phrases free, price ${price}, asked ${t0} to ${t1} UTC; sorted: ${KINDS.map(([k]) => `${k} ${count(k)}`).join(', ')}; on HugeDomains ${onHuge.length}`);
