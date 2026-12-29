# Studio 3D · Workshop

[Otwórz Studio 3D](https://xenotriver.github.io/EonwardWorkshop/#studio) lub wybierz **Silniki → Studio 3D**. Oba widoki edytują jeden szkic. W Studiu włącz **Przekrój 2D** pod modelem, żeby obserwować zmiany geometrii i osiągów bez przełączania zakładek.

![Studio z dyszą wysuwaną](studio.png)

## Od modelu do rewizji

1. Przy pierwszym otwarciu widzisz propozycję zależną od architektury szkicu. **Przypisz do szkicu** zachowa ją bez zmian. Pierwsza edycja również przypisuje model.
2. Wybierz rodzinę i model. Zmiana modelu przywraca jego geometrię domyślną w granicach symulatora. Wybór SRM lub LRE zmienia też architekturę, a przejście między paliwem stałym i ciekłym przywraca domyślne parametry zasilania danej architektury. Zakładki **Dysza**, **Komora** i **Montaż** pozwalają m.in. edytować wysunięcie NZ-04, osłony, układ i skalę. Wysokość podglądu jest podana w metrach.
3. Przeciągnij model lub użyj strzałek. Kółko myszy i przyciski +/− zmieniają powiększenie. Podwójne kliknięcie lub Home przywraca widok. Esc zamyka powiększony panel.
4. Wybierz **Paliwo** i włącz **Podgląd strugi**, żeby zobaczyć pracę nominalną bez zapisywania próby. **Uruchom próbę** zapisuje konfigurację i animuje strugi wszystkich wylotów zgodnie z wykresem. Kolor zależy od paliwa, rozwarcie od wysokości, a długość od chwilowego ciągu. Przy anomalii struga drga i zmienia kolor. Przy rozpadzie silnika po błysku zostaje zanikający dym. Są to efekty poglądowe.
5. Użyj **Zapisz rewizję**. W **Biblioteka → Moje rewizje** można wyszukać model po identyfikatorze, np. LRE-06. **Odłącz** usuwa przypisanie modelu. Wymiary, paliwo i osiągi pozostają w szkicu.

## Co wpływa na wynik

- **Komora** zmienia średnicę i długość komory lub ziarna. Przy docelowym L* Studio pokazuje wyliczoną długość. Ręczna zmiana długości, skali lub wariantu skróconego przełącza szkic na wymiarowanie bezpośrednie.
- **Dysza** zmienia wylot, gardziel, długość, profil i krzywiznę. W NZ-04 liczy się aktualne wysunięcie. Sim liczy NZ-01 jako stożek, pozostałe profile przybliża dyszą dzwonową. Dla nietypowych rodzin obowiązuje architektura Sim widoczna w nagłówku. Kształt obudowy, mocowanie i kolorowe oznaczenia przewodów są dekoracyjne.
- **Montaż** określa liczbę komór, skalę i skrócenie modelu. Sim obsługuje do czterech komór ciekłych lub jedno ziarno stałe. Studio dopasowuje wczytywane wymiary, skalowane elementy i liczbę komór do zakresów symulatora. Tryb LAB włączysz w zakładce 2D.
- Szkic przechowuje wymiary w mm w polu `design`. Pole `visual` opisuje siatkę w metrach przed skalowaniem i skróceniem. Gardziel to ułamek mniejszej ze średnic komory i wylotu. Otwarcie wcześniejszego projektu zachowuje osiągi szkicu i dopasowuje podgląd 3D do jego wymiarów.

## Pliki i zgodność

- **JSON** ze Studia zawiera ustawienia modelu i geometrii. Użyj eksportu rewizji lub projektu, żeby zachować też paliwo i wszystkie parametry symulacji. **Wczytaj** przyjmuje taki plik z oryginalnego Editor.html albo GLB z danymi `extras.visual` z Eonward Engine Studio. Import odtwarza model z ustawień i pomija obce siatki. Limit pliku wynosi 2 MB.
- **Silnik GLB** i **Dysza GLB** zapisują geometrię w bieżącym położeniu dyszy. Otwierając samą dyszę w Studiu, odzyskasz z jej ustawień pełny model. W **Komponenty GLB** znajdziesz 9 niezależnych części ENG do pobrania.
- Zapis projektu, paczka rewizji i historia prób przechowują opcjonalne pole `visual`. Wcześniejsze projekty zachowują dane symulacji. Starsze wydania mogą nie obsłużyć rozszerzonych wymiarów modelu ani opcjonalnego pola `design.bellCurve`. Przed aktualizacją zachowaj kopię `project.json` w ustawieniach.
- Aplikacja działa lokalnie i [offline](web.md). Gdy po aktualizacji wciąż widzisz starą wersję, otwórz stronę online, zaczekaj na pobranie plików, zamknij wszystkie karty Workshop i otwórz stronę ponownie. Nie czyść danych witryny, jeśli masz tam zapisany projekt.

## Implementacja i testy

Generator z dostarczonego pakietu Eonward Engine Studio znajduje się w [engine-kit.js](../ui/engine-kit.js). Zawiera 70 modeli w 13 rodzinach i 11 profili dyszy. Resistojet występuje w dwóch rodzinach. [Studio](../ui/studio.js) adaptuje widok i renderer z Editor.html. Siatki powstają lokalnie z ustawień, więc przeglądarka nie pobiera gotowego zestawu 81 wariantów GLB.

Uruchom `node tests/engine-kit.mjs`, żeby sprawdzić eksport 770 kombinacji. Po kompilacji desktopowej uruchom `node tests/studio.mjs bin/Debug/net8.0/Workshop`, żeby sprawdzić synchronizację, obliczenia i efekty. [Test przeglądarkowy](web.md) obejmuje edycję, import i eksport, odrzucenie uszkodzonych danych, próbę, ponowne otwarcie rewizji i odświeżenie offline.
