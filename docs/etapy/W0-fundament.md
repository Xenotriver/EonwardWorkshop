# W0: Uruchomić Workshop offline na Windowsie i Lubuntu ze wspólnym formatem projektów i CLI

Tworzę projekt na Windowsie, przenoszę katalog na laptopa i kontynuuję pracę na Lubuntu bez sieci. Skrypt potrafi otworzyć i sprawdzić te same dane bez uruchamiania okna.

## Zależności

- **Do odbioru** brak wcześniejszych etapów.
- **Dalsze prace** [W1 (#2)](https://github.com/Xenotriver/EonwardWorkshop/issues/2)

## Zakres

- [ ] **W0.1 · Wybór środowiska** — Sprawdzić mały prototyp Godot .NET z niezależnym rdzeniem C# na obu systemach. Zapisać wersje SDK, eksportera i systemów, architekturę CPU, renderer, sposób budowania paczek i ograniczenia laptopa. Potwierdzić wybór po próbie, w razie problemu porównać Avalonię na tym samym formularzu.

- [ ] **W0.2 · Wspólny rdzeń** — Rozdzielić edytory, CLI, odczyt plików i reguły domenowe. Rdzeń zwraca wynik z kodem, ścieżką pola, jednostką, poziomem problemu i sugerowaną korektą. Ustalić granicę adaptera do konkretnej wersji `Sim`. Pierwszy start działa bez kopii gry.

- [ ] **W0.3 · Przenośny projekt** — Zdefiniować katalog projektu, bibliotekę rewizji, scenariusze i eksporty. JSON UTF-8 z wersją schematu, trwałym ID, rodzajem obiektu, rewizją, źródłem i zależnościami przypiętymi do rewizji. Zapisać jednostki, względne ścieżki i zasady rozstrzygania kolizji nazw różniących się wielkością liter.

- [ ] **W0.4 · Odporność zapisu** — Rozdzielić szkic, wydaną rewizję i lokalne preferencje widoku. Dodać autozapis, odzyskanie ostatniej poprawnej kopii i zapis przez plik tymczasowy. Nie nadpisywać projektu z nowszym schematem. Wykryć konflikty importu przed zmianą biblioteki.

- [ ] **W0.5 · Permanentny dark mode** — Od pierwszej klatki stosować ciemne tło, jeden zestaw stylów dla okien aplikacji, wykresów, tooltipów, błędów i trybu PLAY. Bez jasnego wariantu i bez dziedziczenia jasnego motywu systemowego. Dodać skalowanie UI, nawigację klawiaturą i tekstowe oznaczenia stanu obok kolorów.

- [ ] **W0.6 · Interfejs dla skryptów** — Udostępnić operacje `init`, `list`, `validate`, `import`, `export` dla testowej definicji, pomoc, tryb sprawdzenia bez zapisu, wynik JSON na stdout i udokumentowane kody wyjścia. Operacje bez interakcji z GUI muszą kończyć się jednoznacznie także przy błędach.

- [ ] **W0.7 · Dystrybucja** — Przygotować dwa pakiety z jednej bazy kodu, w tym zasoby i fonty potrzebne offline. Opisać zależności systemowe oraz start po rozpakowaniu. Wersja aplikacji, formatu i modelu obliczeń mają być dostępne z GUI i CLI.

## Poza zakresem

Edytory domenowe, konto online, synchronizacja w chmurze i zapis w katalogu gry. Zgodność paczek z działającym Eonward weryfikuje W10.

## Kryteria ukończenia

- [ ] Na Windowsie utworzyć projekt `Próby 1946`, przenieść go do innej ścieżki na Lubuntu, zmienić nazwę obiektu i otworzyć z powrotem. ID, rewizje, liczby dziesiętne i polskie znaki pozostają zgodne.

- [ ] Uruchomić oba pakiety bez sieci i bez zainstalowanego edytora. Przy jasnym motywie systemowym sprawdzić start, dialog błędu i skalowanie na małym ekranie, roboczo 1366 × 768.

- [ ] Przerwać zapis w teście, odzyskać ostatnią poprawną wersję. Nowszy schemat, brak zależności i próba wyjścia poza katalog paczki nie zmieniają danych.

- [ ] Zaimportować testowy obiekt z CLI, otworzyć w GUI i wyeksportować. Po ponownym imporcie treść jest równoważna, a ten sam uszkodzony plik daje ten sam kod błędu w obu trybach.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W0-fundament.md)
