# W10: Zweryfikować eksport paczek Workshop i ich import w Eonward na rzeczywistych danych

Eksportuję projekt lub całą bibliotekę, znam listę zależności i mogę sprawdzić zgodność przed instalacją. Po imporcie w testowej kopii gry otrzymuję te same projekty, odblokowania i wyniki obliczeń w zadeklarowanym zakresie.

## Zależności

- **Do odbioru** [W4 (#5)](https://github.com/Xenotriver/EonwardWorkshop/issues/5), [W7 (#8)](https://github.com/Xenotriver/EonwardWorkshop/issues/8), [W8 (#9)](https://github.com/Xenotriver/EonwardWorkshop/issues/9), [W9 (#10)](https://github.com/Xenotriver/EonwardWorkshop/issues/10)
- **Dalsze prace** weryfikacja wydania z importerem gry.

Wymienione zależności dotyczą pełnego odbioru. Projekt kontraktu warto zacząć w W0, a próbę wymiany pojedynczego silnika przygotować już po W2. Termin integracji gry pozostaje niezależny od pracy offline.

## Zakres

- [ ] **W10.1 · Macierz obsługi** — Przypiąć wersje Workshop, schematu, Eonward i Sim. Dla silników, części, stopni, rakiet, ładunków, budynków, kompleksów, technologii, stacji, łazików, sieci i GSE zapisać mapowanie pól, jednostek, obsługiwane funkcje oraz brakujące mechanizmy po stronie gry. Ustalić status pełny, częściowy albo nieobsługiwany dla każdego rodzaju.

- [ ] **W10.2 · Kontrakt paczki** — Uzgodnić manifest z ID paczki, wersją, listą definicji, zależnościami i pochodzeniem. Wyodrębnić katalogi według rodzaju, m.in. `Engines/`, `Rockets/`, `Payloads/`, `Buildings/`. Zachować stabilne odwołania niezależnie od kolejności plików. Wyłączyć stan magazynu, prywatne ścieżki, zapisy kampanii i skrypty wykonawcze.

- [ ] **W10.3 · Eksporter Workshop** — Wspólny cel eksportu `eonward` w GUI i CLI. Sprawdzić zależności przechodnie, jednostki, zakresy, eksperymentalne wyniki i możliwości wersji docelowej. Pokazać listę dodawanych i konfliktowych obiektów przed zapisem. Nie pomijać nieobsługiwanych pól ani nie zastępować części katalogowymi odpowiednikami bez raportu.

- [ ] **W10.4 · Importer po stronie gry** — Zaplanować i powiązać oddzielną zmianę w `Xenotriver/SpaceProgramManager` dopiero na etapie wdrożenia W10. Wczytać pliki do izolowanego rejestru, zwalidować całość, a następnie udostępnić katalogom i edytorom. Zdefiniować zasady dla powtórnego importu, konfliktu z wbudowanym ID, braku zależności i niedostępnej rewizji. Odrzucić ścieżki wychodzące poza katalog paczki.

- [ ] **W10.5 · Próby etapowe** — Zacząć od pojedynczego silnika z W2, następnie przetestować satelitę i Saturna V z W3–W4 oraz warianty budynków i kompleks W5–W6. Dołączyć odblokowania W7, moduły i łaziki W8 oraz infrastrukturę W9. Na każdym etapie porównać raport Workshop z odczytem w grze na tych samych wejściach.

- [ ] **W10.6 · Powtarzalna weryfikacja** — Przechowywać małe paczki referencyjne poprawne i celowo błędne, opis tolerancji, raport zgodności i wyniki na Windowsie oraz Lubuntu. Ustalić, które dane wymagają migracji przy zmianie wersji. Przetestować usunięcie paczki w odizolowanym środowisku i przywrócenie poprzedniego zestawu.

- [ ] **W10.7 · Instrukcja dla użytkownika i automatyzacji** — Opisać wygenerowanie paczki ze skryptu, sprawdzenie bez zapisu, katalog docelowy, import, znalezienie obiektów w grze i bezpieczne wycofanie. Udokumentować minimalną wersję importera. Wskazać powiązany commit lub PR w grze i wyniki odbioru.

## Poza zakresem

Automatyczne publikowanie modów, sklep, migracja wszystkich dawnych zapisów kampanii i przepisywanie prywatnych danych użytkownika. Samo planowanie W10 nie obejmuje zmian w repozytorium gry.

## Kryteria ukończenia

- [ ] Zainstalować paczkę referencyjną na czystym profilu testowym Eonward. W grze odnaleźć silnik, ładunek, rakietę bez ładunku i kompleks. Sprawdzić odblokowania, rewizje, listę części, bilans i obsługę po ponownym uruchomieniu.

- [ ] Porównać wyniki obliczeń dla identycznych parametrów i wersji Sim. Każde odstępstwo poza zapisaną tolerancją blokuje oznaczenie danego rodzaju jako zgodnego.

- [ ] Powtórny import identycznej paczki nie tworzy duplikatów. Konflikt ID, brak stopnia, nowszy schemat, próba wyjścia poza katalog i nieobsługiwany eksperyment 10 m dają precyzyjne błędy bez częściowej rejestracji.

- [ ] Sprawdzić w obie strony przenoszenie paczek Windows ↔ Lubuntu, w tym polskie znaki i różnice w wielkości liter. Raport obejmuje każdą rodzinę W2–W9. Brak obsługi pozostaje otwartą pozycją integracji, nie zaliczonym testem.

- [ ] Uruchomić udokumentowaną ścieżkę CLI od pustej biblioteki do importu w grze. Wynik zawiera wersje, identyfikatory, raporty i odnośnik do sprawdzonego importera. Odbiór wymaga rzeczywistego odczytu przez grę.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W10-integracja.md)
