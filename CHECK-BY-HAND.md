# To check by hand before this page goes out

The first sorting of the 65 taken words was made by a script that opened each front page
once. A reviewer found it trusted the script too much. These are the ones to open in a real
browser and judge with my own eyes. What I see goes into `data/classes.json` under `seen`,
the name moves to the class it belongs in, and `reviewed` records that I checked.

## The script's visit failed: does the site really not work?

| Name | What the script got | What I see in the browser |
|---|---|---|
| hama.com | a certificate error | |
| nzira.com | a certificate error | |
| nzou.com | a timeout | |
| musika.com | has an address, but the page was "not found" | |
| imba.com | "502 Bad gateway" | |
| upfumi.com | "This store is unavailable" | |
| nyasha.com | "Squarespace - Website Expired" | |
| ropafadzo.com | a Wix "connect your domain" error | |

## Names I know that the script could not read

| Name | What the script got | What I know |
|---|---|---|
| mukuru.com | a bot check, no title | |
| sadza.com | a title that is only "Sadza.com" | |
| mbira.com | "Mbira Technologies" | |
| rufaro.com | "Home - Rufaro" | |
| kumusha.com | no title | |
| tatenda.com | no title | |

## One phrase to read again

`vakaimba.com`: I listed it as *vaka imba*, "build a house". Joined up, does it also read
as "they sang"? If yes, it should not be in the ten I would register first.

## When this is done

Tell Claude Code what you saw for each, have it update `data/classes.json`, run
`node build.mjs`, and read the new counts on the page before anything is pushed.
