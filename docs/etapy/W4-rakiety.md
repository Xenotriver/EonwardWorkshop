# W4: Projektować i produkować rakiety wielostopniowe oraz odtwarzać Saturna V z CLI

Składam pojazd z zapisanych części, porównuję zapas paliwa z czasem pracy silników i ładunek z możliwościami rakiety. Mogę wygenerować z plików kompletny projekt Saturna V bez ładunku i od razu obejrzeć go w edytorze.

## Zależności

- **Do odbioru** [W2 (#3)](https://github.com/Xenotriver/EonwardWorkshop/issues/3), [W3 (#4)](https://github.com/Xenotriver/EonwardWorkshop/issues/4)
- **Dalsze prace** [W10 (#11)](https://github.com/Xenotriver/EonwardWorkshop/issues/11)

## Zakres

- [ ] **W4.1 · Katalog elementów** — Dodać zbiorniki, klastry silników, adaptery, separatory, międzystopnie, osłony i węzły mocowania. Zapisać wymiary, masę, pojemność, zgodność paliw, liczbę sztuk, interfejsy i rewizje. Umożliwić ponowne użycie kompletnego stopnia.

- [ ] **W4.2 · Montaż** — Powiązać drzewo części z przekrojem 2D i kolejnością zdarzeń. Umożliwić zmianę liczby silników, stopni, zapasu paliwa, nazwy i opcjonalnego ładunku. Wskazać niezgodne połączenie na rysunku. Zapis pustego interfejsu ładunku jest prawidłowy.

- [ ] **W4.3 · Bilans stopni** — Pokazać masę suchą, paliwo użyteczne, rezerwę, masę przenoszoną, ciąg, TWR w podanych warunkach, idealne Δv i czas zasilania klastra. Zestawić czas wynikający z dostępnego paliwa z dopuszczalnym czasem pracy. Zgłosić ograniczający składnik i niewykorzystaną pozostałość. Po separacji usunąć odrzuconą masę z następnego bilansu.

- [ ] **W4.4 · Ładunek** — Porównać masę, obrys, interfejs i budżet osiągów. Dla wspieranych profili lotu wyznaczyć granicę udźwigu wraz z metodą i tolerancją. Oddzielić ocenę geometryczną, wstępny bilans i wynik symulacji lotu. Brak modelu orbity ma własny status.

- [ ] **W4.5 · Produkcja** — Zapisać projekt i zestawienie materiałowe, umożliwić wyprodukowanie X pojazdów w trybach W1. Rozróżnić użycie gotowych części i jawne zlecenie produkcji braków. Rezerwować dokładne rewizje. Nie pobierać części przy samym porównywaniu projektów.

- [ ] **W4.6 · Scenariusz automatyczny** — Opublikować przykładowy skrypt CLI i dane wejściowe dla wskazanej wersji Saturna V. Przygotować F-1, J-2, S-IC, S-II, S-IVB, połączenia i jednostkę instrumentów, bez statku ani innego ładunku. Podać źródła, zamienniki i szacunki. Ustalić stabilne identyfikatory, raport importu i wynik analizy w JSON.

- [ ] **W4.7 · Eksport** — Spakować wybraną rewizję z pełnym zestawem zależności, bez egzemplarzy z magazynu. Umożliwić odtworzenie w pustej bibliotece i wskazać elementy, których docelowa wersja gry jeszcze nie przyjmuje.

- [ ] **W4.8 · Porównanie W2 i W2.5 dla całej rakiety** — Użyć tych samych rewizji, warunków i ładunku. Przenieść różnice masy na niższe stopnie. Pokazać TWR, ciąg, zmianę masy, nominalny czas, idealne Δv i warunkowy udźwig. Zachować poprawny wynik, gdy drugi model nie obsługuje geometrii. [Podzadanie #29](https://github.com/Xenotriver/EonwardWorkshop/issues/29).

## Poza zakresem

Wierne odtworzenie programu Apollo, lot załogowy, symulator sterowania i deklarowanie zgodności z importerem gry przed W10.

## Kryteria ukończenia

- [ ] Z pustego projektu uruchomić skrypt, otworzyć rakietę w GUI i potwierdzić trzy stopnie, kolejno 5 × F-1, 5 × J-2 i 1 × J-2 oraz puste miejsce ładunku. Ponowny import tych samych definicji nie tworzy duplikatów.

- [ ] Dla trzech egzemplarzy sprawdzić zapotrzebowanie na 15 F-1 i 18 J-2. Przy braku jednej sztuki w trybie wykorzystania magazynu stan pozostaje bez zmian. Po uzupełnieniu Instant daje trzy rakiety.

- [ ] W prostym przypadku ze stałym przepływem porównać czas pracy jednego i dwóch silników na tym samym zbiorniku. Zweryfikować bilans po separacji oraz ostrzeżenia o niezgodnym paliwie i przekroczonym czasie.

- [ ] Przymierzyć prawidłowy, zbyt szeroki i zbyt ciężki ładunek. Raport rozróżnia przyczyny. Brak danych do obliczeń nie zwraca pozornego potwierdzenia osiągnięcia orbity.

- [ ] Wyeksportować i ponownie otworzyć paczkę na drugim systemie. Porównać zestawienie części i raport z CLI z tym, co wyświetla edytor.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W4-rakiety.md)
