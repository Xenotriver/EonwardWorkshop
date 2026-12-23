# Workshop z poziomu skryptów

Każde polecenie korzysta z tego samego rdzenia co GUI. Standardowe wyjście zawiera JSON, poza `serve` i `help`. Kody wyjścia to 0 dla powodzenia, 2 dla błędnych danych lub poleceń, 3 dla błędu pliku. Błąd obsługi ma pola `code`, `field`, `message`. Dla niepoprawnego szkicu `validate` zwraca raport z `valid: false` i kod 2. `evaluate` oraz `sweep` zachowują diagnostykę nieudanych punktów w treści wyniku.

## Gotowy Saturn V i własny satelita

W folderze wydania na Windowsie wywołaj `.\saturn.ps1 -Workspace '.\Lot 01'` w PowerShell. Na Lubuntu użyj `chmod +x Workshop` i `sh saturn.sh './Lot 01'`. Oba przykłady wczytują `saturn.json` obok skryptu, inicjują katalog, jeżeli jest pusty, i wypisują JSON z identyfikatorami, liczbą nowych definicji oraz raportami obu modeli. Skrypty są opcjonalne. Workshop ma też wbudowaną kopię danych AS-506.

Poniższy przykład w PowerShell 7 zaczyna od nowego katalogu i korzysta wyłącznie z CLI. Wskaż nazwę nieistniejącego katalogu i pliku wyjściowego.

```powershell
$w = './Workshop.exe'
$env:WORKSHOP_HOME = Join-Path $PWD 'Misja AS-506'
& $w init --name 'Saturn V'
$saturn = & $w saturn | ConvertFrom-Json
$saturn.report.w2, $saturn.report.w25 | Format-Table twr, deltaV, startKg, burnS
$cargo = (& $w generate --seed 42 | ConvertFrom-Json).design
$cargo.extra = 'tv'
$args1 = @{payload=$cargo} | ConvertTo-Json -Depth 30 -Compress
$candidate = & $w generate --json $args1 | ConvertFrom-Json
$args2 = @{payload=$candidate.design} | ConvertTo-Json -Depth 30 -Compress
$saved = & $w save-build --json $args2 | ConvertFrom-Json
$vehicle = $saturn.item.rocket
$vehicle.payloadKey = $saved.key
$vehicle.name = 'AS-506 z satelitą'
$args3 = @{rocket=$vehicle} | ConvertTo-Json -Depth 30 -Compress
$linked = & $w save-build --json $args3 | ConvertFrom-Json
& $w rocket --id $linked.key
& $w pack --id $linked.key --out rakieta.json
& $w quote --id $saturn.item.key --units 3 --source stock
& $w produce --id $saturn.item.key --units 3 --mode Creative --source build --transaction lot-01
& $w serve
```

- `saturn` lub `saturn --file saturn.json` dodaje dwie rewizje silników oraz AS-506 w układzie 5/5/1. Użyj `--dry-run` do sprawdzenia. Identyczne definicje zachowują klucze, a konflikt ID zatrzymuje cały import. Do edycji istniejącego Saturna używaj `save-build`.
- `payload` ocenia projekt, `generate` dobiera części. Oba przyjmują `payload` albo `--id` rewizji, opcjonalny `profile` oraz w generatorze `limit` (domyślnie 1000). Przy definicji z pliku ziarno podaje się w `payload.seed`. `payload.locks` to nazwy gniazd, np. `["radio"]`. Katalog udostępnia `functions`, `slots`, `modules`. `main="simple"` oznacza ładunek testowy. Sprzeczne założenia zwracają NO_SOLUTION, a wyczerpanie limitu SEARCH_LIMIT.
- `rocket` przyjmuje `rocket` lub `--id` oraz opcjonalne `options` dla W2.5. Zwraca oba bilanse, diagnostykę geometryczną, listę wymaganych części i `orbitStatus`. `capacityKg` równe null oznacza, że nawet pusty pojazd nie spełnia budżetu. Gdy nie da się ocenić całego modelu, null pojawia się przy `w2` lub `w25`. Sprawdź też `valid` i `budgetOk`.
- `save-build` przyjmuje dokładnie jedno z pól `payload` i `rocket`, a `list.builds` zawiera zapisane rewizje. `pack --id ID --out plik.json` zapisuje definicje z zależnościami, `unpack --file plik.json` odtwarza je w zainicjowanym katalogu. Eksport pojedynczych silników nadal obsługują `export` i `import`.
- `quote` i `produce` akceptują klucze wszystkich kategorii. Dla rakiety `--source stock` wymaga gotowych części, `fill` używa stanu i wytwarza braki (domyślne), `build` wytwarza całość od zera. `bill` zawiera zapotrzebowanie, stan, pobranie i liczbę sztuk do wyprodukowania. W trybie Simulation składniki są zajęte od przyjęcia zamówienia. `cancel` oddaje przypisane egzemplarze oraz koszt.

