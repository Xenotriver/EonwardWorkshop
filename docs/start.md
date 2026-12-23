# Eonward Workshop 0.7.0

Samodzielna pracownia silników, ładunków, rakiet, budynków i kolonii dla Windows i Linuksa x64. Działa offline w ciemnym motywie. Wersję 0.7.0 uruchomiono na Debianie 13 z Chromium. Pozostają próby na Windowsie i Lubuntu.

Przed aktualizacją zachowaj kopię Workspace. Pierwszy zapis w 0.7.0 przenosi projekt z formatu 1, 2 lub 3 do formatu 4. Starsze wersje wymagają kopii sprzed aktualizacji.

W zakładce **Technologie** kliknij **Turbopompy**, porównaj warianty A i B, a potem otwórz **Profil W1**. **Zapisz szkic** zachowuje pracę nad grafem, a **Zapisz i aktywuj profil** tworzy nową wersję profilu do użycia w edytorach. [Instrukcja edytora badań](technologie.md).

W zakładce **Kolonia** wybierz **PLAY**. Postaw w jednym rzędzie elektrownię, tlenownię i magazyn w odstępach dwóch pól. Kliknij tlenownię, aby zobaczyć dostawców i odbiorców. [Instrukcja budowy i porównania wariantów](kolonia.md).

## Uruchamianie wydania przenośnego

1. Rozpakuj paczkę do katalogu z prawem zapisu. Na Windowsie otwórz **Workshop.exe**. Na Lubuntu otwórz terminal w katalogu paczki i wykonaj `chmod +x Workshop && ./Workshop`.
2. Program otwiera domyślną przeglądarkę. Jeśli to się nie uda, skopiuj adres `http://127.0.0.1:…` z okna programu. Zostaw to okno otwarte na czas pracy.
3. Zamknij aplikację przez ikonę ustawień w prawym górnym rogu i **Zakończ Workshop** albo użyj Ctrl+C w konsoli po komunikacie „Zapisano lokalnie”. Przy normalnym starcie serwer wyłączy się też po 10 minutach bez kontaktu z kartą.

Nie jest potrzebna instalacja SDK, Godota, gry ani serwera. Wymagane są współczesna przeglądarka, system x86-64 oraz na Linuksie typowe biblioteki systemowe .NET 8 (glibc, ICU, OpenSSL, libstdc++, zlib) i środowisko graficzne z obsługą otwierania adresów. Na partycji z opcją noexec skopiuj aplikację do katalogu domowego. Przy pierwszym uruchomieniu .NET rozpakuje składniki natywne w lokalnym katalogu użytkownika.

## Pierwszy Saturn V

1. Wybierz **Rakiety → Saturn V**. Program doda rewizje F-1, J-2 i trzy stopnie AS-506 z jednostką instrumentów oraz wolnym mocowaniem. Przy ponownym wyborze otworzy pierwotny projekt. Załadowanie przykładu nie wydaje zasobów.
2. Kliknij dolny stopień S-IC, zmień 5 silników na 4, później na 3. Obserwuj TWR, wyniki obu modeli i czas pracy. **Rozsuń** pokazuje napełnienie. Poniżej rysunku znajdziesz bilans, wykres Δv i zapotrzebowanie na części. **Warunki** pozwalają zmienić wymagany budżet i założenia W2.5.
3. W **Ładunkach** wybierz łączność i telewizję, kliknij **Generuj podzespoły**. W **Podzespołach** wymień antenę lub zaznacz **Stała** i przelicz resztę. Przycisk ze strzałką cofa ostatnią zmianę. **Złóż** przełącza na obrys transportowy. Dla próby samego udźwigu wybierz **Ładunek testowy**.
4. Kliknij **Zapisz rewizję** i wróć do **Rakiety → Ładunek**. Wybierz satelitę. Zmniejsz średnicę osłony i sprawdź diagnostykę. Aby ponownie wykorzystać stopień, użyj listy na dole panelu **Stopień**. Przełączanie zakładek zachowuje szkice W3/W4 w pamięci karty. Przed przeładowaniem lub zamknięciem zapisz je przez Ctrl+S.
5. **Produkuj** zapisuje zmieniony projekt i otwiera wycenę. Wybierz źródło silników i ładunku. „Wyłącznie magazyn” wymaga pełnego kompletu, „Magazyn + wyprodukuj braki” pobiera dostępne sztuki i dolicza brakujące, „Wyprodukuj komplet od zera” zostawia stan części bez zmian. Dla trzech Saturnów na początkowym budżecie użyj **Creative** i ostatniej opcji. Trzy pojazdy wymagają 15 F-1 i 18 J-2. Zapasy zużyte w montażu widnieją w kolumnie „W rakietach”.
6. **Eksport** zapisuje rewizję wraz z częściami, bez zapasów. Importuj przez przycisk ze strzałką w tej samej kategorii. **JSON** w panelu wyników pobiera sam raport do analizy.

Saturn V jest przykładem modelu gry. F-1 zastępują dwie wirtualne komory w jednym silniku Workshop. Wodorowa mieszanka J-2 jest lokalnym przybliżeniem. Udźwig dotyczy podanego budżetu idealnego Δv i TWR. Osiągnięcie orbity pozostaje niezweryfikowane.

## Pierwsze 5 minut z silnikami

