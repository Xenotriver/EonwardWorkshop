# Workshop z poziomu skryptów

Każde polecenie korzysta z tego samego rdzenia co GUI. Standardowe wyjście zawiera JSON, poza `serve` i `help`. Kody wyjścia to 0 dla powodzenia, 2 dla błędnych danych lub poleceń, 3 dla błędu pliku. Błąd obsługi ma pola `code`, `field`, `message`. Dla niepoprawnego szkicu `validate` zwraca raport z `valid: false` i kod 2. `evaluate` oraz `sweep` zachowują diagnostykę nieudanych punktów w treści wyniku.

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
