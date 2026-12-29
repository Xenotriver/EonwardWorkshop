# Workshop · weryfikacja

[W7 · edytor badań, przypadki referencyjne i testy wydania 0.7.0](technologie.md)

[W5 i W6 · wyniki, ograniczenia i procedura PLAY dla wersji 0.6.0](kolonia.md). Wcześniejsze wyniki Windows dotyczą wersji do 0.4.0.

## Architektura i decyzje

Aplikacja .NET 8 udostępnia lokalny interfejs HTML/CSS/JS przez Kestrel na losowym porcie adresu 127.0.0.1. Rysunki i wykresy są generowane w SVG. Wszystkie zasoby UI są osadzone w programie. Obsługa żądań w [Program.cs](../Program.cs) i CLI używają tych samych typów z [Core](../Core). Stan projektu znajduje się w wybranym katalogu. Zmiany używają blokady, kontroli wersji, pliku tymczasowego i wymiany z kopią poprzedniej wersji.

W0 zakładał próbę Godota. W środowisku roboczym brakowało Godota i SDK, a potrzebna była dostępna od razu paczka offline na dwa systemy. Wybrano lokalne UI w domyślnej przeglądarce i dołączony runtime .NET. Nie przeprowadzono porównania Godota z Avalonią. Ta wersja pozwala sprawdzić zachowanie i ergonomię menu. Przeniesienie kontrolek do gry będzie wymagało osobnej pracy.

## Pochodzenie modelu

