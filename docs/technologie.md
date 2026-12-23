# Technologie · Workshop 0.7.0

## Próba dwóch ścieżek do turbopomp

1. Otwórz **Technologie → Przykład**. Wybierz **A · 1946** i kliknij **Turbopompy**. Metalurgia jest zbadana. W pierwszej ścieżce brakuje mechaniki płynów, w drugiej napędu licencyjnego.
2. W **Profil W1** zaznacz mechanikę płynów. Turbopompy stają się dostępne do rozpoczęcia. Zdejmij oba zaznaczenia i zaznacz napęd licencyjny. To alternatywna droga. Gwiazdka oznacza ręczne ukończenie mimo niespełnionych warunków, w tym przypadku roku 1955.
3. Kliknij **Porównaj**. Sprawdź część „Korekcja orbity”, produkcję tlenu i zakres ciśnienia komory. Wybierz **B · 1969 → Profil W1 → Zapisz i aktywuj profil**. Nowy profil jest dostępny bez restartu. W kolonii można wybrać go dla kopii heksu w **EDIT → Scena**.
4. Przeciągnij kropkę z turbopomp do napędu licencyjnego. Powstaje cykl z dostępnym wejściem przez A i B. W edycji turbopomp usuń ścieżkę A, B. Zostanie zamknięty cykl C ↔ D. Otwórz diagnostykę i użyj **Cofnij**.
5. Otwórz **Edycja → Usuń zaznaczone**. Sprawdź listę projektów oraz zależności. Po zatwierdzeniu brakujące ID pozostają w warunkach do naprawy. Cofnięcie przywraca węzeł, połączenia i zaznaczenia badań w obu profilach.

![Graf i warunki](research.png)

## Sterowanie i zapis

- Przeciągnij kartę, aby ją przenieść. Ctrl lub Cmd z kliknięciem zmienia zaznaczenie wielu kart. Przeciągnięcie kropki do karty dopisuje warunek do jej pierwszej ścieżki AND. Shift tworzy osobną ścieżkę OR. Na karcie **Edycja** można zmienić dowolną ścieżkę, wpisując ID po przecinku.
- Przesuwaj tło, użyj kółka do powiększenia lub kliknij minimapę. Przycisk z procentem dopasowuje widok. Wyszukiwarka obejmuje ID, nazwę i grupę. Enter przechodzi do pierwszego wyniku.
- **Zapisz szkic** lub Ctrl+S zapisuje bieżący graf z obiema kopiami profilu, również przy błędach logiki. Historia cofania działa w bieżącej karcie. Import w GUI trafia do szkicu w pamięci. Zapisz go przed zamknięciem. [Polecenia CLI](cli.md) pozwalają odtworzyć tę samą próbę.

## Interpretacja

Graf ma do 256 badań. Węzły mają trwałe ID. Położenie i grupa są w osobnej tablicy `layout`. Wymagania są alternatywą ścieżek AND, np. `[["A","B"],["C"]]`. Pusta lista oznacza brak poprzedników. Niezależnie obowiązują rok, kredyty, metal, ID prób i budynków. Dostępne zasoby, próby i budynki deklaruje się w scenariuszu. Nie są pobierane z magazynu. Czas badania jest informacyjny. Ukończenia ustawia użytkownik.

Analiza osiągalności zaczyna od badań bez poprzedników i iteracyjnie dodaje badania z co najmniej jedną osiągalną ścieżką. Cykl z osiągalnym wejściem daje ostrzeżenie. Cykle zamknięte i brakujące odwołania blokują eksport i tworzenie profilu. Ręczne ukończenia nie zmieniają tej klasyfikacji.

![Różnice między profilami](research-compare.png)

Efekty wskazują ID technologii W1, części ładunku, wariantu budynku, recepturę tlenu lub jeden z sześciu parametrów silnika. Wybór bazy W1 wczytuje jej rok i zaznacza węzły odpowiadające technologiom bazy. Technologie kontrolowane przez graf wynikają z ukończonych węzłów, pozostałe dziedziczy się z W1. Dostęp do części nadal wymaga również technologii przypisanej w jej katalogu. Zapisane wersje silników, ładunków i rakiet zachowują poprzedni profil. Kosztorys produkcji nowych części używa aktywnego profilu.

Zakresy są przecinane w jednostkach katalogu. Potem dodawane są przesunięcia końców w kolejności ID. Obowiązują granice modelu Sim i wymóg W1 powyżej 40 bar. Sprzeczne definicje są błędem także wtedy, gdy żadna z dwóch prób jeszcze ich nie aktywowała. W przykładzie A produkcja dopuszcza 1–40 bar. W B badanie D nadaje 1–65 bar, a E podnosi górną granicę o 15 bar i odblokowuje wysokie ciśnienie. Ostateczny zakres wynosi 1–80 bar. Hamownia nadal pozwala eksperymentować poza ograniczeniami produkcji.

## Wyniki prób

Sprawdzono samodzielny pakiet Linux x64 na Debianie 13, 3 vCPU AMD EPYC 9V45, .NET SDK 8.0.428, Chromium 156, widok 1366 × 768. Przykład ma 6 węzłów, 5 połączeń i 2 scenariusze. Dla D przy spełnionych warunkach zasobów i roku otrzymano zgodne wyniki w [CLI](../tests/research.mjs) i [GUI](../tests/research-ui.mjs).

| Ukończone | Można rozpocząć D |
| --- | --- |
| Brak | Nie |
| A | Nie |
| A i B | Tak |
| C | Tak |

Testy obejmują też migrację ze schematu 3, niepoprawny szkic, oba rodzaje cykli, sprzeczne zakresy, zmianę układu, podgląd usunięcia, cofanie, aktywację profilu i wymianę paczek. Wyniki liczbowe przykładu porównano dokładnie. Pozostaje odbiór na Windowsie i Lubuntu oraz wymiana projektu między tymi systemami.