- **Silniki** otwierają A-4 Model 39. Rok obok nazwy opisuje scenariusz. Edytuj metrykę ołówkiem. Profil 1969 domyślnie udostępnia wszystkie technologie. Wybierz inny profil lub utwórz własny w prawym górnym rogu.
- **Geometria** przyjmuje dokładne wartości w mm. W **Zasilaniu** ustaw architekturę i paliwo. Przejście między napędem ciekłym a stałym ładuje odpowiednią geometrię bazową. Najpierw zapisz interesujący wariant jako rewizję.
- **Próba** pozwala ustawić wysokość, przebieg ciągu, ziarno i czas obserwacji. Czas 0 obejmuje całe spalanie. Przycisk **Uruchom próbę** zapisuje wynik w historii hamowni. Wykres projektu przed próbą pokazuje nominalny przebieg, po próbie przebieg z wylosowanym zdarzeniem.
- **Hamownia → Średnica wylotu → Uruchom serię**. Porównaj tryby Eonward i LAB na liście `740; 2999; 3000; 3001; 5000; 10000`. Dla komory spróbuj `940; 1199; 1200; 1201; 5000; 10000`. W tabeli rozwiń status punktu. Wartości po normalizacji gry są widoczne nawet przy odmowie próby. Przerwa na wykresie oznacza brak wyniku.
- **Zapisz rewizję** (Ctrl+S) zachowuje wersję do porównania i produkcji. **Produkuj** poprosi o zapis, jeśli projekt się zmienił. Instant tworzy partię od razu. Simulation rozlicza dostawę po przewinięciu czasu. Creative pozwala testować poza ograniczeniami profilu i bez kosztów. W **Magazynie** najpierw zarezerwuj sztuki, potem je zamontuj.
- **Biblioteka → Moje rewizje** pozwala klonować, porównywać i eksportować silniki. W **Hamowni** można pobrać wyniki jako CSV albo pełną próbę jako JSON. Przeglądarka zapisuje pobrane pliki według własnych ustawień.

## Dwa modele na jednym silniku

1. Otwórz **Fizyka A/B**. Program od razu porówna aktualny szkic. W **Źródle danych** możesz wybrać **Przykład · 4 × 763 × 114 mm**, wcześniejszą próbę lub serię. Z Hamowni wybierz próbę z historii i **Porównaj W2.5**. Szkic pozostaje bez zmian.
2. Turkusowa linia przedstawia W2, pomarańczowa przerywana przedstawia W2.5. Pionowe kreski oznaczają pierwsze zdarzenia. Nad wykresem wybierz ciąg, ciśnienie lub impuls właściwy. Prognoza „Bez zdarzenia” dotyczy pełnego cyklu. Ustaw czas na 5 s i kliknij **Przelicz oba modele**, aby zobaczyć tylko początek tej samej próby. Wpisz 0, by wrócić do całości.
3. Wybierz **Seria · Spadek na wtrysku**. Zostaw przykładowe wartości, przelicz i wybierz **Bez zdarzenia** nad wykresem. Porównaj zmianę przy 3,8–3,9 bar. Dla średnic możesz przełączyć zakres na LAB. Krzyżyk oznacza odrzucony punkt. Rozwiń wiersz, aby zobaczyć wartości wejściowe i diagnostykę.
4. Zmień materiał, chłodzenie, wcześniejsze starty lub budżet zasilania w punktach i przelicz ponownie. Wpływają tylko na W2.5. Ziarno, zakres wejść i czas są wspólne. Wyniki są eksperymentalnymi regułami gry. Zwykła hamownia, koszty i magazyn korzystają z W2.
5. **Zapisz w historii** dodaje porównanie do listy źródeł w Fizyce A/B. Zapisany wynik otwiera się bez ponownego losowania. JSON zawiera oba wyniki i wejścia. CSV zawiera próbki lub wiersze serii, a niezawodność jest tam ułamkiem od 0 do 1.

## Zapisy

Katalog `Workspace` obok plików wykonywalnych zawiera wspólny projekt. Zamknij program przed kopiowaniem katalogu między urządzeniami. Plik `project.json` zawiera szkic, profile, rewizje, próby i magazyn. Poprzedni zapis to `project.json.bak`. Przywracanie w ustawieniach zachowuje zastąpiony plik z rozszerzeniem `.broken`. Nieznany schemat wymaga zgodnej wersji aplikacji. Skalowanie UI jest osobną preferencją w `view.local`.

Przed zmianą komputera sprawdź komunikat „Zapisano lokalnie”. Szkic jest jeden na pracownię. Otwieranie wcześniejszej rewizji lub danych próby daje możliwość zachowania bieżącego szkicu. Rozpocznij osobną pracownię przez `Workshop.exe serve --workspace "D:\Projekty\Próby 1946"` lub `./Workshop serve --workspace "$HOME/Próby 1946"`. Zapis między systemami przenosi się przez skopiowanie tego katalogu.

## Granice wersji

- Kalkulator korzysta z Sim.Hardware. LAB rozszerza tylko maksymalną średnicę komory ciekłej i wylotu do 20 000 mm. To eksperyment matematyczny z modelem gry. Wskazanie osiągów nie potwierdza wykonalności silnika. Opisy flag Sim mogą być po angielsku.
- Rysunek jest schematem jednej komory. Wymiar MAX Ø oznacza największą z nominalnych średnic korpusu lub wylotu bez przewodów, osprzętu i rozmieszczenia klastra. Dane historyczne są osobną warstwą porównania, a wartości modelu wynikają z geometrii i warunków próby.
- Profile 1946 i 1969 to zestawy testowe. Ceny bazowych presetów pochodzą z gry. Koszty zmienionych konstrukcji, zakłady, jakość i część wymagań technologicznych są uproszczeniami Workshop.
- Paczka JSON przechowuje definicję dla Workshop. Import definicji bezpośrednio do gry jest zaplanowany w W10.