## Powtarzalny przykład w PowerShell 7

Uruchom w katalogu paczki. Wybierz nową ścieżkę, aby zachować bieżącą pracownię.

```powershell
$w = "./Workshop.exe"  # na Lubuntu użyj ./Workshop
$env:WORKSHOP_HOME = Join-Path $PWD 'Sesja testowa'
& $w init --name "Próby 1946"
$spec = (& $w list | ConvertFrom-Json).draft
$spec.name = 'A-4 · wariant'
$spec.year = 1946
$spec.lab = $true
$data = @{spec=$spec} | ConvertTo-Json -Depth 20 -Compress
$rev = & $w release --json $data | ConvertFrom-Json
& $w export --id $rev.key --out silnik.json
& $w quote --id $rev.key --units 15
$lot = & $w produce --id $rev.key --mode Instant --units 15 --transaction partia-1 | ConvertFrom-Json
& $w reserve --id $lot.id --units 5
& $w mount --id $lot.id --units 5
$series = & $w sweep --json '{"sweep":{"field":"exitDiameterMm","values":[740,2999,3000,3001,5000,10000]}}' | ConvertFrom-Json
$series.result | Format-Table value,game,applied,thrustKn,status
& $w replay --id $series.id --out wyniki.json
& $w serve
```

Na Linuksie bez PowerShell można użyć dowolnej powłoki i pliku żądania.

```bash
export WORKSHOP_HOME="$HOME/Próby 1946"
./Workshop init --name "Próby 1946"
./Workshop sweep --json '{"sweep":{"field":"chamberDiameterMm","values":[940,1199,1200,1201,10000]}}'
./Workshop serve
```

## Porównanie W2 z W2.5

W otwartej lub zainicjowanej pracowni użyj `physics` do podglądu szkicu, `compare` do zapisu nowej próby A/B oraz `replay --id` do ponownego przeliczenia wybranej próby. Przykład w PowerShell 7 korzysta z osobnego przykładu w katalogu i pozostawia bieżący szkic bez zmian.

```powershell
$w = "./Workshop.exe"
$example = (& $w catalog | ConvertFrom-Json).physicsExample
$request = @{spec=$example; options=@{material='standard'; cooling='jacket'; priorStarts=0; supply=100}}
$json = $request | ConvertTo-Json -Depth 24 -Compress
$ab = & $w physics --json $json | ConvertFrom-Json
$ab.points[0].w2, $ab.points[0].w25 | Format-Table thrustKn, massKg, lStarM, reliability, outcome, eventTimeS
$request.sweep = @{field='injectorPressureDropBar'; values=@(3.7,3.8,3.81,3.82,3.9,4)}
$json = $request | ConvertTo-Json -Depth 24 -Compress
$trial = & $w compare --json $json | ConvertFrom-Json
& $w replay --id $trial.id --out porownanie.json
```

