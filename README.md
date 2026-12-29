# Eonward Workshop

Osobna aplikacja do projektowania zawartości [Eonward](https://github.com/Xenotriver/SpaceProgramManager), testowania interfejsu i sprawdzania granic modeli gry. Praca offline na Windowsie i Lubuntu, jeden przenośny katalog danych i stały ciemny motyw.

**[Workshop w przeglądarce](docs/web.md)** działa bez instalacji dzięki WebAssembly. Projekt zapisuje się w bieżącym profilu przeglądarki. W ustawieniach możesz pobrać `project.json` lub wczytać zapis z komputera.

**[Otwórz Studio 3D](https://xenotriver.github.io/EonwardWorkshop/#studio)** — w zakładce **Silniki** przełączaj się między przekrojem 2D i modelem 3D. Wymiary, paliwo i liczba komór wpływają na osiągi w obu widokach. Pod modelem możesz włączyć przekrój oraz podgląd strugi. Próba pokazuje też skutki awarii. [Instrukcja i zgodność zapisów](docs/studio.md).

**[Klastry silników](docs/studio.md#jeden-silnik-czy-klaster)** · W **Studio 3D → Układ** wybierz duet, cztery komory RD, dziewięć silników w układzie 8+1, N1, Super Heavy lub własne pierścienie. Edytor obsługuje do 64 wylotów na zespół. Przycisk **Spód** pokazuje rozmieszczenie dysz również w zakładce Rakiety.

![Studio 3D w Workshop](docs/cluster.png)

**0.7.0 · W7** — [wizualny edytor badań](docs/technologie.md), warunki AND/OR, porównanie dostępności części i zakresów parametrów, profile W1 oraz [przykład do importu](examples/research.json). Przed aktualizacją zachowaj kopię Workspace. Pierwszy zapis przenosi projekt do formatu 4.

![Warunki odblokowania turbopomp](docs/research.png)

**W5 i W6** — edytor budynków, warianty środowiskowe, budowa kolonii w dwóch trybach i eksport kompleksów. Wersję Linux x64 sprawdzono na Debianie 13. Próby na Windowsie i Lubuntu są jeszcze przed nami.

[Próba tlenowa i model kolonii](docs/kolonia.md) · [Przykładowy heks](examples/colony.json)

![Próba tlenowa w trybie PLAY](docs/colony.png)

[Start i eksperyment 10 m](docs/start.md) · [Skrypty i CLI](docs/cli.md) · [Budowanie i testy](docs/verification.md)

Mając SDK .NET 8, uruchom `dotnet run -- serve --workspace Workspace`. W wersji przenośnej wystarczy otworzyć Workshop.exe na Windowsie albo wykonać `chmod +x Workshop && ./Workshop` na Lubuntu. Pliki wykonywalne są produktami kompilacji i pozostają poza historią Git.

W **Rakiety → Saturn V** wczytaj trzy stopnie AS-506. Zmień liczbę silników na pierwszym stopniu i sprawdź różnicę w TWR. W **Ładunkach** wygeneruj satelitę z dwiema funkcjami. Zapisz go i wybierz w zakładce **Rakiety → Ładunek**. Skróty do [danych wejściowych](examples/saturn.json), [skryptu](examples/saturn.ps1) i [modelu porównania](docs/verification.md).

![Saturn V w Workshop 0.4.0](docs/saturn.png)

W **Fizyka A/B → Źródło danych** wybierz szkic, wcześniejszą próbę lub **Przykład · 4 × 763 × 114 mm**. Otrzymasz dwa przebiegi dla tej samej konstrukcji. Produkcja silników i zwykła hamownia nadal używają W2.

![Porównanie W2 i W2.5 dla czterech krótkich komór](docs/physics.png)

## Od czego zacząć

- [Plan, diagram zależności i wspólne wymagania](docs/roadmap.md)
- [W0 · Pierwsze uruchomienie na obu systemach](docs/etapy/W0-fundament.md)
- [W2 · Presety z lat 1946–1969 i test silnika o średnicy 10 m](docs/etapy/W2-silniki.md)
- [W2.5 · Porównanie fizyki i przebiegu awarii](docs/etapy/W2.5-fizyka.md)
- [W3 · Generator i ręczny montaż ładunków](docs/etapy/W3-ladunki.md)
- [W3–W4 · Podzadania #17–#29](docs/etapy/W3-W4-zadania.md)
- [W4 · Saturn V bez ładunku z poziomu skryptu](docs/etapy/W4-rakiety.md)
- [W6 · Dwa warianty menu budowy i eksport kompleksu](docs/etapy/W6-kolonia.md)
- [W10 · Zgodność paczek z grą](docs/etapy/W10-integracja.md)

## Organizacja pracy

[GitHub Issues](https://github.com/Xenotriver/EonwardWorkshop/issues) służą do śledzenia postępu. Każdy etap ma listę zadań, zależności, wyłączenia i testy odbiorcze. Kopię specyfikacji do przeglądania w podróży znajdziesz w [docs/etapy](docs/etapy).

Pierwszy użyteczny zakres obejmuje W0, W1 i W2. Po W1 można też przejść bezpośrednio do budynków i menu kolonii w W5–W6.
