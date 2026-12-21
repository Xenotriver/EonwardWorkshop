# Workshop 0.2.0 · odbiór W0–W2

## Architektura i decyzje

Aplikacja .NET 8 udostępnia lokalny interfejs HTML/CSS/JS przez Kestrel na losowym porcie adresu 127.0.0.1. Rysunki i wykresy są generowane w SVG. Wszystkie zasoby UI są osadzone w programie. Obsługa żądań w [Program.cs](../Program.cs) i CLI używają tych samych typów z [Core](../Core). Stan projektu znajduje się w wybranym katalogu. Zmiany używają blokady, kontroli wersji, pliku tymczasowego i wymiany z kopią poprzedniej wersji.

W0 zakładał próbę Godota. W środowisku roboczym brakowało Godota i SDK, a potrzebna była dostępna od razu paczka offline na dwa systemy. Wybrano lokalne UI w domyślnej przeglądarce i dołączony runtime .NET. Nie przeprowadzono porównania Godota z Avalonią. Ta wersja pozwala sprawdzić zachowanie i ergonomię menu. Przeniesienie kontrolek do gry będzie wymagało osobnej pracy.

## Pochodzenie modelu

Z [Xenotriver/SpaceProgramManager w rewizji 04740505](https://github.com/Xenotriver/SpaceProgramManager/tree/04740505667893b1e7fb7e515b658d12b24b6974/Sim) pochodzi katalog Hardware bez VerticalFlight oraz Time/DeterministicRandom.cs. Kod źródłowy gry pozostaje bez zmian. Lokalna kopia ma dwie modyfikacje.

- EngineEvaluator wydziela ścieżkę EvaluatePrepared, aby w LAB dopuścić jawnie wybrane średnice powyżej granicy normalizacji. Zwykła ścieżka nadal normalizuje projekt.
- EngineTestRun wydziela RunPrepared i SampleAt. Dzięki temu obserwację można uciąć w wybranym czasie, a wynik spoza zakresu gry przechodzi ten sam mechanizm losowania zdarzeń.

Wejścia trafiają do EngineDesign. Wartości przed normalizacją, po normalizacji i zastosowane należą do osobnych pól raportu. Wymiary są w mm, ciśnienia w barach, wysokość w km, masy w kg, czas w s, ciąg w N (wyświetlany w kN). Przypadki bez wyniku dostają diagnostykę. Granicę Sim można przekroczyć w LAB dla komory ciekłej powyżej 1200 mm i wylotu powyżej 3000 mm. Limit Workshop to 20 000 mm. Przy wartości współczynnika ciągu 0,05 i nominalnej krzywej silnika ciekłego aplikacja pokazuje MODEL_FLOOR. W2 nie rozszerza kalibracji modelu.

## Budowanie

W katalogu repozytorium z SDK .NET 8 (sprawdzono 8.0.428) wykonaj poniższe polecenia. Pierwsze przywrócenie pakietów wymaga dostępu do NuGet.

```sh
dotnet restore
dotnet publish -c Release -r win-x64 --self-contained true --no-restore -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=None -o out/win-x64
dotnet publish -c Release -r linux-x64 --self-contained true --no-restore -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=None -o out/linux-x64
```

Skopiuj Workshop.exe i Workshop do jednego katalogu z prawem zapisu, obok [instrukcji](start.md) i [opisu CLI](cli.md). Dane użytkownika nie wchodzą do dystrybucji.

## Próby automatyczne

Wymagany jest Node.js (sprawdzono 24.20.0) tylko do uruchamiania testów. Test UI korzysta z dodatkowego playwright-core i osobnego profilu przeglądarki. Domyślna przeglądarka testowa to Edge na Windowsie lub Chromium na Linuksie. Zmienna BROWSER_PATH pozwala wskazać inny plik wykonywalny Chromium.

```sh
node tests/check.mjs out/win-x64/Workshop.exe
npm install --no-save --no-package-lock --ignore-scripts playwright-core
node tests/ui.mjs out/win-x64/Workshop.exe
```

Na Linuksie zamień ścieżkę programu na out/linux-x64/Workshop i nadaj uprawnienie do wykonania. Aby sprawdzić liczby niezależnie, ustaw GameSim na ścieżkę do katalogu Sim wskazanego wyżej commitu gry, zbuduj pomocniczy projekt i przekaż plik odniesienia jako drugi argument.

```sh
dotnet build tests/reference/Reference.csproj -p:GameSim=/absolute/path/to/SpaceProgramManager/Sim
dotnet tests/reference/bin/Debug/net8.0/Reference.dll > reference.json
node tests/check.mjs out/linux-x64/Workshop reference.json
```

## Wyniki na Windows x64, kompilacja systemu 26300

- Finalny samodzielny Workshop.exe przeszedł test CLI. Dla 10 presetów, ziarna 42 i pełnego czasu próby porównano wszystkie pola EnginePerformance, wszystkie próbki, rodzaj i czas zdarzenia z osobno skompilowanym oryginałem Sim.Hardware. Po ujednoliceniu kultury liczbowej na InvariantCulture otrzymano identyczne dane w JSON. Tolerancja porównania na tej samej platformie wyniosła 0.
- A-4 Model 39 przy 0 km daje 255,271 kN i 67,373 s. Benchmark gry to 245 kN i 65 s, czyli odpowiednio około +4,2% i +3,7%. Tiny Tim daje 13,276 kN i 10,159 s. To stylizowany model bez dokładnego benchmarku historycznego. [Dane odniesienia](../Sim/Hardware/EngineBenchmarks.cs).
- Dla komory i wylotu test obejmuje limit ±1 mm, dokładny limit, 10 m, liczby niedodatnie, niespójną geometrię i ponowną poprawną próbę. Powtórzenie zapisanej serii po przeniesieniu do innego katalogu zwraca identyczne wyniki.
- Sprawdzono także cofanie rezerwacji, montaż 5 z 15 sztuk, zgodność Instant i Simulation, zwrot przy anulowaniu, brak częściowej produkcji, zmianę profilu, odrzucenie konfliktów, powtórny import, nowszy schemat oraz odzyskanie po uszkodzeniu pliku.
- Interfejs końcowej paczki przetestowano w Edge 159 w oddzielnej pracowni. Przebieg obejmował serię Eonward i LAB, zapis wersji, produkcję, montaż, profil, porównanie, zmianę architektury i krzywej, ponowne otwarcie oraz skalowanie. [Widok 1366 × 768](preview.png).

## Do sprawdzenia na Lubuntu

Zbudowano samodzielny ELF x86-64. Środowisko testowe Windows nie miało uruchomionego Linuksa ani WSL. Pozostaje sprawdzić start na laptopie, otwieranie domyślnej przeglądarki i odczyt tego samego katalogu po przeniesieniu Windows → Lubuntu → Windows. Przy porównaniu między systemami wymagaj zgodności kodów i zdarzeń, a dla liczb przyjmij tolerancję 1e-8 względną lub 1e-9 bezwzględną dla wartości bliskich zeru. Nie zamykać odbioru wieloplatformowego przed tą próbą.
