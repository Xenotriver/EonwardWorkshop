# Studio 3D · Workshop 0.7.1

[Otwórz Studio 3D](https://xenotriver.github.io/EonwardWorkshop/#studio) lub wybierz **Silniki → Studio 3D**. Widok **Przekrój 2D** służy do ustawiania parametrów symulacji. Oba widoki pracują na tym samym szkicu.

![Studio z dyszą wysuwaną](studio.png)

## Od modelu do rewizji

1. Przy pierwszym otwarciu widzisz propozycję zależną od architektury szkicu. **Przypisz do szkicu** zachowa ją bez zmian. Pierwsza edycja również przypisuje model.
2. Wybierz rodzinę i model. Zmiana modelu przywraca jego ustawienia domyślne. Zakładki **Dysza**, **Komora** i **Montaż** pozwalają m.in. edytować wysunięcie NZ-04, osłony, układ i skalę. Wysokość podglądu jest podana w metrach.
3. Przeciągnij model lub użyj strzałek. Kółko myszy i przyciski +/− zmieniają powiększenie. Podwójne kliknięcie lub Home przywraca widok. Esc zamyka powiększony panel.
4. **Uruchom próbę** zapisuje konfigurację modelu w historii razem z przebiegiem. Osiągi pochodzą z Sim.Hardware. Wygląd, liczba komór w modelu 3D i oznaczenia paliwa są dekoracyjne. Zmiana wyglądu nie wpływa na obliczenia, koszt ani zużycie materiałów.
5. Użyj **Zapisz rewizję**. W **Biblioteka → Moje rewizje** można wyszukać model po identyfikatorze, np. LRE-06. **Odłącz** usuwa wygląd z bieżącego szkicu, zachowując wydane rewizje.

## Pliki i zgodność

- **JSON** zawiera edytowalne ustawienia wyglądu. **Wczytaj** przyjmuje taki plik z oryginalnego Editor.html albo GLB z danymi `extras.visual` z Eonward Engine Studio. Import odtwarza model z ustawień i pomija obce siatki. Limit pliku wynosi 2 MB.
- **Silnik GLB** i **Dysza GLB** zapisują geometrię w bieżącym położeniu dyszy. Otwierając samą dyszę w Studiu, odzyskasz z jej ustawień pełny model. W **Komponenty GLB** znajdziesz 9 niezależnych części ENG do pobrania.
- Zapis projektu, paczka rewizji i historia prób przechowują opcjonalne pole `visual`. Starsze projekty otwierają się bez zmian. Zapisy zawierające to pole wymagają Workshop 0.7.1 lub nowszego. Przed aktualizacją zachowaj kopię `project.json` w ustawieniach.
- Aplikacja działa lokalnie i [offline](web.md). Gdy po aktualizacji wciąż widzisz 0.7.0, otwórz stronę online, zaczekaj na pobranie plików, zamknij wszystkie karty Workshop i otwórz stronę ponownie. Nie czyść danych witryny, jeśli masz tam zapisany projekt.

## Implementacja i testy

Generator z dostarczonego pakietu Eonward Engine Studio znajduje się w [engine-kit.js](../ui/engine-kit.js). Zawiera 70 modeli w 13 rodzinach i 11 profili dyszy. Resistojet występuje w dwóch rodzinach. [Studio](../ui/studio.js) adaptuje widok i renderer z Editor.html. Siatki powstają lokalnie z ustawień, więc przeglądarka nie pobiera gotowego zestawu 81 wariantów GLB.

Uruchom `node tests/engine-kit.mjs`, żeby sprawdzić eksport 770 kombinacji. [Test przeglądarkowy](web.md) obejmuje edycję, import i eksport, odrzucenie uszkodzonych danych, próbę, ponowne otwarcie rewizji i odświeżenie offline.
