# W3 i W4 · Zadania implementacyjne

[Ładunki #4](https://github.com/Xenotriver/EonwardWorkshop/issues/4) · [Rakiety #5](https://github.com/Xenotriver/EonwardWorkshop/issues/5)

[W3.1 · #17](https://github.com/Xenotriver/EonwardWorkshop/issues/17) · [W3.2 · #18](https://github.com/Xenotriver/EonwardWorkshop/issues/18) · [W3.3 · #19](https://github.com/Xenotriver/EonwardWorkshop/issues/19) · [W3.4 · #20](https://github.com/Xenotriver/EonwardWorkshop/issues/20) · [W3.5 · #21](https://github.com/Xenotriver/EonwardWorkshop/issues/21) · [W4.1 · #22](https://github.com/Xenotriver/EonwardWorkshop/issues/22) · [W4.2 · #23](https://github.com/Xenotriver/EonwardWorkshop/issues/23) · [W4.3 · #24](https://github.com/Xenotriver/EonwardWorkshop/issues/24) · [W4.4 · #25](https://github.com/Xenotriver/EonwardWorkshop/issues/25) · [W4.5 · #26](https://github.com/Xenotriver/EonwardWorkshop/issues/26) · [W4.6 · #27](https://github.com/Xenotriver/EonwardWorkshop/issues/27) · [W4.7 · #28](https://github.com/Xenotriver/EonwardWorkshop/issues/28) · [W4.8 · #29](https://github.com/Xenotriver/EonwardWorkshop/issues/29)

[Wyniki i ograniczenia prób](../verification.md) · [Pierwszy Saturn V](../start.md) · [Skrypty](../cli.md)

## W3.1: Misja satelity i prosty ładunek testowy

### Zakres

Opisać funkcję główną, opcjonalną dodatkową, wymagania misji, docelową orbitę, okres pracy, profil technologii i kryteria jakości. Zdefiniować także prosty ładunek o znanej masie, wymiarach i interfejsie mocowania do testów W4.

### Zależności

Etap #4. W1 (#2).

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Obie definicje mają stabilne ID, profil, obrys transportowy i mocowanie. Prosty ładunek działa bez generatora.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W3.2: Ręczny montaż i współdzielenie podzespołów

### Zakres

Udostępnić konstrukcję, zasilanie i magazyn energii, termikę, orientację, łączność, aparaturę i opcjonalny napęd. Pokazywać źródło wymagań oraz współdzielenie podzespołów przez dwie funkcje. Zmiana elementu aktualizuje tylko zależne wyliczenia.

### Zależności

Etap #4. W1 (#2), W3.1.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Zmiana komunikacji na komunikację z telewizją zachowuje jedną platformę. Brak podzespołu wskazuje niespełnione wymaganie.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W3.3: Bilans energetyczny, masy i obrysu

### Zakres

Wyliczać masę suchą i startową, obrys transportowy i rozłożony, moc średnią i szczytową oraz marginesy. Zapisać regułę układania podzespołów, wymiary, orientację i odstępy. Sama suma objętości nie wystarcza do potwierdzenia dopasowania.

### Zależności

Etap #4. W1 (#2), W3.2.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Dwa warianty obrysu, masa, zapas energii i moc reagują na zmianę części. Sprawdzić przypadek nadmiernej szerokości.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W3.4: Generator z blokowaniem części i powtarzalnym ziarnem

### Zakres

Dla profilu, katalogu i ziarna dobrać części w określonej kolejności. Zapisać uzasadnienia i brakujące technologie. Pozwolić zablokować element lub parametr i wygenerować resztę. Ograniczyć czas poszukiwania, rozróżnić wyczerpanie limitu od wykrytej sprzeczności.

### Zależności

Etap #4. W1 (#2), W3.3.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] GUI i CLI zwracają ten sam zestaw. Zablokowana antena zostaje, sprzeczność i limit wyszukiwania mają różne kody.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W3.5: Rewizje, produkcja i wymiana ładunków

### Zakres

Ręczny montaż i generator zapisują ten sam typ rewizji. Zapewnić porównanie przed zatwierdzeniem, przywrócenie poprzedniego wariantu, produkcję X sztuk i eksport paczki z zależnościami. W4 odczytuje interfejs i obrys bez uruchamiania generatora.

### Zależności

Etap #4. W1 (#2), W3.4.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Zaimportować satelitę w nowej pracowni, edytować i wyprodukować dwie sztuki. Porównać warianty i wycofać zmianę.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.1: Zbiorniki, klastry i wielokrotnie używane stopnie

### Zakres

Dodać zbiorniki, klastry silników, adaptery, separatory, międzystopnie, osłony i węzły mocowania. Zapisać wymiary, masę, pojemność, zgodność paliw, liczbę sztuk, interfejsy i rewizje. Umożliwić ponowne użycie kompletnego stopnia.

### Zależności

Etap #5. Silniki W2 (#3), W3.1.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Zapisany stopień można ponownie wstawić i zmienić bez naruszenia oryginału. Wybór silnika odnosi się do rewizji W2.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.2: Montaż i przekrój rakiety z kolejnością stopni

### Zakres

Powiązać drzewo części z przekrojem 2D i kolejnością zdarzeń. Umożliwić zmianę liczby silników, stopni, zapasu paliwa, nazwy i opcjonalnego ładunku. Wskazać niezgodne połączenie na rysunku. Zapis pustego interfejsu ładunku jest prawidłowy.

### Zależności

Etap #5. Silniki W2 (#3), W4.1.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Da się wstawić, powielić, zmienić kolejność i usunąć stopień. Puste mocowanie jest poprawne. Niezgodności są widoczne na przekroju.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.3: Bilans stopni i separacja

### Zakres

Pokazać masę suchą, paliwo użyteczne, rezerwę, masę przenoszoną, ciąg, TWR w podanych warunkach, idealne Δv i czas zasilania klastra. Zestawić czas wynikający z dostępnego paliwa z dopuszczalnym czasem pracy. Zgłosić ograniczający składnik i niewykorzystaną pozostałość. Po separacji usunąć odrzuconą masę z następnego bilansu.

### Zależności

Etap #5. Silniki W2 (#3), W4.1.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Sprawdzić jeden i dwa silniki na tym samym zbiorniku, limit czasu, pozostałość i masę po odrzuceniu stopnia.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.4: Przymiarka ładunku i ograniczenia udźwigu

### Zakres

Porównać masę, obrys, interfejs i budżet osiągów. Dla wspieranych profili lotu wyznaczyć granicę udźwigu wraz z metodą i tolerancją. Oddzielić ocenę geometryczną, wstępny bilans i wynik symulacji lotu. Brak modelu orbity ma własny status.

### Zależności

Etap #5. Silniki W2 (#3), W3.5, W4.3.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Odróżnić przekroczenia średnicy, masy i mocowania. Oddzielić wstępny bilans od nieobsługiwanej symulacji orbity.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.5: Produkcja rakiet i pobranie z magazynu W1

### Zakres

Zapisać projekt i zestawienie materiałowe, umożliwić wyprodukowanie X pojazdów w trybach W1. Rozróżnić użycie gotowych części i jawne zlecenie produkcji braków. Rezerwować dokładne rewizje. Nie pobierać części przy samym porównywaniu projektów.

### Zależności

Etap #5. Silniki W2 (#3), W4.4.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Sprawdzić 3 rakiety, zapotrzebowanie 15 F-1 i 18 J-2, brak jednej sztuki i brak częściowego obciążenia.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.6: Saturn V w konfiguracji AS-506 z GUI i CLI

### Zakres

Opublikować przykładowy skrypt CLI i dane wejściowe dla wskazanej wersji Saturna V. Przygotować F-1, J-2, S-IC, S-II, S-IVB, połączenia i jednostkę instrumentów, bez statku ani innego ładunku. Podać źródła, zamienniki i szacunki. Ustalić stabilne identyfikatory, raport importu i wynik analizy w JSON.

### Zależności

Etap #5. Silniki W2 (#3), W4.2, W4.3.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Pusta pracownia po uruchomieniu przykładu ma trzy stopnie 5/5/1, IU, dwa typy silników i wolne mocowanie. Ponowienie nie tworzy duplikatów.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.7: Eksport pełnej rakiety z przypiętymi rewizjami

### Zakres

Spakować wybraną rewizję z pełnym zestawem zależności, bez egzemplarzy z magazynu. Umożliwić odtworzenie w pustej bibliotece i wskazać elementy, których docelowa wersja gry jeszcze nie przyjmuje.

### Zależności

Etap #5. Silniki W2 (#3), W4.4, W4.6.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Zaimportować paczkę do pustej pracowni. Zachować listę części i raporty bez stanów magazynowych, odrzucić kolizje. Odnotować środowiska do weryfikacji.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.

## W4.8: Porównanie W2 i W2.5 dla całej rakiety

### Zakres

Porównać jedną konstrukcję na wspólnych wejściach dla obu wersji modelu. Zestawić osiągi całej rakiety, stopni oraz udźwig w profilu testowym. Pokazać TWR, czas, idealne Δv, masy i ewentualny brak wyniku. Nie zużywać części przy analizie.

### Zależności

Etap #5. Silniki W2 (#3), W4.3, W4.4, W4.6.

### Poza zakresem

Zmiany w grze Eonward, kwalifikacja prawdziwego sprzętu i pełna symulacja lotu orbitalnego.

### Kryteria ukończenia

- [ ] Zmiana wyłącznie warunków W2.5 pozostawia W2 bez zmian. Zweryfikować przenoszenie masy górnych stopni, różnice wyników, diagnostykę jednostronną i zgodność CLI/GUI.
- [ ] Powtarzalny przykład w Workshop i udokumentowane ograniczenia.
