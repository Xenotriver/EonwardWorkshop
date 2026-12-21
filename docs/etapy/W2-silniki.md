# W2: Zbudować edytor silników, bibliotekę presetów i hamownię z testami granic modelu

W podróży zapisuję presety z lat 1946–1969. Klonuję jeden silnik, zmieniam wybraną średnicę aż do 10 m i widzę, od którego momentu wynik wychodzi poza zakres modelu. Po próbie mogę odtworzyć wszystkie wejścia.

## Zależności

- **Do odbioru** [W1 (#2)](https://github.com/Xenotriver/EonwardWorkshop/issues/2)
- **Dalsze prace** [W4 (#5)](https://github.com/Xenotriver/EonwardWorkshop/issues/5)

Punkt odniesienia dla zakresów wejść to [audyt projektanta Eonward](https://github.com/Xenotriver/SpaceProgramManager/blob/main/docs/architecture.md#hardware-designer-input-audit-m7c12) i [opis prób porównawczych](https://github.com/Xenotriver/SpaceProgramManager/blob/main/docs/hardware-calibration.md). Sprawdzić ponownie przy wyborze wersji Sim.

## Zakres

- [ ] **W2.1 · Powiązanie z grą** — Sprawdzić `EngineDesign`, `EngineEvaluator`, `EngineTestRunner` i katalogi `Sim.Hardware`. Zapisać użyty commit, obsługiwane typy i mapowanie pól. Dla wspólnego zakresu korzystać z tych samych obliczeń przez adapter. Ujawnić różnice między wejściem UI, normalizacją, zakresem walidacji i zakresem kalibracji.

- [ ] **W2.2 · Biblioteka** — Dodać tworzenie, klonowanie, wyszukiwanie po roku, rodzinie i profilu, wersjonowanie oraz porównanie dwóch rewizji. Rozdzielić tryb projektowania od zapisu historycznej specyfikacji. Oznaczać parametry źródłowe, oszacowane i obliczone, wraz z odniesieniem do źródła i warunkami pomiaru. Nie podstawiać zera za brak danych.

- [ ] **W2.3 · Edycja** — Połączyć typ napędu, paliwo, zasilanie, geometrię i krzywą pracy z aktywnym profilem. Umożliwić dokładny wpis liczby obok suwaka. Na przekroju 2D rozróżnić średnicę komory, gardzieli, wylotu i gabaryt zewnętrzny. Pokazać, które niezależne parametry pozostają stałe.

- [ ] **W2.4 · Hamownia** — Dodać wybór warunków próby, ziarna i czasu, podgląd ciągu, przepływu, impulsu właściwego, ograniczeń i zdarzeń w zakresie dostępnym dla danego modelu. Zapisywać wejścia, zastosowane wartości, wersję modelu i wynik. Pokazać różnicę względem presetu odniesienia.

- [ ] **W2.5 · Eksperyment poza zakresem** — Oddzielić tryb zgodny z grą od eksperymentalnego. Przyjąć 10 m w polu wskazanym przez użytkownika, zachować wartość źródłową i nigdy nie przeliczać po cichu na limit suwaka. Jeśli adapter obcina parametr, wskazać to przed oceną. Oznaczyć ekstrapolację albo podać przyczynę braku wyniku. Nie utożsamiać granicy programu z granicą fizyczną.

- [ ] **W2.6 · Seria prób** — Dla wybranego parametru ustawić zakres, krok lub listę punktów. Nanieść na wykres pierwsze ostrzeżenie, utratę poprawności i przerwy w danych. Dodać anulowanie, eksport wyników jako CSV/JSON oraz odtworzenie serii w CLI bez klikania.

- [ ] **W2.7 · Przekazanie do magazynu** — Umożliwić zapis szkicu, wydanie rewizji, eksport definicji oraz Produkuj × X przez W1. Wyniki eksperymentalne pozostają dostępne lokalnie. Pochodzenie, niezgodność i brak wymaganych parametrów muszą przechodzić do walidacji rakiety i eksportu.

## Poza zakresem

Zmiana limitów w Eonward, budowa nowego solvera przepływów, gwarancja realizmu poza kalibracją i gotowy katalog wszystkich konstrukcji historycznych.

## Kryteria ukończenia

- [ ] Zbudować offline dwa presety dla różnych lat, porównać je i wygenerować partię 5 silników z jednej rewizji. Po zmianie projektu partia nadal wskazuje oryginał.

- [ ] Porównać przykład ciekły i stały z wybraną wersją Sim na tych samych danych i ziarnie. W raporcie umieścić tolerancje, źródła i różnice. Oddzielnie pokazać odchylenie od wartości historycznej.

- [ ] Zbadać wylot dyszy tuż poniżej limitu, na limicie, tuż powyżej i przy 10 m. Powtórzyć dla komory. Wynik zawiera żądaną geometrię, faktycznie ocenioną wartość lub powód odmowy i pierwszą regułę, która zadziałała.

- [ ] Zero, wartość ujemna, niespójna geometria i błąd numeryczny nie zamykają aplikacji ani nie tworzą poprawnego punktu na wykresie. Kolejne prawidłowe próby nadal działają.

- [ ] Przenieść serię między systemami. GUI i CLI odtwarzają te same statusy i zgodne liczby w opisanej tolerancji.

---

[Plan i zależności](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md) · [Wspólne wymagania odbioru](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/roadmap.md#wspolne-wymagania) · [Specyfikacja offline](https://github.com/Xenotriver/EonwardWorkshop/blob/main/docs/etapy/W2-silniki.md)
