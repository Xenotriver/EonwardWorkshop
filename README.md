# Eonward Workshop

Osobna aplikacja do projektowania zawartości [Eonward](https://github.com/Xenotriver/SpaceProgramManager), testowania interfejsu i sprawdzania granic modeli gry. Praca offline na Windowsie i Lubuntu, jeden przenośny katalog danych i stały ciemny motyw.

**0.2.0 · W0–W2** — lokalny edytor silników, hamownia, profile, produkcja, magazyn i CLI. Pierwsze wydanie przetestowano na Windowsie x64. Wydanie Linux x64 wymaga próby na Lubuntu. Importer gry pozostał w W10.

[Start i eksperyment 10 m](docs/start.md) · [Skrypty i CLI](docs/cli.md) · [Budowanie i testy](docs/verification.md)

Mając SDK .NET 8, uruchom `dotnet run -- serve --workspace Workspace`. W wersji przenośnej wystarczy otworzyć Workshop.exe na Windowsie albo wykonać `chmod +x Workshop && ./Workshop` na Lubuntu. Pliki wykonywalne są produktami kompilacji i pozostają poza historią Git.

![Projekt A-4 w Workshop 0.2.0](docs/preview.png)

## Od czego zacząć

- [Plan, diagram zależności i wspólne wymagania](docs/roadmap.md)
- [W0 · Pierwsze uruchomienie na obu systemach](docs/etapy/W0-fundament.md)
- [W2 · Presety z lat 1946–1969 i test silnika o średnicy 10 m](docs/etapy/W2-silniki.md)
- [W4 · Saturn V bez ładunku z poziomu skryptu](docs/etapy/W4-rakiety.md)
- [W6 · Dwa warianty menu budowy i eksport kompleksu](docs/etapy/W6-kolonia.md)
- [W10 · Zgodność paczek z grą](docs/etapy/W10-integracja.md)

## Organizacja pracy

[GitHub Issues](https://github.com/Xenotriver/EonwardWorkshop/issues) służą do śledzenia postępu. Każdy etap ma listę zadań, zależności, wyłączenia i testy odbiorcze. Kopię specyfikacji do przeglądania w podróży znajdziesz w [docs/etapy](docs/etapy).

Pierwszy użyteczny zakres obejmuje W0, W1 i W2. Po W1 można też przejść bezpośrednio do budynków i menu kolonii w W5–W6.
