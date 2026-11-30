# The review of the first version (30 November 2026)

The first version of this study sorted the 65 taken single words from one script visit
each. A review found three kinds of mistake in it:

1. Names filed as broken that may simply have failed for the script (a certificate error,
   a timeout, a "not found" that contradicted its own record).
2. Names a Zimbabwean would know that were filed under "could not tell".
3. One joined phrase with a second reading.

## What was done

Claude Code opened the 14 doubtful names in a real browser, once each, and showed me each
page (`data/run4-browser.cjs`, results in `data/browser-visits.json`). I judged them from
what loaded. Three questions needed me and not a browser:

| Question | My answer |
|---|---|
| Is mukuru.com the Mukuru money-transfer company I know? | Yes. |
| Do I read rufaro.com (a lodge, "featured destinations") as a place from our region? | No. |
| Written as one word, does `vakaimba` read as "they sang"? | Yes. |

## What changed

| Name | First sorting | Now | Why |
|---|---|---|---|
| hama.com | broken | working, as something else | in a browser it forwards to countries.hama.com: Hama International, a company site. The first visit showed the page but timed out before it was recorded; a second, with a longer wait, recorded HTTP 200 and the title. The certificate error was the script's. |
| nzira.com | broken | a placeholder | a contact page "for any business inquiries" |
| imba.com | broken | could not tell | a security check page; the site behind it was not seen |
| kumusha.com | could not tell | lands on a domain seller | it forwards to a for-sale page |
| mukuru.com | could not tell | working, and from the region | I know the name |
| mbira.com | from the region | working, as something else | a company called Mbira Technologies; nothing ties it to the region |
| rufaro.com | could not tell | working, as something else | a lodge and travel site; I do not read it as from our region |
| nhaka.com | lands on a domain seller | a placeholder | "NameBright - Coming Soon" is a registrar's default page, not a for-sale page |

Unchanged after the second look: nzou.com (the connection was reset in the browser too),
musika.com (it forwards to an address that does not exist), upfumi.com, nyasha.com and
ropafadzo.com (expired or not connected), sadza.com (confirmed: a site for Zimbabweans
abroad), tatenda.com (a blank page).

`vakaimba.com` left my list of ten names; `imbayangu.com` ("my house") took its place.

The first sorting is the first commit in this repository's history. Nothing was removed
from it; it was corrected on top.
