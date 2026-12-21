# W3: Połączyć generator satelitów z ręcznym edytorem ładunków i bilansem podzespołów

Wybieram komunikację jako funkcję główną, dodaję opcjonalnie telewizję i otrzymuję edytowalny projekt. Widzę, które podzespoły odpowiadają za wzrost masy i wymiarów oraz czy ładunek zmieści się w rakiecie.

## Zależności

- **Do odbioru** [W1 (#2)](https://github.com/Xenotriver/EonwardWorkshop/issues/2)
- **Dalsze prace** [W4 (#5)](https://github.com/Xenotriver/EonwardWorkshop/issues/5), [W8 (#9)](https://github.com/Xenotriver/EonwardWorkshop/issues/9)

## Zakres

- [ ] **W3.1 · Wspólna definicja** — Opisać funkcję główną, opcjonalną dodatkową, wymagania misji, docelową orbitę, okres pracy, profil technologii i kryteria jakości. Zdefiniować także prosty ładunek o znanej masie, wymiarach i interfejsie mocowania do testów W4.

- [ ] **W3.2 · Składanie ręczne** — Udostępnić konstrukcję, zasilanie i magazyn energii, termikę, orientację, łączność, aparaturę i opcjonalny napęd. Pokazywać źródło wymagań oraz współdzielenie podzespołów przez dwie funkcje. Zmiana elementu aktualizuje tylko zależne wyliczenia.

- [ ] **W3.3 · Bilans i geometria** — Wyliczać masę suchą i startową, obrys transportowy i rozłożony, moc średnią i szczytową oraz marginesy. Zapisać regułę układania podzespołów, wymiary, orientację i odstępy. Sama suma objętości nie wystarcza do potwierdzenia dopasowania.

- [ ] **W3.4 · Generator** — Dla profilu, katalogu i ziarna dobrać części w określonej kolejności. Zapisać uzasadnienia i brakujące technologie. Pozwolić zablokować element lub parametr i wygenerować resztę. Ograniczyć czas poszukiwania, rozróżnić wyczerpanie limitu od wykrytej sprzeczności.

- [ ] **W3.5 · Biblioteka i CLI** — Ręczny montaż i generator zapisują ten sam typ rewizji. Zapewnić porównanie przed zatwierdzeniem, przywrócenie poprzedniego wariantu, produkcję X sztuk i eksport paczki z zależnościami. W4 odczytuje interfejs i obrys bez uruchamiania generatora.

## Poza zakresem

Pełna symulacja misji na orbicie, optymalizacja konstelacji i aerodynamiczny model owiewki. W2 nie blokuje pracy nad ładunkami.

## Kryteria ukończenia

- [ ] Wygenerować wariant komunikacyjny, dodać telewizję i porównać zestawienie części, masę, obrys i pobór mocy. Wspólna platforma jest policzona raz.

- [ ] Zablokować antenę, zmienić wymagania i wygenerować ponownie. Blokada pozostaje skuteczna. Przy sprzeczności użytkownik dostaje listę problemów bez utraty poprzedniego projektu.

- [ ] Przy stałych wersjach danych, profilu i ziarnie GUI i CLI wybierają te same części. Po imporcie można ręcznie zmienić wygenerowaną konstrukcję i wyprodukować dwie sztuki.

- [ ] Wykryć zbyt szeroki ładunek mimo wystarczającej objętości i odróżnić obrys startowy od rozłożonych paneli.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W3-ladunki.md)
