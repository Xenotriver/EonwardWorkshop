# Budynki i kolonia · Workshop 0.6.0

## Porównanie laboratorium

W **Budynkach** wybierz laboratorium i kliknij **Przypnij do porównania**. Zmień Ziemię na Księżyc, potem na Marsa. Bilans pokazuje dopłaty, pobór mocy i przyczyny. Na karcie **Baza** ustaw obsadę na zero i sprawdź, które systemy znikają. **Zapisz rewizję** zapisuje pełną kopię bazy i wariantu pod nowym kluczem. Wybór innej bazy do porównania zmienia szkic. Wydane wersje i istniejące kompleksy zachowują wcześniejsze dane.

| Wzorzec dla 2 osób | Koszt w kr | Pobór w kW |
| --- | ---: | ---: |
| Ziemia · step | 900 | 60 |
| Księżyc · regolit | 1765 | 96 |
| Mars · pustynia | 1645 | 96 |

![Bilans laboratorium na Księżycu](building.png)

Kartą **Obrys** wybierasz narzędzie. Kliknij pole w widoku 0°. Do wyboru są maska, punkt odniesienia, wejścia, strefy i porty. Kolizje obejmują całą maskę, obsługę i wykluczenia. Wejścia i porty muszą leżeć na krawędzi. Pole ma bok 5 m. Obrót w prawo odbywa się wokół punktu odniesienia. Zaznacz **Osobny obrys wariantu**, aby zachować bazę. Na poziomie II można też zapisać osobny obrys ulepszenia. Przełącz poziom na I przed wydaniem, aby sprawdzić w kolonii przejście na II.

## Próba PLAY

1. Na karcie **Kolonia → EDIT → Scena** wybierz **Mały**. Zostaw Ziemię i domyślne zasoby. Ustaw punkt kontrolny. Wybierz A oraz PLAY.
2. Wybierz elektrownię, kliknij pole (3,4) i potwierdź. Podobnie wstaw tlenownię na (5,4) i magazyn na (7,4). Początek siatki to (0,0) w lewym górnym rogu. Położenie pola widać po najechaniu.
3. Kliknij tlenownię. Sprawdź inspektor i warstwy mocy oraz tlenu. Włącz awarię przyłącza zewnętrznego. Eksport spadnie z 320 kW do zera, wewnętrzna sieć dalej zasila zakład. Wyłącz awarię. Przesuń czas o godzinę. Z 10 kg wody uzyskasz 8 kg tlenu w zbiorniku i 2 kg odpadu.
4. Wpisz notatkę i wybierz **Zapisz próbę**. Przełącz na B, a następnie użyj **Reset**. Teraz wybieraj najpierw pole, potem budynek. Zapisz drugą próbę. Zmiana A/B rozpoczyna nowy pomiar, zachowując heks i punkt kontrolny. Zapisane stany są dostępne w **EDIT → Scena** i w wyniku CLI `list.scenarios`.
5. Otwórz **EDIT → Region → Zapisz kompleks**. Eksportuj JSON. W pustej pracowni wybierz **Kolonia → EDIT → Region → Import**, a potem **Wstaw na tym heksie** i potwierdź. Sprawdź wnętrze, koszt, przepływy i pusty magazyn. Możesz też wybrać H2 w tej samej sesji. Każdy heks ma własne zasoby. H2 zaczyna bez wody.

![Tlenownia i inspektor w PLAY](colony.png)

**Przed zmianą scenariusza lub zamknięciem okna zapisz próbę albo rewizję.** Niezapisane szkice, historia cofania i przełącznik heksów działają w pamięci karty. Zapis próby obejmuje jeden heks i jego punkt kontrolny. Zapis kompleksu zachowuje układ, przypięte budynki, obroty, sieć, tryby i priorytety. Pomija zapasy, naładowanie rezerw, nieobecności i uszkodzenia.

## Reguły i ograniczenia

- Model `Workshop/W5-W6.1` ma lokalną siatkę 12 × 9 pól. Środowisko heksu zastępuje testowy profil budynku. Próg technologii to rok profilu. Warunki środowiskowe, ceny i wydajność są założeniami gry. Budowa rozlicza kredyty i metal od razu. Czas budowy służy do porównania projektów.
- Sieć łączy automatycznie zgodne wyjścia i wejścia. Liczy sumę odległości w obu osiach i krótszy z zasięgów portów. E oznacza energię, O₂ oznacza tlen, plus oznacza wyjście, minus wejście. Model przewiduje jeden port każdego typu na budynek. Woda i odpady mają wspólny bilans na heksie. Receptura obejmuje wodę, tlen i odpad. Autor definiuje ich stawki niezależnie.
- Jeden krok trwa godzinę. Źródła działają niezależnie, potem zasilane są magazyny, następnie pozostałe odbiorniki. Niższa wartość priorytetu daje pierwszeństwo, przy remisie decyduje kolejność budowy. Ten sam zapas mocy, wody i miejsca w zbiorniku może być wykorzystany tylko raz. Model odrzuca cykliczne receptury łączące źródło z odbiornikiem lub producenta z magazynem tlenu.
- Brak obsady lub przerwanie przyłącza zatrzymuje instalację. Uszkodzenie stosuje zadaną sprawność. Rezerwa pokrywa deficyt, a wolna moc po rozliczeniu wszystkich odbiorników ładuje akumulatory. Pozostała moc dostępna na portach trafia do wspólnego przyłącza eksportowego. Obliczenie nominalne przyjmuje dostatek wody i puste zbiorniki. Widok bieżący korzysta ze stanu scenariusza.
- Licznik czasu rusza przy pierwszej czynności na heksie i zatrzymuje się po uzyskaniu dodatniej produkcji tlenu. Liczniki obejmują wybór, potwierdzenie, obrót, anulowanie, zmianę stanu i krok symulacji. Odrzucony podgląd zwiększa liczbę błędów. Pomiar lokalny nie wymaga telemetrii zewnętrznej.

## Weryfikacja

Debian 13 x86-64, 3 vCPU AMD EPYC 9V45, .NET SDK 8.0.428, Chromium 156.0.8078.79, 1366 × 768. Na pakiecie Linux x64 przeszły cztery zestawy CLI i trzy zestawy UI opisane w [instrukcji budowania](verification.md). W [teście CLI](../tests/colony.mjs) porównano wartości referencyjne bez tolerancji, sprawdzono obrót, blokady budowy, ulepszenie, podział mocy, pełny magazyn, rezerwę, błędne paczki i import do nowego projektu. [Test UI](../tests/colony-ui.mjs) porównał stany A/B po pominięciu losowych identyfikatorów, cofnięcie demontażu i ponowne wstawienie kompleksu.

[Gęsty heks](dense.png) zawiera 60 instalacji na 108 polach. W pojedynczej próbie od rozpoczęcia kliknięcia **+1 h** w Playwright do wykrycia zaktualizowanego bilansu w DOM minęło 86 ms. Wynik obejmuje koszt automatyzacji. Pozostaje wykonać próby na Windowsie i Lubuntu oraz wymienić paczki między tymi systemami. Integracja z grą należy do W10.
