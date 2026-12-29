# Studio 3D · Workshop

[Otwórz Studio 3D](https://xenotriver.github.io/EonwardWorkshop/#studio) lub wybierz **Silniki → Studio 3D**. Oba widoki edytują jeden szkic. W Studiu włącz **Przekrój 2D** pod modelem, żeby obserwować zmiany geometrii i osiągów bez przełączania zakładek.

![Studio z dyszą wysuwaną](studio.png)

## Jeden silnik czy klaster?

W **Silniki → Studio 3D → Układ** wybierz miniaturę. Przycisk **Spód** ustawia kamerę na osi dysz. Ponowne kliknięcie przywraca widok ukośny. Włącz **Podgląd strugi**, żeby obejrzeć wszystkie wyloty. Nazwy pojazdów opisują rozmieszczenie silników w grze. Wymiary i paliwo pochodzą z bieżącego szkicu.

![Widok 33 silników od spodu](cluster.png)

| Układ | Silniki | Komory na silnik | Rozmieszczenie |
|---|---:|---:|---|
| Solo | 1 | 1 | środek |
| Duet | 2 | 1 | 1+1 obok siebie |
| RD | 1 | 4 | kwadrat komór |
| Kwadrat | 4 | 1 | cztery osobne silniki |
| Saturn V | 5 | 1 | 4+1 |
| Falcon 9 | 9 | 1 | 8+1 |
| N1 | 30 | 1 | 24+6 |
| Super Heavy | 33 | 1 | 20+10+3 |
| Korona | 61 | 1 | 24+18+12+6+1 |

**Własne pierścienie** wpisuj od zewnątrz do środka. Przykładowo `8+1` i **Komory / silnik** równe 4 dają 9 silników z 36 wylotami. Liczba 1 oznacza silnik centralny. Skrót `1+1` wybiera duet. Można zdefiniować do 8 pierścieni i 64 wylotów łącznie. W każdym silniku stałopaliwowym pozostaje jedno ziarno. Gotowe miniatury ustawiają obie liczby. W edytorze 2D zmiana układu zachowuje liczbę komór na silnik.

**Hamownia** podaje ciąg zespołu i ciąg jednego silnika. Każdy silnik ma własny zapas paliwa testowego i własne zasilanie. Komory jednego silnika dzielą ten zapas. Dlatego duet i pojedynczy silnik dwukomorowy mogą osiągać ten sam ciąg, ale pracować przez różny czas. Prawdopodobieństwo pracy całego zespołu bez awarii zakłada niezależność silników. Próba W2 symuluje pierwsze zdarzenie i wskazuje numer silnika, licząc od zewnętrznego pierścienia. Pozostałe strugi pracują dalej.

**Rakiety → Stopień → Układ na stopniu** pozwala rozmieścić kopie wybranej rewizji. Jeśli rewizja zawiera już 9 silników, ustawienie dwóch zespołów daje 18 silników. Magazyn wyda dwa zespoły. Kliknij **Spód**, by sprawdzić rozmieszczenie oraz minimalną średnicę według modelu gry. Przy zbyt małym stopniu można dopasować jego średnicę. Sprawdź również złącza sąsiednich stopni. Ręczna zmiana liczby jednostek wraca do trybu automatycznego.

## Od modelu do rewizji

1. Przy pierwszym otwarciu widzisz propozycję zależną od architektury szkicu. **Przypisz do szkicu** zachowa ją bez zmian. Pierwsza edycja również przypisuje model.
2. Wybierz rodzinę i model. Zmiana modelu przywraca jego geometrię domyślną w granicach symulatora. Wybór SRM lub LRE zmienia też architekturę, a przejście między paliwem stałym i ciekłym przywraca domyślne parametry zasilania danej architektury. Zakładki **Dysza**, **Komora** i **Montaż** pozwalają m.in. edytować wysunięcie NZ-04, osłony, układ i skalę. Wysokość podglądu jest podana w metrach.
3. Przeciągnij model lub użyj strzałek. Kółko myszy i przyciski +/− zmieniają powiększenie. Podwójne kliknięcie lub Home przywraca widok. Esc zamyka powiększony panel.
4. Wybierz **Paliwo** i włącz **Podgląd strugi**, żeby zobaczyć pracę nominalną bez zapisywania próby. **Uruchom próbę** zapisuje konfigurację i animuje strugi wszystkich wylotów zgodnie z wykresem. Kolor zależy od paliwa, rozwarcie od wysokości, a długość od chwilowego ciągu. Przy anomalii struga drga i zmienia kolor. Przy rozpadzie silnika po błysku zostaje zanikający dym przy jego dyszach. Są to efekty poglądowe.
5. Użyj **Zapisz rewizję**. W **Biblioteka → Moje rewizje** można wyszukać model po identyfikatorze, np. LRE-06. **Odłącz** usuwa przypisanie modelu. Wymiary, paliwo i osiągi pozostają w szkicu.

## Co wpływa na wynik

- **Komora** zmienia średnicę i długość komory lub ziarna. Przy docelowym L* Studio pokazuje wyliczoną długość. Ręczna zmiana długości, skali lub wariantu skróconego przełącza szkic na wymiarowanie bezpośrednie.
- **Dysza** zmienia wylot, gardziel, długość, profil i krzywiznę. W NZ-04 liczy się aktualne wysunięcie. Sim liczy NZ-01 jako stożek, pozostałe profile przybliża dyszą dzwonową. Dla nietypowych rodzin obowiązuje architektura Sim widoczna w nagłówku. Kształt obudowy, mocowanie i kolorowe oznaczenia przewodów są dekoracyjne.
- **Montaż** określa liczbę komór, skalę i skrócenie modelu. Zakres liczby komór wynika z liczby silników. Studio dopasowuje wczytywane wymiary i skalowane elementy do zakresów symulatora. Tryb LAB włączysz w zakładce 2D.
- Szkic przechowuje wymiary w mm w polu `design`. Pole `visual` opisuje siatkę w metrach przed skalowaniem i skróceniem. Gardziel to ułamek mniejszej ze średnic komory i wylotu. Otwarcie wcześniejszego projektu zachowuje osiągi szkicu i dopasowuje podgląd 3D do jego wymiarów.

## Pliki i zgodność

- **JSON** ze Studia zawiera ustawienia modelu i geometrii. Użyj eksportu rewizji lub projektu, żeby zachować też paliwo i wszystkie parametry symulacji. **Wczytaj** przyjmuje taki plik z oryginalnego Editor.html albo GLB z danymi `extras.visual` z Eonward Engine Studio. Import odtwarza model z ustawień i pomija obce siatki. Limit pliku wynosi 2 MB.
- **Silnik GLB** i **Dysza GLB** zapisują geometrię w bieżącym położeniu dyszy. Otwierając samą dyszę w Studiu, odzyskasz z jej ustawień pełny model. W **Komponenty GLB** znajdziesz 9 niezależnych części ENG do pobrania.
- Zapis projektu, paczka rewizji i historia prób przechowują opcjonalne pole `visual`. Wcześniejsze projekty zachowują dane symulacji. Starsze wydania mogą nie obsłużyć rozszerzonych wymiarów modelu ani opcjonalnych pól `design.bellCurve`, `design.cluster`, `visual.cluster` i `stages[].rings`. Przed aktualizacją zachowaj kopię `project.json` w ustawieniach.
- Aplikacja działa lokalnie i [offline](web.md). Gdy po aktualizacji wciąż widzisz starą wersję, otwórz stronę online, zaczekaj na pobranie plików, zamknij wszystkie karty Workshop i otwórz stronę ponownie. Nie czyść danych witryny, jeśli masz tam zapisany projekt.

## Implementacja i testy

Generator z dostarczonego pakietu Eonward Engine Studio znajduje się w [engine-kit.js](../ui/engine-kit.js). Zawiera 70 modeli w 13 rodzinach i 11 profili dyszy. Resistojet występuje w dwóch rodzinach. [Studio](../ui/studio.js) adaptuje widok i renderer z Editor.html. Siatki powstają lokalnie z ustawień, więc przeglądarka nie pobiera gotowego zestawu 81 wariantów GLB.

Uruchom `node tests/engine-kit.mjs`, żeby sprawdzić eksport 770 kombinacji. Po kompilacji desktopowej uruchom `node tests/studio.mjs bin/Debug/net8.0/Workshop`, żeby sprawdzić synchronizację, obliczenia i efekty. [Test przeglądarkowy](web.md) obejmuje edycję, import i eksport, odrzucenie uszkodzonych danych, próbę, ponowne otwarcie rewizji i odświeżenie offline.

Testy `node tests/clusters.mjs bin/Debug/net8.0/Workshop` i `node tests/cluster-ui.mjs bin/Debug/net8.0/Workshop` sprawdzają układy, GLB, utratę silnika, bilans stopnia i obsługę edytora.
