# W8: Składać stacje i łaziki z modułów o ograniczonej przestrzeni, mocy i wydajności

Nadaję funkcje dowolnemu modułowi stacji i widzę faktyczne ograniczenia przestrzeni. Przy projektowaniu łazika dobieram podwozie i wyposażenie, a zapisany pojazd mogę wykorzystać jako ładunek.

## Zależności

- **Do odbioru** [W3 (#4)](https://github.com/Xenotriver/EonwardWorkshop/issues/4), [W5 (#6)](https://github.com/Xenotriver/EonwardWorkshop/issues/6)
- **Dalsze prace** [W10 (#11)](https://github.com/Xenotriver/EonwardWorkshop/issues/11)

## Zakres

- [ ] **W8.1 · Wspólne wyposażenie** — Wykorzystać budżety W3 i funkcje W5. Określić gabaryty, objętość użytkową po odjęciu konstrukcji i przejść, masę, energię, odprowadzanie ciepła, materiały i obsługę. Wykrywać brak miejsca mimo dodatniego bilansu samej objętości.

- [ ] **W8.2 · Moduł stacji** — Umożliwić przypisanie jednej lub wielu funkcji, np. hydroponiki, laboratorium i magazynu. Pozwolić określić skalę, minimalne wyposażenie i krzywą wydajności. Pokazać przewidywany wynik, wymagania załogi, koszt rezerwy i parametr ograniczający. Nie przyznawać pełnej wydajności za sam wybór funkcji.

- [ ] **W8.3 · Montaż stacji** — Łączyć moduły przez zgodne porty. Sprawdzać zajętość, położenie, ciągłość zasilania, dostęp załogi i przepływy. Liczyć wspólne zasoby tylko raz. Symulować odcięcie wybranego modułu oraz przejście na rezerwę.

- [ ] **W8.4 · Łazik** — Złożyć podwozie, układ jezdny, zasilanie, magazyn energii, instrumenty, łączność i wyposażenie przewozowe. Ustalić ciało, teren, profil pracy i konfigurację transportową. Pokazać masę, obrys, dostępną energię, ograniczenia ruchu i zasięg wraz z założeniami.

- [ ] **W8.5 · Przekazanie do innych edytorów** — Zapisać osobne rewizje modułu, stacji i łazika. Zapewnić eksport zależności i produkcję serii. Łazik i pojedynczy moduł udostępnić jako ładunek W3, ze stanem transportowym oddzielnym od konfiguracji roboczej. Dodać analizę parametrów do CLI.

## Poza zakresem

Pełna dynamika orbitalna stacji, symulacja jazdy w czasie rzeczywistym i szczegółowy model biologiczny upraw. W4 jest konsumentem ładunków, nie blokuje obu edytorów.

## Kryteria ukończenia

- [ ] Dla modułu 6 m³ brutto z testowym limitem 4,8 m³ użytkowych przydzielić 3,5 m³ hydroponice, 0,8 m³ obsłudze i 0,5 m³ magazynowi. Przy zgodnej geometrii pozostaje 0 m³. Kolejny przydział wskazuje przekroczenie.

- [ ] Porównać hydroponikę w dwóch modułach przy tej samej mocy. Pokazać, kiedy powiększenie przestrzeni nie zwiększa wydajności. Odłączyć źródło energii i sprawdzić skutki dla połączonych modułów.

- [ ] Dołożyć instrument do łazika, porównać masę, zużycie i obrys, a następnie odczytać je jako ładunek. Zmiana nowej rewizji nie wpływa na starszy manifest.

- [ ] Wyeksportować i ponownie zaimportować oba typy konstrukcji. Połączenia, wyposażenie, przypisane funkcje i bilanse są odtwarzalne w GUI i CLI.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W8-stacje-laziki.md)