Z [Xenotriver/SpaceProgramManager w rewizji 04740505](https://github.com/Xenotriver/SpaceProgramManager/tree/04740505667893b1e7fb7e515b658d12b24b6974/Sim) pochodzi katalog Hardware bez VerticalFlight oraz Time/DeterministicRandom.cs. Kod źródłowy gry pozostaje bez zmian. Lokalna kopia zawiera następujące zmiany.

- EngineDesign i DesignLimits obsługują do 64 wylotów na zespół. Opcjonalne pierścienie silników są zapisane od zewnątrz. EngineEvaluator sumuje przepływ, ciąg, masę, zapas paliwa, koszt i impuls niezależnych jednostek. Model W2.5 oblicza budżet zasilania dla jednego silnika i sumuje ryzyko w zespole. Próba uwzględnia pierwsze zdarzenie.
- EngineEvaluator wydziela ścieżkę EvaluatePrepared, aby w LAB dopuścić jawnie wybrane średnice powyżej granicy normalizacji. Zwykła ścieżka nadal normalizuje projekt.
- EngineTestRun wydziela RunPrepared i SampleAt. Dzięki temu obserwację można uciąć w wybranym czasie, a wynik spoza zakresu gry przechodzi ten sam mechanizm losowania zdarzeń.
- EngineDesign i NozzleMath obsługują opcjonalną krzywiznę dyszy dzwonowej z [edytora 3D](studio.md). Domyślna krzywizna 58% zachowuje wykładnik 1,75 z Sim, a pole `bellCurve` jest pomijane w JSON. Przy innej wartości wykładnik w konturze i siatce dyszy dzwonowej wynosi `1 + 0.75 × bellCurve / 0.58`. Kontur wpływa na sprawność rozbieżności strugi w symulacji gry.

Wejścia trafiają do EngineDesign. Wartości przed normalizacją, po normalizacji i zastosowane należą do osobnych pól raportu. Wymiary są w mm, ciśnienia w barach, wysokość w km, masy w kg, czas w s, ciąg w N (wyświetlany w kN). Przypadki bez wyniku dostają diagnostykę. Granicę Sim można przekroczyć w LAB dla komory ciekłej powyżej 1200 mm i wylotu powyżej 3000 mm. Limit Workshop to 20 000 mm. Przy wartości współczynnika ciągu 0,05 i nominalnej krzywej silnika ciekłego aplikacja pokazuje MODEL_FLOOR. W2 nie rozszerza kalibracji modelu.

## W2.5 · założenia i ograniczenia

Fizyka A/B pozostawia `Bench.Evaluate` jako punkt odniesienia W2. Identyczny projekt, profil, przebieg nominalny Sim, wysokość, zakres i ziarno trafiają do obu wariantów. Wynik W2.5 ma własny identyfikator `Workshop/W2.5.1+` z wersją Sim. Rozszerzenie wymaga poprawnego punktu W2. Jeśli odpada tylko geometria W2.5, wynik W2 nadal jest dostępny. Wspólny zakres Eonward lub LAB jest niezależny od modelu.

- [Geometria i masa](../Core/Physics.cs). Dla silnika ciekłego objętość jednej komory obejmuje cylinder i ścięty stożek o długości 0,43 razy różnica średnic komory i gardzieli. Współczynnik pochodzi ze schematu Workshop. Przy zadanym L* solver odejmuje objętość części zbieżnej i zgłasza `LSTAR_UNREACHABLE`, gdy zabraknie miejsca na cylinder. Płaszcz ma masę wyprowadzoną z pola powierzchni, grubości i gęstości. Masa dyszy jest przybliżona stożkiem, a rysunek wykorzystuje kontur Sim. Wspólne zasilanie jest liczone raz dla całego przepływu.
- [Obciążenia i awarie](../Core/FailureModel.cs). Proporcje komory, wtrysk i budżet zasilania wpływają na nominalne osiągi. Materiał, chłodzenie i wcześniejsze uruchomienia zmieniają wybrane składniki masy, strat i ryzyka. Budżet wyrażono w punktach gry. Domyślne 100 pkt może ograniczać duże presety. Dla RD-107 przy ustawieniach testowych otrzymano 919,66 kN w W2 i 569,11 kN w W2.5. Przed przyjęciem parametrów do gry trzeba ocenić balans. Silnik stałopaliwowy zachowuje spalanie ziarna z W2 i pomija pompę, wtrysk oraz wskaźniki komory ciekłej.
- Dla części nominalnego cyklu `x` skumulowane ryzyko ma postać `H(x) = A·x + B·x²`. Zużycie i ciepło wchodzą do B. Prawdopodobieństwo pełnej pracy bez zdarzenia to `exp(−H(1))`. W2.5 losuje pierwsze zdarzenie, jego przyczynę, zasięg i nasilenie. Awarie lokalne obejmują jedną komorę, wspólne mogą zatrzymać cały zespół. Utrata ciągu narasta w czasie. Obserwacja krótsza od cyklu ucina próbki bez ponownego losowania.
- Impuls w obserwacji jest całką trapezową z próbek. W2 przyjmuje pierwszą próbkę także w chwili zero. Czasy nominalne nie uwzględniają wydłużenia pracy pozostałych komór po odcięciu jednej z nich. Brakuje modelu kolejnych awarii, redystrybucji paliwa i asymetrii ciągu.
- W2.5 jest eksperymentem dla gry. Współczynniki mieszania, oscylacji, nagrzewania, zużycia i ryzyka są heurystyczne. Model nie rozwiązuje termochemii, przepływu przestrzennego, akustyki, naprężeń ani bilansu cieplnego układu chłodzenia. Wyniki nie potwierdzają wykonalności ani bezpieczeństwa rzeczywistej konstrukcji.

## W3 · bilans ładunku

[Generator](../Core/Payloads.cs) dobiera po jednej części z ośmiu gniazd. Funkcje zwiększają wymagania wobec aparatury i anteny. Jedna platforma, akumulator i pozostałe moduły obsługują obie funkcje. Warianty danego gniazda badane są według masy, a remisy rozstrzyga SplitMix64 z ziarnem projektu. Wyszukiwanie sprawdza gniazda w stałej kolejności i wycofuje niespełnione warianty. Nieudana próba nie zapisuje zmian.

Moduły są układane wzdłuż wspólnej osi. Obrys transportowy używa największej średnicy z luzem 4 cm i sumy wysokości powiększonej o 2 cm na warstwę. Po rozłożeniu dochodzi rozpiętość paneli. Budżet uwzględnia moc szczytową, wybraną rezerwę, umowną degradację paneli i okres pracy w cieniu. Katalog, wymiary, masa, wymagania technologiczne i charakterystyki energetyczne służą eksperymentom w grze.

## W4 · Saturn V i porównanie W2 z W2.5

[Konfiguracja AS-506](../examples/saturn.json) nawiązuje do startu Apollo 11. Kolejność stopni i rodzaje napędu pochodzą z [NASA, Stages to Saturn, rozdział 1](https://www.nasa.gov/wp-content/uploads/static/history/SP-4206/ch1.htm). Nominalne wymiary, przybliżone masy materiałów pędnych, masę jednostki instrumentów i odniesienia ciągu przyjęto z [NASA, Apollo 11 Press Kit, s. 113 pliku PDF](https://science.nasa.gov/wp-content/uploads/2023/09/Apollo_11.pdf#page=113). Przeliczenia używają 0,45359237 kg na funt i 0,3048 m na stopę. Zestaw zawiera 5 × F-1, 5 × J-2, 1 × J-2 i IU, z wolnym mocowaniem.

Geometria silników, współczynniki, zapas 1%, limity czasu, masy konstrukcji po wydzieleniu silników i łączników oraz wyposażenie mocowania są przybliżeniami Workshop. Jeden F-1 liczy się w magazynie jako jeden silnik. W zakresie geometrii W2 zastępuje go model z dwiema komorami. Dla J-2 lokalny katalog Workshop rozszerzono o syntetyczną parę LOX/LH₂. Nie zmieniono kodu gry. Domyślne 300 pkt zasilania w tym przykładzie dotyczy W2.5. Podane wyniki różnią się od osiągów historycznego pojazdu.

[Bilans rakiety](../Core/Launch.cs) używa tych samych rewizji, warunków, wysokości i masy użytkowej po obu stronach. W każdym stopniu bierze nominalny punkt pracy silnika i sumuje przepływ, ciąg oraz masę zespołu. Zbiornik i limit czasu określają dostępny czas pracy. Rezerwa pozostaje w odrzucanym stopniu. Masa przenoszona uwzględnia górne stopnie przed ich zapłonem. Masa adaptera, IU i osłony pozostaje do końca. Model ziarna stałego używa danych silnika. Dla jawnych układów test dopasowania klastra używa średnicy okręgu obejmującego pierścienie. W trybie automatycznym pozostaje przybliżenie z pola przekroju. To schemat na podstawie nominalnych średnic, bez kontroli kolizji osprzętu siatki 3D.

TWR przyjmuje g = 9,80665 m/s². Idealne Δv to suma po stopniach z iloczynu efektywnej prędkości wylotowej i logarytmu stosunku mas przy zapłonie i odcięciu. Granicę masy ładunku wyznacza bisekcja z tolerancją 0,01 kg przy wymaganym Δv i minimalnym TWR pierwszego stopnia. Sprawdzenie średnicy, wysokości i mocowania pozostaje oddzielne. Model pomija tor lotu, opór atmosferyczny, straty grawitacyjne, przerwy w pracy i ponowny zapłon S-IVB. Status orbity to zawsze `NOT_SIMULATED`.

Wykres nominalny używa stałego przepływu i ciągu dla każdego stopnia. Szansa pracy bez zdarzenia jest poglądowym iloczynem niezależnych pełnych prób silników w ich profilach testowych. Nie prognozuje niezawodności misji. Zdarzenia z hamowni nie zmieniają nominalnego toru na wykresie Δv.

## Budowanie

W katalogu repozytorium z SDK .NET 8 (sprawdzono 8.0.428) wykonaj poniższe polecenia. Pierwsze przywrócenie pakietów wymaga dostępu do NuGet.

```sh
dotnet restore
dotnet publish -c Release -r win-x64 --self-contained true --no-restore -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=None -o out/win-x64
dotnet publish -c Release -r linux-x64 --self-contained true --no-restore -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:DebugType=None -o out/linux-x64
```

Skopiuj Workshop.exe i Workshop do jednego katalogu z prawem zapisu, obok [instrukcji](start.md), [opisu CLI](cli.md) i pięciu plików z [examples](../examples). Dane użytkownika nie wchodzą do dystrybucji.

## Próby automatyczne

Wymagany jest Node.js (sprawdzono 24.20.0) tylko do uruchamiania testów. Test UI korzysta z dodatkowego playwright-core i osobnego profilu przeglądarki. Domyślna przeglądarka testowa to Edge na Windowsie lub Chromium na Linuksie. Zmienna BROWSER_PATH pozwala wskazać inny plik wykonywalny Chromium.

```sh
node tests/check.mjs out/win-x64/Workshop.exe
node tests/colony.mjs out/win-x64/Workshop.exe
node tests/research.mjs out/win-x64/Workshop.exe
node tests/physics.mjs out/win-x64/Workshop.exe
node tests/assembly.mjs out/win-x64/Workshop.exe
npm install --no-save --no-package-lock --ignore-scripts playwright-core
node tests/ui.mjs out/win-x64/Workshop.exe
node tests/colony-ui.mjs out/win-x64/Workshop.exe
node tests/research-ui.mjs out/win-x64/Workshop.exe
node tests/assembly-ui.mjs out/win-x64/Workshop.exe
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

## Wyniki A/B na Windows x64

Wybierz [przykład czterech komór](physics.png), ziarno 42, pełny cykl, materiał standardowy, płaszcz chłodzący, 0 startów i 100 pkt zasilania. Dane przykładu są w `catalog.physicsExample`.

| Wielkość | W2 | W2.5 |
| --- | ---: | ---: |
| L* jednej komory | 1,918 m | 3,732 m |
| Masa sucha | 383,27 kg | 773,76 kg |
| Ciąg nominalny | 504,14 kN | 453,17 kN |
| Impuls właściwy | 249,48 s | 206,98 s |
| Czas nominalny | 43,68 s | 40,31 s |
| Szansa pełnej pracy bez zdarzenia | 79,00% | 42,04% |
| Zdarzenie | Anomalia w 31,66 s | Początek utraty komory 4 w 8,63 s |
| Impuls w obserwacji | 21 089,87 kN·s | 14 654,50 kN·s |

- [Seria wtrysku](injection.png) od 3,8 do 3,9 bar podnosi szansę pełnej pracy o 14 pp w W2 i ok. 0,39 pp w W2.5. Zmiana cylindra z 763 × 114 na 381,5 × 456 mm zachowuje objętość cylindra i L* w W2. W2.5 rozróżnia ich proporcje.
- Testy objęły 10 presetów W2 z oddzielną referencją Sim, oba modele w CLI i przez HTTP, zmianę chłodzenia, materiału, zużycia i zasilania, lokalną utratę komory oraz wspólne wyłączenie. Na kopii pracowni z 0.2.0 odtworzono 15 istniejących prób i sprawdzono, że dopisanie A/B zachowuje wszystkie stare wyniki.
- W Edge sprawdzono przejście z Hamowni, przykład, wykresy, błędne punkty, pobieranie CSV i JSON, zapis i ponowne otwarcie eksperymentu oraz podstawową ścieżkę projektowania i produkcji W2.

## Odbiór W3 i W4 na Windows x64

- [Ładunek](payload.png) dla łączności z telewizją przy ziarnie 42 i profilu 1969 ma 113 kg, średnicę 0,90 m i 4,12 m po rozłożeniu. Przeszły testy blokady anteny, błędnych założeń, ograniczenia liczby prób, edycji po imporcie i produkcji dwóch sztuk.
- [Saturn V bez ładunku](saturn.png) w W2 / W2.5 uzyskał masę startową 2848,61 / 2851,95 t, TWR 1,30 / 1,28, idealne Δv 17 717 / 17 297 m/s oraz łączny czas pracy 932,39 / 917,40 s. [Wykres i bilans wybranego stopnia](budget.png). Zmiana założeń W2.5 pozostawiła W2 bez zmian.
- Przetestowano zbyt szeroki i zbyt ciężki ładunek, niezgodne paliwo, złącze, separację, limit czasu, pojedynczy brak wyniku oraz podwojenie liczby silników. Odmowa przy 17 z 18 potrzebnych J-2 pozostawiła cały zapis bez zmian. Po uzupełnieniu 15 F-1 i 18 J-2 powstały trzy rakiety. Sprawdzono anulowanie kolejki i rozliczenie braków.
- Test Edge w osobnym profilu objął przypięcie ładunku, kopiowanie stopni, eksport, produkcję, magazyn i ponowne otwarcie programu. Skrypt PowerShell dwukrotnie załadował te same dane bez duplikatów. Paczka przeniesiona do pustego katalogu Windows odtworzyła identyczny raport z CLI i zachowała pusty magazyn.
- Na kopii projektu formatu 1 sprawdzono odtworzenie 27 wcześniejszych prób, zapis formatu 2 i zachowanie wszystkich wcześniejszych danych przy dodawaniu AS-506.

## Do sprawdzenia na Lubuntu

Zbudowano samodzielny ELF x86-64. Środowisko testowe Windows nie miało uruchomionego Linuksa ani WSL. Pozostaje sprawdzić start na laptopie, otwieranie domyślnej przeglądarki i odczyt tego samego katalogu po przeniesieniu Windows → Lubuntu → Windows. Przy porównaniu między systemami wymagaj zgodności kodów i zdarzeń, a dla liczb przyjmij tolerancję 1e-8 względną lub 1e-9 bezwzględną dla wartości bliskich zeru. Nie zamykać odbioru wieloplatformowego przed tą próbą.
