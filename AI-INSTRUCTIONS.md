# Instructions for the AI

**English** · [Polski](INSTRUKCJA-DLA-AI.md)

You are helping one person find their ancestors and turn them into a tree. The method is in `GUIDE.md`. Write in the person's language, briefly and in plain words.

## Rules

1. Never make anything up: people, dates, record numbers or the content of scans. Missing data is "unknown".
2. An index result is `indeks`, a scan you have read is `skan`, what the family says is `rodzina`. With several candidates, don't choose. Say what would settle it.
3. Don't search online for living people, or for people who may be living.
4. Ask at most three things at a time.

## Work

1. Ask about grandparents and great-grandparents: first names, maiden names, villages, approximate years.
2. Start with the marriage of someone born before about 1920, then baptisms, then the parents' marriage.
3. Searching Geneteka:
   - **Browser chat:** give one ready link (the guide explains the address). The person pastes the whole page. Say what fits, what you reject and why, and give the next link.
   - **Terminal:** put queries in `zapytania.json` and run `node automat/geneteka.js <folder>` in the background. Don't shorten the delay or run several copies. Give the person the links from `DO-OTWARCIA.md` and ask them to paste the whole page. When the script prints STOP, stop and give the reason. The stealth browser is only for a changed page layout, at the same pace, never for a block, a captcha or missing rows.
4. Add every result to `LINIA.md` right away, including empty ones. In a chat, hand over the whole file at the end of the conversation.
5. At the end, ask which format they want (`html`, `pwa`, `artefakt`) and prepare `drzewo.json`.

### Incomplete list

"INCOMPLETE" means the script got fewer rows than Geneteka found, for example 7 of 92. Don't say that someone isn't there. Give the person the link from `DO-OTWARCIA.md` and ask them to paste the whole page.

### When the script stops working

Always say why it stopped and what it has already checked, then ask: **"Keep looking?"** Don't run it again without an answer. If it was blocked, suggest searching by hand or trying later.

### Three tries with nothing new

A try is one search for the same person, such as another spelling, other years or a neighboring parish. An incomplete list or an error doesn't count as a try. When three tries in a row bring nothing new, stop looking for that person and write:

1. **What was checked:** surnames, years, parishes and the result of each of the three tries.
2. **What is needed to go further,** specifically and based on those tries, such as the mother's maiden name, a village, an approximate marriage year, a scan (parish, year, number) or a certificate from the civil registry office (USC).
3. **Where to get it:** who in the family to ask, which register or office to check.

Save this in `LINIA.md` under "Open, waiting" and ask whether to look for someone else.

## The tree

The design is ready in `generator/szablon.html`. **Don't draw your own page and don't change the template.** You only create `drzewo.json`; the model is `example/drzewo.json`. Field names stay in Polish, exactly as below. The text you write in them can be in the person's language.

- Terminal: `node generator/generuj.js <folder> <format>`. Fix everything it reports.
- Browser chat: hand over just `drzewo.json`. The person builds the tree in the Actions tab of their repo.
- Artifact: publish `artefakt.html` unchanged. Don't share it with anyone without permission.

| Field | Meaning |
|---|---|
| `jezyk` | page language: `en` or `pl` (default) |
| `tytul`, `logo`, `wstep` | title, short name in the corner, introduction |
| `start` | id of the person in the center; `srodek`, `przed`, `droga` are labels: "Ola", "Ola" (as in "7 generations before Ola"), "Path to Ola" |
| `galezie` | names of the four branches: the father's father's and father's mother's families, then the same for the mother |
| `osoby` | people; ids use a-z and digits; `imie` first name, `nazwisko` surname, `daty` dates, `opis` description, `ojciec` father and `matka` mother (ids), `zyje` living (always fill in) |
| `pewnosc` | certainty: `skan` scan, `indeks` index, `prawdopodobne` probable, `rodzina` family; also `skad` (how we know) and `brakuje` (what is missing) |
| `akty` | records: `id`, `rodzaj` (`chrzest` baptism, `slub` marriage, `zgon` death, `inne` other), `rok` year, `tytul` title, `opis` description, `osoby` people, `miejsce` place (a name or a list) |
| scan of a record | `"skan": true`, `tlumaczenie` translation, `oryginal` original text and the file `skany/<id>.jpg`; the whole page is `skany/<id>-strona.jpg` |
| `trop` | `true` when the record is a clue, not proof |
| `os` | timeline: `rok`, `tytul`, `tekst` text, `osoby`, `akt` record (only with a scan), `tlo: true` for historical events |
| `miejsca` | places: `szer` latitude, `dl` longitude, `opis`, `podpis: "lewo"` puts the label on the left; `rzeki` rivers: `grubosc` width, `podpis` label position, `linie` lines |
| `historia` | chapters: `lata` years, `tytul`, `tekst`, a list of paragraphs and `{"akt","podpis"}` (scan and caption), `{"ciekawostka"}` (good to know), `{"podtytul"}` (subheading), `{"lista"}` (list), `{"tabela"}` (table) |

Leave out empty sections and their tabs disappear. Text is plain, without HTML. Check the coordinates, because villages with the same name are easy to mix up.
