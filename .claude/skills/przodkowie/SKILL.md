---
name: przodkowie
description: Finds Polish ancestors in registers and indexes (Geneteka) and turns them into a family tree as HTML, PWA or an artifact. Use when someone wants to find ancestors, resume the search, read an old record, or make or change a family tree. Także po polsku, gdy ktoś chce znaleźć przodków, wrócić do szukania, odczytać akt albo zrobić drzewo rodziny.
argument-hint: "[who to find, what to do, or nothing to resume]"
---

# Ancestors

The person's request: $ARGUMENTS

Reply in the person's language. Paths are relative to the root of this repo.

1. Read all of `AI-INSTRUCTIONS.md` (Polish: `INSTRUKCJA-DLA-AI.md`) and follow it. From `GUIDE.md` (Polish: `PORADNIK.md`) read only the sections you need.
2. Check whether `moje-drzewo/LINIA.md` exists.
   - **It does:** read it, say in a few sentences what is known and where things stopped, and suggest the next step. Don't repeat searches listed under "Checked" ("Sprawdzone").
   - **It doesn't:** ask about the family (at most three questions) and create `moje-drzewo/LINIA.md` from the template in the guide.
3. Add every result to `moje-drzewo/LINIA.md` right away. The next conversation knows only what is in the files.
4. Build the tree only with `node generator/generuj.js moje-drzewo <format>`. If the person doesn't write in Polish, set `"jezyk": "en"` in `drzewo.json`.