- `physics --id ID` i `compare --id ID` biorą dane z wcześniejszej próby W2 lub A/B. Zastępują przekazany `spec` i wczytują jej serię oraz opcje, jeśli nie podasz nowych. Do zmiany ziarna lub czasu przekaż zmodyfikowany `spec` bez `--id`. `replay` zachowuje wersję i opcje zapisanej próby.
- `options` zawiera `material` (standard, light, reinforced), `cooling` (jacket, passive, enhanced), `priorStarts` (0–1000) oraz `supply` (10–300 punktów, ignorowane przy paliwie stałym). Domyślne wartości są w `catalog.physicsOptions`.
- Wynik `physics` i pole `result` z `compare` zawierają wersje `baseline`, `candidate` oraz tablicę `points`. Dla pojedynczej próby `input` opisuje wejścia, a `w2` i `w25` zawierają m.in. próbki przebiegu. W serii `value`, `game` i `applied` pokazują kolejno żądaną, znormalizowaną i używaną wartość. Dla oszczędności miejsca w serii zapisują się podsumowania i diagnostyka. `invalid` i `null` oznaczają brak wyniku.
- Wyniki A/B używają kN dla `thrustKn`, N dla `samples[].thrustN`, kN·s dla `observedImpulseKnS`, kg/s dla `flow` oraz ułamka od 0 do 1 dla `reliability`. Do powtarzalnej próby zachowaj pełny zapis JSON wraz z `spec`, `sweep` i `result.options`.

## Format poleceń

- `--workspace DIR` ma pierwszeństwo przed zmienną `WORKSHOP_HOME`. Wartość domyślna to Workspace obok programu. Wybierz katalog przeznaczony wyłącznie na dane. `init` odmawia nadpisania istniejącego projektu. `serve --no-open` uruchamia serwer bez przeglądarki do testów i wymaga ręcznego zamknięcia.
- `version` i `catalog` działają bez projektu. `catalog.presets` zawiera gotowe obiekty projektu. Przy tworzeniu niezależnej rodziny nadaj nowe ID w formacie GUID bez myślników. `list` zwraca cały projekt. W polu `draft` jest aktywny szkic. `rename --name` zmienia nazwę pracowni. `restore` przywraca poprzedni zapis.
- `--json` lub `--file` przyjmują żądanie z [Request](../Core/Project.cs). Pole `spec` to cała definicja silnika z [Blueprint](../Core/Bench.cs). Nazwy pól są zapisane w camelCase. Jednostki wejść silnika zawierają się w nazwach, np. `exitDiameterMm`, `chamberPressureBar`, `testAltitudeKm`. Ziarno próby to `spec.seed`, ziarno jakości partii to `--seed`. Pole `spec.duration` w sekundach ogranicza obserwację próby. Przebieg nominalny opisuje pełny czas pracy.
- `draft` zapisuje szkic, `release` wydaje nową rewizję. `import --file silnik.json` sprawdza paczkę typu engine, a `--dry-run` pomija zapis. Identyczny import nie powiela obiektów. Użyj `--out` dla nowego pliku wyjściowego. Polecenia z efektami mogą wykonać się przed błędem zapisu pliku wyjściowego, więc operacjom produkcji nadaj niepowtarzalny klucz `--transaction`.
- `profile --json '{"profile":{"id":"","name":"Próba","year":1957,"tech":["pump","solid"]}}'` zapisuje wariant. `switch --id early` przywraca profil 1946. `late` pozwala na pełny dostęp. Własne identyfikatory są w `list.profiles`. Rok i lista technologii są niezależne.
- `evaluate` oblicza podgląd. `test` zapisuje pojedynczą próbę. `sweep` przyjmuje do 500 wartości i zachowuje ich kolejność. `trial --id` pobiera zapisaną próbę, a `replay --id` ponownie oblicza wynik z wejść tej samej wersji modelu. Pełny JSON próby można przenieść razem z projektem. Przycisk importu w bibliotece przyjmuje wyłącznie paczki definicji silników.
- `quote` i `produce` wymagają klucza rewizji. Tryby to Creative, Instant i Simulation. W JSON można wskazać `factory` A lub B i `grade` standard lub premium. `balance` ustawia zasoby scenariusza przez pola `credits` i `metal`. `advance --hours 24` przesuwa zegar. Polecenia `reserve`, `return`, `mount`, `unmount` wymagają identyfikatora partii i liczby sztuk. `cancel --id` anuluje oczekującą partię.
- Projekty mają lokalną blokadę zapisu i licznik `version`. Wysyłając go w żądaniu, można zapobiec nadpisaniu późniejszej zmiany. Po zapisie z CLI odśwież otwartą kartę Workshop przed dalszymi zmianami.

## Budynki i kolonia · 0.6.0

Przykład dla Bash z nowym katalogiem i plikiem [colony.json](../examples/colony.json). W wydaniu przenośnym plik jest też obok programu.

