# W6: Przetestować menu budowy kolonii i zapisywać zabudowany heks jako działający kompleks

Ustawiam region i ciało niebieskie, buduję instalacje i obserwuję ich współpracę. Porównuję dwa warianty menu na identycznym stanie. Cały heks zapisuję jako jeden obiekt z funkcjami wynikającymi z jego wnętrza.

## Zależności

- **Do odbioru** [W5 (#6)](https://github.com/Xenotriver/EonwardWorkshop/issues/6)
- **Dalsze prace** [W9 (#10)](https://github.com/Xenotriver/EonwardWorkshop/issues/10)

## Zakres

- [ ] **W6.1 · Scenariusz** — Przygotować lokalny heks z siatką budowy, ciałem, biomem, terenem, profilem technologii, zasobami, czasem i zagrożeniami. Dodać zapis, klonowanie, reset do punktu kontrolnego oraz zmianę warunków bez uruchamiania kampanii.

- [ ] **W6.2 · Eksperyment z UI** — W EDIT ustawić kolejność kategorii, filtry, układ inspektora, położenie menu i sposób wyboru. W PLAY ukryć narzędzia projektowe. Przełączać między wariantem A „budynek → miejsce” i B „miejsce → budynek”. Zachować stan symulacji przy zmianie UI, a do porównania odtworzyć ten sam punkt kontrolny.

- [ ] **W6.3 · Budowanie** — Dodać podgląd obrysu, obrót, kolizje, koszt, brakujące wymagania, potwierdzenie, ulepszenie, demontaż oraz cofanie i ponawianie. Wyjaśnić blokadę na konkretnym polu. Wskazać konsekwencje zmiany obrysu przy ulepszeniu.

- [ ] **W6.4 · Połączenia i inspektor** — Pokazywać kierunek przepływu, typy portów, dopasowanie, zasięg, wydajność i przerwy. Rozdzielić warstwy energii, materiałów, obsługi ludzi i zagrożeń. Kliknięcie obiektu wskazuje dostawców, odbiorców, aktualne wejścia i wyjścia, niedobory oraz źródło przestoju.

- [ ] **W6.5 · Symulacja lokalna** — Ustalić krok czasu, kolejność rozliczeń, priorytety odbiorców i regułę dzielenia brakujących zasobów. Obsłużyć wyłączenie, awarię, rezerwę i powrót do pracy. Zachować bilans w pętlach i przy pełnych magazynach. Nie dopuścić do podwójnego użycia tej samej podaży.

- [ ] **W6.6 · Zapis kompleksu** — Zebrać układ, rewizje, obroty, krawędzie i ustawienia w definicję. Wyprowadzić funkcje, zewnętrzne przyłącza, pojemność i bilans netto po zużyciu wewnętrznym. Rozdzielić parametry nominalne od chwilowego stanu. Nie kopiować zapasów i uszkodzeń do nowej instalacji.

- [ ] **W6.7 · Ponowne użycie** — Dodać kompleks do menu jako jedną pozycję zajmującą heks w podglądzie regionu. Pozwolić zajrzeć do wnętrza, wydać nową rewizję i eksportować paczkę. Wykluczyć samoodwołania. Porównać obliczenia zbiorcze i widok rozłożony w tych samych warunkach.

- [ ] **W6.8 · Test użyteczności** — Dla zadania „zasil zakład produkcji tlenu i podłącz magazyn” rejestrować lokalnie liczbę akcji, cofnięć, błędnych prób i czas do uruchomienia. Zapisać wariant, stan początkowy i notatki. Przygotować mały i gęsto zabudowany scenariusz do testu na laptopie.

## Poza zakresem

Pełna planeta, prowadzenie kampanii i połączenia dalekobieżne W9. Na potrzeby próby wystarczy mały podgląd regionu z miejscem na drugi kompleks.

## Kryteria ukończenia

- [ ] Z tego samego scenariusza przejść zadanie w obu wariantach menu. Wynik merytoryczny jest równoważny, a raporty akcji rozdzielone. Przejście EDIT ↔ PLAY nie zmienia zasobów.

- [ ] Spróbować postawić budynek na zajętym polu, na zabronionym biomie i obok niezgodnego portu. W każdym przypadku widać właściwy powód oraz różnicę między błędem budowy a ostrzeżeniem eksploatacyjnym.

- [ ] Przy 500 kW produkcji i 180 kW stałego poboru wewnętrznego udostępnić na zewnątrz najwyżej 320 kW bez strat. Po awarii jedynego przyłącza eksport spada do zera. Inspektor wskazuje przerwę i dotknięte instalacje.

- [ ] Zapisać heks z trzema współpracującymi instalacjami, zaimportować i postawić kompleks ponownie. Zgadza się wnętrze, lista funkcji i bilans. Nie pojawiają się dodatkowe zapasy ani podwójna produkcja.

- [ ] Sprawdzić cofnięcie rozbiórki wraz z połączeniami i kosztami. Dla gęstego heksu zapisać rozmiar scenariusza i zmierzone opóźnienie UI na obu platformach.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W6-kolonia.md)
