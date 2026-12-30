# Moi przodkowie

> **In English:** a template for finding Polish ancestors with AI and turning them into a family tree (HTML, PWA or Claude artifact). The guide is in Polish, but you can ask your AI to work with you in English.

Poradnik szukania przodków, wolny automat do Geneteki i generator drzewa. Drzewo powstaje w jednym z trzech formatów, zawsze z tym samym wyglądem.

| Format | Co dostajesz | Dla kogo |
|---|---|---|
| `html` | jeden plik `drzewo.html` ze skanami w środku | do wysłania rodzinie, otwiera się bez internetu |
| `artefakt` | jeden plik `artefakt.html` | do opublikowania w Claude, na początku prywatnie |
| `pwa` | folder, który po umieszczeniu na stronie da się zainstalować na telefonie | dla osób z własnym hostingiem |

## Mam tylko przeglądarkę

1. Kliknij **Use this template → Create a new repository** i wybierz **Private**. Nie używaj „Fork”, bo kopia będzie publiczna.
2. Otwórz czat z AI, wgraj [INSTRUKCJA-DLA-AI.md](INSTRUKCJA-DLA-AI.md) i [PORADNIK.md](PORADNIK.md), napisz, co wiesz o rodzinie.
3. AI podaje linki do Geneteki. Otwierasz je, kopiujesz całą stronę i wklejasz na czat.
4. AI oddaje plik `drzewo.json`. W swoim repo utwórz go jako `moje-drzewo/drzewo.json`. Skany wgraj do `moje-drzewo/skany/`.
5. Zakładka **Actions → Zrób drzewo → Run workflow**, wybierz format. Po chwili na dole strony uruchomienia jest plik `gotowe-drzewo` do pobrania.

## Mam Claude Code albo terminal

Potrzebny jest Node 20 lub nowszy, bez żadnych bibliotek.

```bash
node generator/generuj.js przyklad            # wszystkie formaty
node generator/generuj.js moje-drzewo html    # tylko jeden
```

Wynik jest w `<folder>/gotowe/`.

### Skill `/przodkowie` w Claude Code

Pobierz swoje repo, otwórz w jego folderze Claude Code (`claude`) i wpisz:

```text
/przodkowie Szukam rodziców pradziadka, znam jego imię, nazwisko i wieś
```

- Wpisujesz to **raz na rozmowę**. Potem piszesz normalnie: „szukaj dalej”, „zrób drzewo w HTML”.
- W nowej rozmowie wpisz samo `/przodkowie`. Claude przeczyta `moje-drzewo/LINIA.md` i wróci do miejsca, w którym skończyliście.
- Skill jest w `.claude/skills/przodkowie/` i działa w folderze tego repo, bez instalowania.

**Artefakt:** w Claude Code napisz „opublikuj `moje-drzewo/gotowe/artefakt.html` jako artefakt, bez zmian”. **PWA:** wgraj cały folder `pwa` na hosting z https. Strona na hostingu jest zwykle publiczna, więc zabezpiecz ją hasłem.

## Automat do Geneteki

```bash
node automat/geneteka.js moje-drzewo
```

Czyta `moje-drzewo/zapytania.json`, wyniki zapisuje w `moje-drzewo/wyniki/`:

```json
{
 "kontrola": {"woj": "13sk", "rodzaj": "sluby", "nazwisko": "...", "nazwisko2": "...", "od": 1840, "do": 1885, "oczekiwane": 1},
 "zapytania": [{"woj": "13sk", "rodzaj": "urodzenia", "nazwisko": "...", "nazwisko2": "...", "od": 1880, "do": 1890}]
}
```

- **Kontrola** to wyszukiwanie, którego wynik sprawdzasz najpierw sam w przeglądarce. `oczekiwane` to liczba wierszy.
- Między zapytaniami jest 120 sekund, bo o tyle prosi [robots.txt Geneteki](https://geneteka.genealodzy.pl/robots.txt). 30 zapytań to ponad godzina, więc zostaw go w tle.
- Automat porównuje liczbę wierszy z licznikiem. Gdy pobrał np. 7 z 92, pisze „NIEPEŁNE” i zapisuje link w `DO-OTWARCIA.md`. Kliknij go, a zobaczysz całą listę w przeglądarce.
- Gdy automat stanie, AI pyta, czy szukać dalej. Po trzech próbach bez niczego nowego pisze, czego potrzeba do dalszego szukania.
- Przy błędzie, blokadzie albo niezgodnej kontroli automat się zatrzymuje. Nie obchodź tego.
- Raz sprawdzone zapytanie nie jest wysyłane drugi raz.
- Genetekę prowadzą wolontariusze Polskiego Towarzystwa Genealogicznego. Możesz ich [wesprzeć](https://genealodzy.pl/donate-pol).

### Gdy automat nie działa: stealth browser (Claude Code)

[stealth-browser-mcp](https://github.com/vibheksoni/stealth-browser-mcp) pozwala Claude Code obsługiwać prawdziwą przeglądarkę. Instalacja jest opisana w jego repo. Przydaje się, gdy automat pisze „odpowiedź ma nieznany układ”, bo Geneteka zmieniła stronę, albo gdy inny portal działa tylko w przeglądarce.

Wklej do Claude Code:

```text
Użyj stealth browsera. Otwórz <link do wyszukiwania>, poczekaj na tabelę i odczytaj wiersze.
Jedna karta, co najmniej 120 sekund między stronami Geneteki. Zacznij i skończ zapytaniem kontrolnym.
Porównaj liczbę wierszy z licznikiem na stronie. Przy kodzie 403 lub 429, captchy
albo brakujących wierszach przestań i daj mi link do otwarcia ręcznie.
```

To nie jest sposób na blokadę.

## Prywatność

- O osobie z `"zyje": true` w gotowym drzewie jest tylko imię i nazwisko. Tak samo, gdy w czterech najmłodszych pokoleniach nie napiszesz, czy żyje.
- `drzewo.json` zawiera wszystko, co wpiszesz. Trzymaj go w prywatnym repo.
- Drzewo pobiera czcionki z Google Fonts. Bez internetu użyje zwykłych.
- Skany mają własne zasady publikacji, sprawdź je w archiwum.

Rodzina w folderze `przyklad` jest zmyślona.