```sh
export WORKSHOP_HOME="$PWD/Próba tlenowa"
./Workshop init
./Workshop building --id lab
./Workshop colony --file examples/colony.json
./Workshop save-complex --name "Zakład A" --file examples/colony.json
```

Użyj zwróconego pola `key` jako wartości `--id` w poleceniach `complex` i `settlement-pack`. Wskaż nową ścieżkę przez `--out zaklad.json`. Na drugiej maszynie wykonaj `settlement-unpack --file zaklad.json --dry-run`, po czym powtórz bez flagi próbnej. Projekt docelowy musi istnieć. Operacje zapisu podlegają kontroli wersji i transakcji.

| Polecenie | Wejście JSON lub opcja | Wynik |
| --- | --- | --- |
| `catalog` | — | `settlement.samples` zawiera obiekty z polami `key` i `variant`. Środowiska są w `settlement.worlds`. |
| `building`, `save-building` | `{"variant": …}` lub `--id lab`, `solar`, `plant`, `tank` albo klucz rewizji | Obliczenie albo zapis nowej rewizji. Aby zmienić środowisko, zastąp pole `variant.environment`. |
| `building-compare` | `{"variant": …, "other": …}` | Dwa pełne wyniki i różnice `other − variant` w kredytach i kW. |
| `colony` | `{"hex": …}` | Bilans bieżącej godziny. Następny stan jest w `next`. |
| `colony` | `{"hex": …, "operation":{"op":"build","item":{"id":"a","site":"solar","at":{"x":2,"y":1}}}}` | Nowy `hex` i `balance` do zatwierdzenia w skrypcie. Inne operacje to `upgrade`, `remove`, `set` na wskazanej instalacji i `place` z `complexKey` na pustym heksie. |
| `save-scenario` | `{"scenario": …}` z listy `list.scenarios`, z nowym ID GUID bez myślników | Zapis stanu początkowego, bieżącego i pomiarów. |
| `save-complex`, `complex` | `{"hex": …}` i `--name` dla zapisu, `--id` dla odczytu | Definicja z przypiętymi rewizjami albo obliczenie nominalne. |
| `settlement-pack`, `settlement-unpack` | Klucz budynku lub kompleksu dla eksportu, pełna paczka dla importu | Wersjonowana paczka Workshop albo klucz korzenia po imporcie. |

[Reguły modelu i próby](kolonia.md) opisują jednostki, priorytety i ograniczenia.

## Drzewo technologii · 0.7.0

Uruchom w katalogu wydania. Użyj nowego katalogu roboczego i wolnej nazwy eksportu.

```sh
export WORKSHOP_HOME="$PWD/Badania"
./Workshop init
./Workshop tech-import --file examples/research.json --dry-run
./Workshop tech-import --file examples/research.json
./Workshop tech-validate
./Workshop tech-explain --id D --study 0
./Workshop tech-explain --id D --study 1
./Workshop tech-profile --study 1 --name "Test 1969"
./Workshop tech-export --out graf.json
```

- `tech-validate` zwraca jednocześnie oba wyniki w `studies`, diagnostykę w `notes` i pole `valid`. Kod wyjścia 2 z raportem na stdout oznacza niepoprawny graf. Uszkodzony JSON zwraca błąd na stderr.
- `tech-explain` przyjmuje ID badania i numer scenariusza 0 lub 1. `routes` zawiera alternatywy z warunkami, `conditions` pozostałe wymagania, a `projects` powiązane projekty. `ready` oznacza spełnione wymagania, `canStart` dopuszcza tylko badania jeszcze nieukończone. Ręczne odstępstwo ma `override=true`.
- Domyślnie polecenia korzystają z `list.researchDraft`. Można też podać plik żądania z polem `graph`, np. wynik `catalog.research.example` opakowany w `{"graph": …}`. `tech-save` zapisuje taki szkic także przy błędach logicznych. `tech-profile` zapisuje poprawny graf, dodaje profil i aktywuje go w szkicu silnika.
- `tech-export` i `tech-import` wymieniają pełne paczki z polami `kind`, `schema`, `model` i `graph`. Import zastępuje szkic grafu w projekcie. Zależne własne budynki trzeba wcześniej zaimportować przez `settlement-unpack`. [Przykład](../examples/research.json) korzysta wyłącznie z wbudowanych wzorców.
