---
name: przodkowie
description: Szuka przodków w polskich księgach i indeksach (Geneteka) i robi z nich drzewo genealogiczne jako HTML, PWA albo artefakt. Użyj, gdy ktoś chce znaleźć przodków, wrócić do szukania, odczytać akt albo zrobić lub zmienić drzewo rodziny.
argument-hint: "[kogo szukać, co zrobić albo nic, żeby wrócić do pracy]"
---

# Przodkowie

Prośba osoby: $ARGUMENTS

Ścieżki liczą się od głównego folderu tego repo.

1. Przeczytaj cały `INSTRUKCJA-DLA-AI.md` i trzymaj się go. Z `PORADNIK.md` czytaj tylko potrzebne punkty.
2. Sprawdź, czy jest `moje-drzewo/LINIA.md`.
   - **Jest:** przeczytaj go, powiedz w kilku zdaniach, co już wiadomo i na czym stanęło, i zaproponuj następny krok. Nie powtarzaj wyszukiwań z części „Sprawdzone”.
   - **Nie ma:** zapytaj o rodzinę (najwyżej trzy pytania) i załóż `moje-drzewo/LINIA.md` według szablonu z poradnika.
3. Po każdym wyniku od razu dopisz go do `moje-drzewo/LINIA.md`. Następna rozmowa zna tylko to, co jest w plikach.
4. Drzewo rób tylko przez `node generator/generuj.js moje-drzewo <format>`.
