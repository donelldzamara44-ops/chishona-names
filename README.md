# ChiShona names, checked with Namefi's search

ChiShona is my first language. I wanted to know what happens when you look for names in it,
so I ran 111 of them through [Namefi](https://namefi.io)'s open availability search.

**The page:** https://donelldzamara44-ops.github.io/chishona-names/

## What came back (28 November 2026)

- **35 of 46** everyday two-word phrases were free as `.com`, at $11.62 a year each as the
  search priced them. Among them: `tumiramari.com` (send money), `tsvagabasa.com` (look for
  a job), `tengaimba.com` (buy a house).
- **65 of 65** single everyday words (zita, musha, mari, mvura ...) were already taken.
- I ran all 111 a second time through the bulk search. Every answer matched.
- What sits on the 65 taken words today is on the page, with what was read on each one.

## Who did what

I build by directing AI agents, and I want that to be plain here.

- **Mine:** the meanings and the joined phrases (I am a native speaker and checked each
  one), the ten names I would register first, and the check by hand of how the taken
  words were sorted (`data/classes.json` says which ones I changed, and what I saw).
- **Claude Code's:** the three scripts, running them, and the first sorting of the taken
  words from one page title each.

## Files

| File | What it is |
|---|---|
| `data/words.json`, `data/phrases.json` | the names and their meanings |
| `data/run.mjs` | asks `GET /v-next/search/availability` once per single word |
| `data/run2.mjs` | the phrases, then opens the front page of each taken word once and keeps where it lands and its title |
| `data/run3.mjs` | all 111 again through `GET /v-next/search/bulk-availability`, compared with the first run |
| `data/results*.json` | every raw answer, with the time it was asked |
| `data/classes.json` | how the 65 taken words are sorted, who checked it, and what was seen by hand |
| `data/first-ten.json` | the ten names I would register first, and who would want each |
| `build.mjs`, `page.css` | build `docs/index.html` from those files; every number on the page is counted, none typed, and the build stops if a sentence would no longer be true |

To build the page: `node build.mjs` (Node 24, no packages to install).
To ask the search again: `node data/run.mjs`, `node data/run2.mjs`, `node data/run3.mjs`. No account, no key.

"Free" and "taken" are the search's words at the minute it was asked, not mine.

Donell Dzamara · [LinkedIn](https://www.linkedin.com/in/donell-dzamara-3032a544a/)
