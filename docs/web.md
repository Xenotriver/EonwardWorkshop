# Workshop w przeglądarce

Po włączeniu GitHub Pages otwórz [Workshop Web](https://xenotriver.github.io/EonwardWorkshop/). Przy pierwszym starcie zaczekaj na **WEB · OFFLINE**. Po pobraniu plików możesz otworzyć ten sam adres bez internetu, dopóki przeglądarka przechowuje kopię strony. Żeby wczytać aktualizację, zamknij wszystkie karty Workshop i ponownie otwórz stronę online.

## Projekt i kopie

Obliczenia wykonuje lokalnie .NET 8 w Web Workerze. Workshop zapisuje projekt i poprzednią wersję w IndexedDB. Aplikacja nie wysyła projektu na GitHub. Zapis jest przypisany do przeglądarki, profilu i adresu strony. Inne strony z tej samej domeny `xenotriver.github.io` mogą uzyskać dostęp do danych tej domeny.

- **Ustawienia → Pobierz projekt** zapisuje `project.json`. Pobierz kopię przed zmianą urządzenia lub usunięciem danych witryny. W trybie prywatnym zapis może zniknąć po zamknięciu okna.
- **Ustawienia → Wczytaj project.json** zastępuje bieżący projekt po sprawdzeniu pliku. Z wersji desktopowej wybierz plik z katalogu Workspace.
- **Przywróć kopię** wraca o jeden zapis. Przy konflikcie między kartami odśwież starszą kartę.

## Włączenie GitHub Pages

Gałąź `gh-pages` zawiera gotową stronę i ma historię niezależną od `main`. Publikacja udostępnia każdemu interfejs, pliki JS i skompilowany kod WebAssembly. Repozytorium pozostaje prywatne. Na koncie osobistym Pages z prywatnego repozytorium [wymaga GitHub Pro](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

1. W [Settings → Pages](https://github.com/Xenotriver/EonwardWorkshop/settings/pages) znajdź **Build and deployment**.
2. Wybierz **Deploy from a branch**, gałąź **gh-pages**, katalog **/ (root)** i **Save**.
3. Po zakończeniu wdrożenia w **Actions** otwórz **Visit site**. Sprawdź pierwsze uruchomienie i odświeżenie offline.

## Budowanie i sprawdzanie

W katalogu głównym repozytorium uruchom poniższe polecenia z Pythonem 3 i SDK wskazanym w [web/global.json](../web/global.json).

```sh
python3 web/publish.py
python3 -m http.server 4137 --bind 127.0.0.1 --directory out/pages
```

W drugim terminalu uruchom test w Chromium. Wymaga Node.js i pakietu `playwright-core`. Jeśli Chromium jest poza `/usr/bin/chromium`, ustaw `BROWSER_PATH`.

```sh
node tests/web.mjs http://127.0.0.1:4137/
```

### Porównanie silników z grą

Opcjonalny drugi argument to plik wyników z niezależnej kompilacji [modelu Sim gry](verification.md#pochodzenie-modelu). Dla repozytorium SpaceProgramManager w sąsiednim katalogu uruchom w katalogu Workshop

```sh
dotnet build tests/reference/Reference.csproj -p:GameSim="$(realpath ../SpaceProgramManager/Sim)"
dotnet tests/reference/bin/Debug/net8.0/Reference.dll > out/reference.json
node tests/web.mjs http://127.0.0.1:4137/ out/reference.json
```

Po odłączeniu sieci test uruchamia w WebAssembly wszystkie presety i porównuje osiągi, próbki, rodzaj i czas zdarzenia z wynikami gry. Dla liczb dopuszcza różnicę do `1e-12 × max(1, |wartość odniesienia|)` z uwagi na zaokrąglenia w różnych środowiskach. Plik odniesienia pozostaje poza katalogiem publikacji `out/pages`.

## Aktualizacja strony

Scalenie zmian w `main` nie aktualizuje strony. Po zbudowaniu i sprawdzeniu wersji użyj świeżej kopii gałęzi publikacyjnej. Poniższe polecenia dla Linuksa zastępują jej zawartość plikami z `out/pages`. Sprawdź listę zmian przed wysłaniem. Plik `.nojekyll` pozwala GitHubowi udostępniać katalog `_framework`.

```sh
site=$(mktemp -d) || exit 1
git clone --branch gh-pages --single-branch "$(git remote get-url origin)" "$site" || exit 1
git -C "$site" rm -qr -- . || exit 1
cp -R out/pages/. "$site/" || exit 1
git -C "$site" add -f .
git -C "$site" diff --cached --stat
```

Po sprawdzeniu, że w kopii są tylko pliki strony, wyślij aktualizację.

```sh
git -C "$site" commit -m "Aktualizacja Workshop Web"
git -C "$site" push origin gh-pages
```
