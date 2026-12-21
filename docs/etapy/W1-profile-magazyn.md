# W1: Powiązać profile technologiczne 1946–1969 z rewizjami projektów, produkcją i magazynem

Wybieram rok i dostępne technologie, zapisuję własny profil, produkuję podaną liczbę egzemplarzy i wykorzystuję je w kolejnych edytorach. Zmiana projektu nie modyfikuje już wyprodukowanych części.

## Zależności

- **Do odbioru** [W0 (#1)](https://github.com/Xenotriver/EonwardWorkshop/issues/1)
- **Dalsze prace** [W2 (#3)](https://github.com/Xenotriver/EonwardWorkshop/issues/3), [W3 (#4)](https://github.com/Xenotriver/EonwardWorkshop/issues/4), [W5 (#6)](https://github.com/Xenotriver/EonwardWorkshop/issues/6), [W7 (#8)](https://github.com/Xenotriver/EonwardWorkshop/issues/8)

## Zakres

- [ ] **W1.1 · Profile** — Pozwolić utworzyć, skopiować, porównać i zapisać zestaw odblokowań dla każdego roku 1946–1969 oraz profili własnych. Rok opisuje konfigurację. Faktyczne reguły wynikają z listy technologii i jawnych odstępstw. Przykładowe profile 1946 i 1969 oznaczyć jako testowe do czasu weryfikacji historycznej.

- [ ] **W1.2 · Ocena dostępności** — Dla części, zakresów pól, receptur i produkcji zwracać wynik i listę brakujących wymagań. Pokazać różnicę po przełączeniu profilu. Zachować projekt, nawet jeśli w nowym profilu wymaga niedostępnej technologii. Udostępnić funkcję oceny przyszłemu grafowi W7.

- [ ] **W1.3 · Rewizje i egzemplarze** — Nadać osobne ID projektowi, niezmiennej rewizji i partii lub egzemplarzowi. Zapisać parametry produkcji, jakość, pochodzenie i status. Rozróżnić sztuki wolne, zarezerwowane i zamontowane. Projektowanie z katalogu nie zmienia stanów.

- [ ] **W1.4 · Okno Produkuj** — Przyjmować dodatnią liczbę całkowitą X, parametry procesu, dostępny zakład, jakość i koszty zgodne z obsługiwanym modelem gry. Przed potwierdzeniem pokazać bilans dla jednej sztuki i całej partii, ograniczenia i możliwy wynik. Jawnie oznaczać uproszczenia.

- [ ] **W1.5 · Tryby** — Creative pomija koszty i ograniczenia scenariusza, zachowuje poprawność danych i oznacza pochodzenie. Instant stosuje te same wymagania, wynik jakościowy i zużycie co Simulation, ale zwraca partię od razu. Simulation używa lokalnej kolejki i przewijania czasu. Dla losowości zapisać ziarno.

- [ ] **W1.6 · Operacje magazynowe** — Wspólny mechanizm GUI i CLI dla `produce`, podglądu stanu, rezerwacji i montażu. Zatwierdzać partię w całości albo wycofać zmiany. Chronić przed podwójnym zatwierdzeniem, zwalniać rezerwacje po anulowaniu. Oddzielić magazyn od paczki definicji.

## Poza zakresem

Wizualny graf W7, pełna gospodarka kampanii i ręczne opracowanie 24 lat danych historycznych. Do odbioru wystarczy przykładowa część bez zależności od W2.

## Kryteria ukończenia

- [ ] Skopiować profil 1946, odblokować technologię i zapisać jako wariant. Po zmianie na 1969 i powrocie pierwotny profil oraz projekt zachowują dane.

- [ ] Wyprodukować 15 sztuk rewizji A w Instant, zamontować 5, wydać rewizję B. Magazyn zawiera 10 wolnych A, 5 zamontowanych A i 0 B również po ponownym otwarciu.

- [ ] Dla tego samego stanu początkowego i ziarna porównać Instant z ukończoną kolejką Simulation. Liczba sztuk, zużycie i jakość są zgodne, różnica czasu widoczna.

- [ ] Sprawdzić X równe 0, wartość ujemną, ułamek i brak materiału na ostatnią sztukę. Żaden przypadek nie powoduje częściowego obciążenia. Creative działa oddzielnie i pozostawia ślad w danych.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W1-profile-magazyn.md)
