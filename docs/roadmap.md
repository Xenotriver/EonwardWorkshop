# Plan Eonward Workshop

[Strona projektu](../README.md) · [Zadania na GitHubie](https://github.com/Xenotriver/EonwardWorkshop/issues)

Każdy etap ma osobną specyfikację do pracy bez sieci. Numery W oznaczają zakresy prac. Strzałka na diagramie wskazuje, co jest potrzebne do odbioru następnego etapu. Nie trzeba kończyć projektu rakiet, żeby zacząć projektować menu kolonii.

| Plan offline | Rezultat | Wymaga | Issue |
| --- | --- | --- | --- |
| [W0](etapy/W0-fundament.md) | Fundament, ciemny interfejs i CLI | — | [#1](https://github.com/Xenotriver/EonwardWorkshop/issues/1) |
| [W1](etapy/W1-profile-magazyn.md) | Profile technologiczne i produkcja | W0 | [#2](https://github.com/Xenotriver/EonwardWorkshop/issues/2) |
| [W2](etapy/W2-silniki.md) | Silniki, presety i eksperymenty | W1 | [#3](https://github.com/Xenotriver/EonwardWorkshop/issues/3) |
| [W2.5](etapy/W2.5-fizyka.md) | Porównanie dwóch modeli fizyki w Workshop | W2 | [#12–#16](https://github.com/Xenotriver/EonwardWorkshop/issues?q=is%3Aissue%20W2.5) |
| [W3](etapy/W3-ladunki.md) | Satelity i ładunki | W1 | [#4](https://github.com/Xenotriver/EonwardWorkshop/issues/4) |
| [W4](etapy/W4-rakiety.md) | Rakiety, test Saturna V i porównanie W2 z W2.5 | W2, W2.5, W3 | [#5](https://github.com/Xenotriver/EonwardWorkshop/issues/5) |
| [W5](etapy/W5-budynki.md) | Budynki i warianty środowiskowe | W1 | [#6](https://github.com/Xenotriver/EonwardWorkshop/issues/6) |
| [W6](etapy/W6-kolonia.md) | Menu kolonii i kompleksy | W5 | [#7](https://github.com/Xenotriver/EonwardWorkshop/issues/7) |
| [W7](etapy/W7-graf-technologii.md) | Graf technologii | W1 | [#8](https://github.com/Xenotriver/EonwardWorkshop/issues/8) |
| [W8](etapy/W8-stacje-laziki.md) | Stacje i łaziki | W3, W5 | [#9](https://github.com/Xenotriver/EonwardWorkshop/issues/9) |
| [W9](etapy/W9-infrastruktura.md) | Transport, sieci i GSE | W6 | [#10](https://github.com/Xenotriver/EonwardWorkshop/issues/10) |
| [W10](etapy/W10-integracja.md) | Integracja z Eonward | W4, W7, W8, W9 | [#11](https://github.com/Xenotriver/EonwardWorkshop/issues/11) |

[Rozpiska prac W3 i W4](etapy/W3-W4-zadania.md) obejmuje także porównanie obu modeli dla kompletnej rakiety.

## Zależności

```mermaid
flowchart TD
    W0["W0 · Projekt i CLI"]
    W1["W1 · Profile i magazyn"]
    W2["W2 · Silniki"]
    W3["W3 · Ładunki"]
    W4["W4 · Rakiety"]
    W5["W5 · Budynki"]
    W6["W6 · Kolonia"]
    W7["W7 · Technologie"]
    W8["W8 · Stacje i łaziki"]
    W9["W9 · Infrastruktura"]
    W10["W10 · Integracja z grą"]
    W0 --> W1
    W1 --> W2
    W2 --> W25["W2.5 · Fizyka A/B"]
    W1 --> W3
    W2 --> W4
    W25 --> W4
    W3 --> W4
    W1 --> W5
    W5 --> W6
    W1 --> W7
    W3 --> W8
    W5 --> W8
    W6 --> W9
    W4 --> W10
    W7 --> W10
    W8 --> W10
    W9 --> W10
```

## Kolejność prób

1. **Laptop w podróży · W0 → W1 → W2.** Uruchom aplikację bez sieci. Skopiuj preset historyczny, zmień rok i profil. Porównaj oryginał z wariantem o średnicy 10 m. Zamknij aplikację, wróć do zapisanej serii na drugim systemie i odtwórz ją z CLI.
2. **Menu kolonii · W1 → W5 → W6.** Zbuduj ten sam zakład w dwóch wariantach menu. Porównaj liczbę czynności, błędne próby i czytelność przyczyn przestoju. Zapisz heks jako kompleks i przetestuj awarię po ponownym wstawieniu.
3. **Automatyzacja · W2 + W3 → W4.** Wygeneruj Saturna V bez ładunku, zapisz trzy egzemplarze w magazynie, następnie przymierz własnego satelitę. Skrypt ma odtworzyć konstrukcję bez automatyzacji kliknięć.
4. **Rozbudowa biblioteki · W7, W8, W9.** Zastąp ręczny dobór technologii grafem, opracuj moduły i pojazdy, połącz kompleksy. Każda z tych prac może ruszyć po spełnieniu zależności z tabeli.
5. **Wymiana zawartości · W10.** Najpierw porównaj jeden silnik z grą. Pełny odbiór obejmuje wszystkie rodzaje danych. Do tego czasu odróżniaj działający eksport Workshop od zweryfikowanego importu do konkretnej wersji gry.

## Model danych

| Pojęcie | Co zachowujemy | Przykład |
| --- | --- | --- |
| Projekt | Stałe ID i historię zmian | Rodzina silników |
| Rewizja | Wydaną definicję i wersje zależności | Silnik w rewizji A |
| Konfiguracja | Rozmieszczenie i liczebność wskazanych rewizji | Stopień z pięcioma silnikami |
| Egzemplarz lub partia | Stan, pochodzenie, jakość i rezerwacje | 15 sztuk, w tym 5 zamontowanych |
| Scenariusz | Warunki, profil, zasoby, stan początkowy i ziarno | Dwa warianty tego samego heksu |
| Próba | Żądane i użyte wartości, wersję modelu i raport | Seria zmian średnicy wylotu |
| Paczka | Manifest i domknięty zbiór definicji | Rakieta ze stopniami i silnikami |

Projekt można przygotować przy pustym magazynie. Dopiero produkcja i montaż egzemplarzy zmieniają jego stan. Wydanie nowej rewizji nie przepisuje istniejących konfiguracji. Eksport definicji nie przyznaje darmowych egzemplarzy w grze.

## Jak odczytać wynik eksperymentu

| Stan | Co pokazać użytkownikowi |
| --- | --- |
| W zakresie | Wynik, warunki, jednostki i użyty model |
| Poza kalibracją | Ostrzeżenie o ekstrapolacji i zakres odniesienia, o ile istnieje |
| Wartość zmieniona przez model | Obie wartości, przyczynę i informację, czego dotyczy wynik |
| Brak wyniku | Brakujące dane, sprzeczność, błąd numeryczny lub ograniczenie modelu |
| Blokada w grze | Osobną informację o technologii, profilu lub obsłudze formatu |

Próba 10 m pozostaje dostępna w bibliotece nawet wtedy, gdy gra jej nie obsługuje. Użytkownik musi móc odróżnić ograniczenie suwaka, zakres wzoru, awarię obliczeń i ograniczenie wynikające z rozgrywki. Wykres nie prowadzi ciągłej linii przez brakujące punkty.

<a id="wspolne-wymagania"></a>

## Wspólne wymagania odbioru

- [ ] Funkcje danego etapu działają bez połączenia z siecią. Raport odbioru podaje sprawdzone wersje Windowsa i Lubuntu, sprzęt, wersję aplikacji i rozmiar przykładu.
- [ ] Wszystkie widoki aplikacji, w tym wykresy, podgląd gracza, komunikaty i okna dialogowe Workshop, pozostają ciemne od startu niezależnie od ustawień systemu. Kolor nie jest jedynym nośnikiem znaczenia.
- [ ] Dla zmiany danych istnieje przykład poprawny i błędny. Test obejmuje zapis, powrót do projektu i przeniesienie katalogu. Nieudana operacja nie zostawia częściowych skutków.
- [ ] Te same wejścia w GUI i CLI dają zgodne reguły, wyniki, kody diagnostyczne i wskazania pól. Dla liczb podać tolerancję, dla generatorów wersję algorytmu, katalogu i ziarno.
- [ ] Dla zmiany UI załączyć widok z małego ekranu oraz opis scenariusza PLAY. Dla zmiany obliczeń załączyć przypadek referencyjny, warunki i ograniczenia interpretacji.
- [ ] Przed zamknięciem issue zamieścić wyniki prób i informacje o znanych ograniczeniach. Zmiany zakresu przenosić do specyfikacji offline. Stan realizacji śledzić na GitHubie.

## Założenia do sprawdzenia

Godot .NET z osobnym rdzeniem C# i widokami technicznymi 2D to kandydat do próby w W0. Wersja Lubuntu, parametry laptopa i docelowa rozdzielczość pozostają do potwierdzenia. Rozmiar 1366 × 768 jest punktem odniesienia do testu. Projekt nie wymaga uruchamiania całej kampanii ani połączenia z usługą zewnętrzną.

Punktem odniesienia są [architektura Eonward](https://github.com/Xenotriver/SpaceProgramManager/blob/main/docs/architecture.md) i [projekt Sim](https://github.com/Xenotriver/SpaceProgramManager/blob/main/Sim/Sim.csproj). Przed wykorzystaniem konkretnego modelu przypiąć jego wersję. W0–W9 pozostają w osobnym repozytorium. Zmiany w grze należą do przyszłej integracji W10.
