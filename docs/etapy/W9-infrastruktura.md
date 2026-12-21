# W9: Projektować sieci kolonii, kolej, tuby, lotniska i wyposażenie naziemne GSE

Łączę dwa kompleksy, porównuję transport koleją, tubą lub drogą lotniczą i znajduję wąskie gardło. Mogę zaprojektować wyposażenie obsługi naziemnej dla konkretnego pojazdu zamiast korzystać wyłącznie z gotowych zestawów.

## Zależności

- **Do odbioru** [W6 (#7)](https://github.com/Xenotriver/EonwardWorkshop/issues/7)
- **Dalsze prace** [W10 (#11)](https://github.com/Xenotriver/EonwardWorkshop/issues/11)

## Zakres

- [ ] **W9.1 · Sieć regionu** — Rozszerzyć scenariusz W6 o zestaw heksów z portami zewnętrznymi. Zdefiniować węzły, kierunki, typ ładunku, jednostki, dystans, dostępność, przepustowość, opóźnienie, bufor, energię i koszt. Odseparować połączenia między heksami od instalacji wewnętrznych.

- [ ] **W9.2 · Edytor tras** — Rysować, rozgałęziać i przebudowywać odcinki z podglądem kosztu i zgodności zakończeń. Dla kolei dodać stacje, pojazdy i częstotliwość, dla tub terminale i wymagania zasilania. Przetestować zmianę parametrów na tej samej parze kompleksów.

- [ ] **W9.3 · Lotniska i pozostałe sieci** — Zdefiniować pasy lub miejsca obsługi, operacje terminala i połączenia lotnicze zależne od środowiska i rodzaju pojazdu. Udostępnić profile dróg, portów, rurociągów i linii energetycznych. Rozdzielić jednostki przepływu ciągłego, mocy i przewozu partiami.

- [ ] **W9.4 · Obsługa naziemna** — Stworzyć opcjonalny edytor zestawów GSE. Powiązać urządzenia z typem przyłącza, zgodnym medium, obsługiwanymi gabarytami i zadaniem, np. transportem, załadunkiem albo kontrolą. Pokazać brakujące wyposażenie dla testowej konfiguracji. Wykorzystać rzeczywisty manifest W4, gdy jest dostępny.

- [ ] **W9.5 · Przebieg testu** — Ustalić popyt, źródła, kolejność rozdziału i horyzont symulacji. Rejestrować ładunki w drodze, wykorzystanie, kolejki, straty, deficyty i koszt dostawy. Przy awarii wskazać dotknięte kompleksy, zatrzymane przesyłki i ewentualne obejście. Ograniczyć obieg w pętli.

- [ ] **W9.6 · Porównanie wariantów** — Zapisać sieć, zlecenia, zdarzenia i zestawy GSE w scenariuszu. Odtworzyć go w CLI, porównać warianty przy tym samym popycie oraz wyeksportować definicje i raport. Dodać warstwę obciążenia i inspektor przyczyn zatoru.

## Poza zakresem

Globalne planowanie ruchu na całej planecie, symulator jazdy, fizyka lotu i automatyczna optymalizacja całej gospodarki. Pierwszą próbę GSE można wykonać z testowym opisem interfejsu pojazdu.

## Kryteria ukończenia

- [ ] Dla trzech odcinków szeregowych 12, 5 i 9 t/h, bez strat i przy stałej podaży, po rozruchu dostawy nie przekraczają 5 t/h. Inspektor wskazuje drugi odcinek. Po jego ulepszeniu zmienia się ograniczenie.

- [ ] Zamknąć trasę w trakcie przewozu, sprawdzić trasę zapasową i przypadek bez obejścia. Ilość wysłana zgadza się z sumą dostarczonej, zwróconej, utraconej i pozostającej w transporcie.

- [ ] Porównać kolej, tubę i połączenie lotnicze w dwóch środowiskach. Nieodpowiedni typ lotu i niezgodne porty mają widoczną przyczynę niedostępności.

- [ ] Zmienić jedno wymagane przyłącze w zestawie GSE. Raport wskazuje brak zgodności przed rozpoczęciem zadania. Eksport i ponowne wczytanie zachowują trasę i reguły obsługi.

- [ ] Porównać raport CLI i przebieg w PLAY dla tych samych warunków oraz ziarna. Utrata łączności nie powoduje powielania zapasów kompleksu.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W9-infrastruktura.md)
