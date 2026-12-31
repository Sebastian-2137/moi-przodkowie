# Moi przodkowie

[English](README.md) · **Polski**

Poradnik szukania przodków, wolny automat do Geneteki i generator drzewa. Drzewo powstaje w jednym z trzech formatów, zawsze z tym samym wyglądem.

| Format | Co dostajesz | Dla kogo |
|---|---|---|
| `html` | jeden plik `tree.html` ze skanami w środku | do wysłania rodzinie, otwiera się bez internetu |
| `artifact` | jeden plik `artifact.html` | do opublikowania w Claude, na początku prywatnie |
| `pwa` | folder, który po umieszczeniu na stronie da się zainstalować na telefonie | dla osób z własnym hostingiem |

## Mam tylko przeglądarkę

1. Kliknij **Use this template → Create a new repository** i wybierz **Private**. Nie używaj „Fork”, bo kopia będzie publiczna.
2. Otwórz czat z AI, wgraj [AI-INSTRUCTIONS.pl.md](AI-INSTRUCTIONS.pl.md) i [GUIDE.pl.md](GUIDE.pl.md), napisz, co wiesz o rodzinie.
3. AI podaje linki do Geneteki. Otwierasz je, kopiujesz całą stronę i wklejasz na czat.
4. AI oddaje plik `tree.json`. W swoim repo utwórz go jako `my-tree/tree.json`. Skany wgraj do `my-tree/scans/`.
5. Zakładka **Actions → Build tree → Run workflow**, wybierz format. Po chwili na dole strony uruchomienia jest plik `finished-tree` do pobrania.

## Mam Claude Code albo terminal

Potrzebny jest Node 20 lub nowszy, bez żadnych bibliotek.

```bash
node generator/generate.js example-pl         # wszystkie formaty
node generator/generate.js my-tree html       # tylko jeden
```

Wynik jest w `<folder>/output/`. Strona drzewa jest po polsku. Po angielsku będzie, gdy wpiszesz `"jezyk": "en"` w `tree.json`.

Komunikaty skryptów i nazwy plików są po angielsku. Starsze polskie nazwy, np. `drzewo.json` i `skany`, nadal działają.

### Skill `/ancestors` w Claude Code

Pobierz swoje repo, otwórz w jego folderze Claude Code (`claude`) i wpisz:

```text
/ancestors Szukam rodziców pradziadka, znam jego imię, nazwisko i wieś
```

- Wpisujesz to **raz na rozmowę**. Potem piszesz normalnie: „szukaj dalej”, „zrób drzewo w HTML”.
- W nowej rozmowie wpisz samo `/ancestors`. Claude przeczyta `my-tree/NOTES.md` i wróci do miejsca, w którym skończyliście.
- Skill jest w `.claude/skills/ancestors/` i działa w folderze tego repo, bez instalowania.

**Artefakt:** w Claude Code napisz „opublikuj `my-tree/output/artifact.html` jako artefakt, bez zmian”. **PWA:** wgraj cały folder `pwa` na hosting z https. Strona na hostingu jest zwykle publiczna, więc zabezpiecz ją hasłem.

## Automat do Geneteki

```bash
node scripts/geneteka.js my-tree
```

Czyta `my-tree/queries.json`, wyniki zapisuje w `my-tree/results/`:

```json
{
 "kontrola": {"woj": "13sk", "rodzaj": "sluby", "nazwisko": "...", "nazwisko2": "...", "od": 1840, "do": 1885, "oczekiwane": 1},
 "zapytania": [{"woj": "13sk", "rodzaj": "urodzenia", "nazwisko": "...", "nazwisko2": "...", "od": 1880, "do": 1890}]
}
```

- **Kontrola** to wyszukiwanie, którego wynik sprawdzasz najpierw sam w przeglądarce. `oczekiwane` to liczba wierszy.
- Między zapytaniami jest 15 sekund. 30 zapytań to ok. 8 minut.
- Automat porównuje liczbę wierszy z licznikiem. Gdy pobrał np. 7 z 92, pisze „INCOMPLETE” (niepełne) i zapisuje link w `TO-OPEN.md`. Kliknij go, a zobaczysz całą listę w przeglądarce.
- **Automat często nie dostaje całej listy.** W teście na 10 zapytań pełny wynik był w 3, w 7 brakowało wierszy. Zawsze sprawdź linki z `TO-OPEN.md`, zanim uznasz, że kogoś nie ma.
- Automat zna tylko Genetekę. Inne bazy, np. Lubgens, BaSIA i PTG, są w [poradniku](GUIDE.pl.md) i trzeba je sprawdzić ręcznie.
- Gdy automat stanie, AI pyta, czy szukać dalej. Po trzech próbach bez niczego nowego pisze, czego potrzeba do dalszego szukania.
- Przy błędzie, blokadzie albo niezgodnej kontroli automat się zatrzymuje. Nie obchodź tego.
- Raz sprawdzone zapytanie nie jest wysyłane drugi raz.
- Genetekę prowadzą wolontariusze Polskiego Towarzystwa Genealogicznego. Możesz ich [wesprzeć](https://genealodzy.pl/donate-pol).

### Gdy automat nie działa: stealth browser (Claude Code)

[stealth-browser-mcp](https://github.com/vibheksoni/stealth-browser-mcp) pozwala Claude Code obsługiwać prawdziwą przeglądarkę. Instalacja jest opisana w jego repo. Przydaje się, gdy automat pisze „unknown response layout” (nieznany układ odpowiedzi), bo Geneteka zmieniła stronę, albo gdy inny portal działa tylko w przeglądarce.

Wklej do Claude Code:

```text
Użyj stealth browsera. Otwórz <link do wyszukiwania>, poczekaj na tabelę i odczytaj wiersze.
Jedna karta, co najmniej 15 sekund między stronami Geneteki. Zacznij i skończ zapytaniem kontrolnym.
Porównaj liczbę wierszy z licznikiem na stronie. Przy kodzie 403 lub 429, captchy
albo brakujących wierszach przestań i daj mi link do otwarcia ręcznie.
```

To nie jest sposób na blokadę.

## Prywatność

- O osobie z `"zyje": true` w gotowym drzewie jest tylko imię i nazwisko. Tak samo, gdy w czterech najmłodszych pokoleniach nie napiszesz, czy żyje.
- `tree.json` zawiera wszystko, co wpiszesz. Trzymaj go w prywatnym repo.
- Sprawdź, czy Twoje repo jest prywatne, zanim dodasz folder rodziny: nazwisk, skanów i `NOTES.md` nic nie ukrywa. W publicznym repo nie używaj `git add .`.
- Drzewo pobiera czcionki z Google Fonts. Bez internetu użyje zwykłych.
- Skany mają własne zasady publikacji, sprawdź je w archiwum.

Rodziny w folderach `example-pl` i `example` są zmyślone.
