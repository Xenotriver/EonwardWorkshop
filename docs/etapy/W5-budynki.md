# W5: Edytować obrys, funkcje i warianty budynków zależne od ciała, biomu i ulepszeń

Rysuję obrys budynku, ustalam jego funkcje i wybieram ciało niebieskie. Widzę, jak zmieniają się fundament, ochrona, podtrzymywanie życia, redundancja i koszt. Zapisuję wariant, który mogę postawić w W6.

## Zależności

- **Do odbioru** [W1 (#2)](https://github.com/Xenotriver/EonwardWorkshop/issues/2)
- **Dalsze prace** [W6 (#7)](https://github.com/Xenotriver/EonwardWorkshop/issues/7), [W8 (#9)](https://github.com/Xenotriver/EonwardWorkshop/issues/9)

## Zakres

- [ ] **W5.1 · Obrys i przyłącza** — Edytować maskę zajętych pól na lokalnej siatce, punkt odniesienia, dozwolone obroty, wejścia, porty, strefy obsługi i wykluczenia. Zapisać jednostkę skali i reguły kolizji. Dodać podgląd po obrocie i walidację położenia portów.

- [ ] **W5.2 · Funkcje budynku** — Zdefiniować koszty, czas budowy, materiały, obsadę, energię, miejsca załogi, pojemności, receptury, produkty uboczne i dozwolone tryby pracy. Oddzielić zapas od przepływu na jednostkę czasu i zapotrzebowanie budowy od eksploatacji.

- [ ] **W5.3 · Profile środowiska** — Przygotować edytowalne przykłady Ziemi, Księżyca i Marsa. Powiązać biom, teren, atmosferę i zagrożenia z fundamentami, izolacją, osłonami, hermetyzacją, podtrzymywaniem życia i wymaganym poziomem redundancji. Wskazać regułę odpowiedzialną za każdy dodatek.

- [ ] **W5.4 · Warianty** — Złożyć bazową rewizję z pakietem środowiskowym, biomem, poziomem ulepszenia i ręcznymi zmianami. Pokazać wartości odziedziczone, nadpisane i konflikty. Pozwolić wybrać alternatywny model wizualny i obrys. Aktualizacja bazy wymaga porównania przed zmianą istniejącego wariantu.

- [ ] **W5.5 · Zachowanie przy awarii** — Dla brakującego zasobu, uszkodzenia lub braku załogi określić redukcję wydajności, rezerwę i zatrzymanie. Oddzielić zakaz postawienia od braku warunków do pracy. Udostępnić reguły inspektorowi W6.

- [ ] **W5.6 · Biblioteka** — Eksportować definicję, warianty, wymagane zależności i zasoby wizualne z listą rewizji. Dodać w CLI możliwość rozwiązania wariantu dla zadanego środowiska i porównania dwóch wyników.

## Poza zakresem

Budowanie całej kolonii, edytor geograficzny planety, modelowanie 3D od podstaw i kampanijna symulacja gospodarki. Prace mogą ruszyć zaraz po W1.

## Kryteria ukończenia

- [ ] Porównać tę samą bazę laboratorium na Ziemi, Księżycu i Marsie. Raport wyjaśnia różnice w systemach, kosztach i poborze mocy. Wariant bezzałogowy nie dostaje automatycznie wymagań dla personelu.

- [ ] Obrócić asymetryczny obrys z przyłączem o pełny cykl. Maska, porty i strefy wracają do pozycji początkowych. Błędne przyłącze daje wskazanie pola.

- [ ] Utworzyć dwa biomy i dwa poziomy ulepszeń, zmienić jeden z modeli i porównać pozostałe. Po wydaniu nowej bazy dawny wariant pozostaje odtwarzalny.

- [ ] Zaimportować budynek do pustej biblioteki i odtworzyć wynik dla tego samego ciała. Niezgodne reguły lub brak zasobu wskazują źródło problemu w GUI i CLI.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W5-budynki.md)
