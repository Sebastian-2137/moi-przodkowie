# Moi przodkowie (My Ancestors)

**English** · [Polski](README.pl.md)

Find your Polish ancestors with AI and turn them into a family tree. This repo has a research guide, a slow script for Geneteka (the main free index of Polish parish and civil records) and a tree generator. The tree comes in one of three formats and always looks the same.

| Format | What you get | Best for |
|---|---|---|
| `html` | one `tree.html` file with the scans inside | sending to family, opens offline |
| `artifact` | one `artifact.html` file | publishing in Claude, private at first |
| `pwa` | a folder that can be installed on a phone once it is hosted | people with their own hosting |

You don't need to know Polish. The AI can read the Polish, Latin, Russian and German records with you, but check its reading of names and dates against the scan.

## I only have a browser

1. Click **Use this template → Create a new repository** and choose **Private**. Don't use "Fork", because the copy would be public.
2. Open an AI chat, upload [AI-INSTRUCTIONS.md](AI-INSTRUCTIONS.md) and [GUIDE.md](GUIDE.md), and write what you know about your family.
3. The AI gives you Geneteka links. Open them, copy the whole page and paste it into the chat.
4. The AI gives you a `tree.json` file. Add it to your repo as `my-tree/tree.json`. Upload scans to `my-tree/scans/`.
5. Go to **Actions → Build tree → Run workflow** and choose a format. After a moment, the `finished-tree` file appears at the bottom of the run page, ready to download.

## I have Claude Code or a terminal

You need Node 20 or newer and no libraries.

```bash
node generator/generate.js example            # all formats
node generator/generate.js my-tree html       # just one
```

The result is in `<folder>/output/`. For a tree page in English, put `"jezyk": "en"` in `tree.json`, as in [example/tree.json](example/tree.json).

### The `/ancestors` skill in Claude Code

Download your repo, open Claude Code in its folder (`claude`) and type:

```text
/ancestors I'm looking for my great-grandfather's parents. I know his name and village.
```

- Type it **once per conversation**. After that, write normally: "keep looking", "make the tree in HTML".
- In a new conversation, type just `/ancestors`. Claude reads `my-tree/NOTES.md` and picks up where you stopped.
- The skill is in `.claude/skills/ancestors/` and works inside this repo's folder, with nothing to install.

**Artifact:** in Claude Code, write "publish `my-tree/output/artifact.html` as an artifact, unchanged". **PWA:** upload the whole `pwa` folder to https hosting. Hosted pages are usually public, so protect yours with a password.

## Files in your folder

| Name | What it is |
|---|---|
| `my-tree` | the folder for your family |
| `tree.json` | tree data |
| `NOTES.md` | research notes |
| `queries.json` | queries for the script |
| `scans`, `results`, `output` | scans, script results, finished tree |
| `TO-OPEN.md` | links to open by hand |

The field names inside `tree.json` and `queries.json` are in Polish. They are explained below and in [AI-INSTRUCTIONS.md](AI-INSTRUCTIONS.md). The older Polish file names, such as `drzewo.json` and `skany`, still work.

## The Geneteka script

```bash
node scripts/geneteka.js my-tree
```

It reads `my-tree/queries.json` and saves results in `my-tree/results/`:

```json
{
 "kontrola": {"woj": "13sk", "rodzaj": "sluby", "nazwisko": "...", "nazwisko2": "...", "od": 1840, "do": 1885, "oczekiwane": 1},
 "zapytania": [{"woj": "13sk", "rodzaj": "urodzenia", "nazwisko": "...", "nazwisko2": "...", "od": 1880, "do": 1890}]
}
```

| Field | Meaning |
|---|---|
| `woj` | region code, listed in the [guide](GUIDE.md#6-geneteka) |
| `rodzaj` | `urodzenia` births, `sluby` marriages, `zgony` deaths |
| `nazwisko`, `nazwisko2` | surname, second surname |
| `od`, `do` | from year, to year |

- **The control query** (`kontrola`) is a search you first check yourself in a browser. `oczekiwane` is the expected number of rows.
- There are 15 seconds between queries. 30 queries take about 8 minutes.
- The script compares the number of rows with Geneteka's counter. If it got, say, 7 of 92, it prints "INCOMPLETE" and saves a link in `TO-OPEN.md`. Open the link to see the whole list in your browser.
- **The script often doesn't get the whole list.** In a test of 10 queries, 3 were complete and 7 had missing rows. Always check the links in `TO-OPEN.md` before you decide someone isn't there.
- The script only knows Geneteka. Other databases, such as Lubgens, BaSIA and PTG, are in the [guide](GUIDE.md) and have to be checked by hand.
- When the script stops, the AI asks whether to keep looking. After three tries with nothing new, it tells you what it needs to go further.
- The script stops on an error, a block or a control query that doesn't match. Don't work around this.
- A query that has already been checked isn't sent again.
- Geneteka is run by volunteers of the Polish Genealogical Society. You can [support them](https://genealodzy.pl/donate-pol).

### When the script doesn't work: stealth browser (Claude Code)

[stealth-browser-mcp](https://github.com/vibheksoni/stealth-browser-mcp) lets Claude Code operate a real browser. Its repo explains how to install it. It helps when the script prints "unknown response layout" because Geneteka changed its page, or when another site only works in a browser.

Paste into Claude Code:

```text
Use the stealth browser. Open <search link>, wait for the table and read the rows.
One tab, at least 15 seconds between Geneteka pages. Start and end with the control query.
Compare the number of rows with the counter on the page. On code 403 or 429, a captcha
or missing rows, stop and give me a link to open by hand.
```

This is not a way around a block.

## Privacy

- For a person with `"zyje": true` (living), the finished tree shows only their first name and surname. The same applies to the four youngest generations if you don't say whether someone is living.
- `tree.json` contains everything you type. Keep it in a private repo.
- Check that your repo is private before you add your family's folder: nothing hides the names, scans or `NOTES.md`. Don't use `git add .` in a public repo.
- The tree loads fonts from Google Fonts. Offline, it uses ordinary ones.
- Scans have their own publishing rules. Check them with the archive.

The families in `example` and `example-pl` are made up.
