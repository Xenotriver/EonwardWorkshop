# W7: Zbudować wizualny edytor drzewa technologii z logiką AND/OR i analizą odblokowań

Rysuję zależności badań, przypisuję ich efekty do konkretnych części i parametrów, a potem sprawdzam w wybranym roku, co mogę zbudować i dlaczego reszta pozostaje zablokowana.

## Zależności

- **Do odbioru** [W1 (#2)](https://github.com/Xenotriver/EonwardWorkshop/issues/2)
- **Dalsze prace** [W10 (#11)](https://github.com/Xenotriver/EonwardWorkshop/issues/11)

## Zakres

- [ ] **W7.1 · Płótno** — Dodać węzły, przeciąganie połączeń, wybór wielu elementów, wyszukiwanie, powiększenie, minimapę, cofanie i podgląd skutków usunięcia. Pozycje i grupy graficzne przechowywać oddzielnie od logiki. Zachować czytelność ciemnego widoku także przy dalekim oddaleniu.

- [ ] **W7.2 · Węzły i warunki** — Zdefiniować trwałe ID, koszt, czas, wymagane eksperymenty, budynki, zasoby i grupy warunków AND/OR. Rozdzielić technologię zbadaną od dostępnej do rozpoczęcia. Pokazywać drzewo wyjaśniające spełnione i brakujące warunki, w tym alternatywne ścieżki.

- [ ] **W7.3 · Efekty** — Udostępnić odblokowanie części, receptury, wariantu, zakresu parametru lub modyfikatora. Określić jednostki, kolejność łączenia, rozstrzyganie konfliktów i wyjaśnienie pochodzenia końcowej wartości. Odnosić się do ID, zachowując istniejące rewizje.

- [ ] **W7.4 · Walidacja** — Wykrywać wiszące odwołania, duplikaty, cykle, nieosiągalne badania i sprzeczne zakresy. Rozróżnić zamknięty cykl od gałęzi OR z dostępnym wejściem. Wyświetlić ścieżkę problemu i listę projektów, na które wpłynie zmiana. Pozwolić zapisać niepoprawny szkic.

- [ ] **W7.5 · Profile i CLI** — Otwierać zestawy W1, stosować graf w kopii scenariusza, wyróżniać ręczne odstępstwa i zapisywać nowy profil. Porównywać dwa lata lub warianty grafu. Udostępnić walidację, wyjaśnianie blokady i eksport w CLI. Sprawdzić powiązania w dostępnych edytorach przez wspólny mechanizm W1.

## Poza zakresem

Uniwersalne programowanie dowolnych zdarzeń gry, wykonywanie kodu w węzłach i pełna kampanijna kolejka badań. W2–W6 mogą używać list W1 do czasu dostarczenia grafu.

## Kryteria ukończenia

- [ ] Na grafie `(A AND B) OR C` sprawdzić osobno A, A+B, C i pusty profil. GUI i CLI pokazują ten sam wynik oraz poprawną ścieżkę do odblokowania.

- [ ] Utworzyć zamknięty cykl i odrębną osiągalną alternatywę. Raport wskazuje uczestników cyklu i poprawnie klasyfikuje osiągalność obu przypadków.

- [ ] Usunąć węzeł powiązany z częścią, zobaczyć listę skutków i cofnąć operację. Przesunięcie węzłów bez zmiany połączeń nie zmienia wyników.

- [ ] Wyeksportować i wczytać graf z dwiema wersjami profilu. Różnica dostępności części i zakresów jest widoczna po zmianie profilu bez restartu i bez przepisywania istniejących projektów.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W7-graf-technologii.md)
