# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projekt

„Circuitus EUR“: 3D-Rennspiel (three.js, kein Build-Schritt, kein Framework) durch das reale römische Viertel EUR (Roma) im Rom-Look, per Bluetooth-Ergometer (FTMS / Cycling Power) steuerbar. Eigenständiges Projekt, aufgebaut nach dem Muster der Donauinsel-Simulation (Code kopiert, nicht verlinkt). Sprache der UI und Kommentare: Deutsch. Siehe `README.md` für Steuerung und Spielinhalte.

## Starten

- `./start.sh` startet `python3 -m http.server 8124` und öffnet http://localhost:8124 (Chrome/Edge; Web Bluetooth braucht localhost/https). Port 5000 meiden (macOS AirPlay).
- Es gibt keine Tests, keinen Linter, keinen Bundler. Änderungen an `*.js`/`index.html` einfach neu laden (Cmd+Shift+R). Der Python-Server cached aggressiv: Bei Änderungen an einem Skript die Version im `<script src="x.js?v=N">` in `index.html` erhöhen.
- Debug-URL: `?auto` startet direkt ohne Menü; `&z=0.3` bei 30 % der Strecke; `&free` freie Kamera; `&stage=full|lap|sprint`; `&place=Nuvola&pv=30,40,1500`.
- Headless-Screenshots (Software-GL, ~1 min je Bild): Chrome mit `--headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --virtual-time-budget=80000 --screenshot=…`; Aufnahmen nacheinander, nicht parallel (parallel lädt der Server Skripte teils nicht → „eurZones is not defined“).

## Datenpipeline (einmalig, offline → `scene.json` + `scene.bin`)

Das Spiel lädt zur Laufzeit nur `scene.json` (Metadaten, Raster, Manifest) und `scene.bin` (Rohdaten: Höhen, Klassen, Gebäude, Straßen, Brücken, Strecke). Fehlen sie, bleibt der Start-Knopf deaktiviert („Fehler beim Laden …“).

```
cd data
python3 fetch_dem.py        # Terrarium-Höhenkacheln z15 -> tiles/ + tiles/list.txt
python3 fetch_osm_api.py    # OSM-API /map?bbox -> tiles_osm/t*.json + osm_water.json (Overpass-JSON-Format, inkl. Multipolygon-Relationen)
python3 process.py          # -> ../scene.json, ../scene.bin (numpy, scipy, Pillow); schreibt data/scene_preview.png
```

- `fetch_osm.py` (Overpass) holt nur Ways und keine Relationen; overpass-api.de sperrte die IP, andere Spiegel waren ausgefallen → `fetch_osm_api.py` ist der erprobte Weg. **Relationen sind wichtig**: viele Großbauten in EUR (u. a. das Colosseo Quadrato = „Palazzo della Civiltà del Lavoro“) sind `type=multipolygon` mit `building=*`; `process.py` assembliert deren äußere Ringe (`assemble`) zu Gebäuden, Flächen (Park, Wasser).
- `process.py` arbeitet in einem **ungedrehten** Koordinatensystem (X = Ost, Z = Süd, Norden = −Z; `axis=[0,1]`), 8-m-Zellen, Spielbereich = Rechteck `LAT_MIN…LAT_MAX`/`LON_MIN…LON_MAX` (+16 m Rand), Klasse 255 = außerhalb, **Klasse 9 = Zellen unter Gebäuden** (keine Bäume/Standorte). Schritte: Landklassen aus OSM-Polygonen → Gelände/Wasserspiegel aus DEM (Wasserspiegel nur nahe Wasser, sonst tief angesetzt) → Rundstrecke (`WAYPOINTS`, Dijkstra von Wegpunkt zu Wegpunkt, bereits befahrene Kanten teurer, geschlossen geglättet, `LAPS` Wiederholungen) → Strecke ins Gelände einbrennen → Straßen/Brückenketten.
- `process.py` schreibt zusätzlich `scene_data.js` (Base64 der Rohdaten) als Rückgriff für `file://` (`loadData` nutzt es, wenn `location.protocol==='file:'`). Höhen werden als `H·100` (uint16, `hoff=0`) gespeichert – nicht „H−100“: das war der Donauinsel-Wert und flachte EUR (< 100 m) komplett ab.
- `scene.json`: `lapLen`/`laps`/`routeLen` (Rundenlänge in m), `waypoints`, `waterLevel` (= y = 0, Median der Wasserzellen, derzeit der Tiber-Spiegel ≈ 7,7 m; der Laghetto liegt höher).
- Geo-Umrechnung (in `process.py`, `eur_models.js`, `night_sky.js`): `LAT0,LON0=41.83,12.47`, `KX=111320·cos(LAT0)`, `KY=110574`; Szene: x = Ost, z = −(lat−LAT0)·KY. Y = Höhe relativ zu `SC.waterLevel`.

## Laufzeit-Architektur

- `index.html` (~1500 Zeilen, ein großes Inline-Script) enthält das Kernspiel: Renderer/Szene, prozedurale Canvas-Texturen (`TEX`), `loadData`/`buildWorld` (Terrain, Strecke, Straßen, Gebäude, Brücken, Bäume, römische Bauten, Orte), Fahrer-Physik (80 kg, CdA 0,32; Watt → Geschwindigkeit), KI-Gegner, HUD, Kamera-Modi (0/1 Verfolger, 2 frei per OrbitControls) und Ergometer-Bluetooth. Globale Zustände (`SC`, `DT`, `world`, `camMode`, `fly`, `follow`, `state`) werden von den Zusatzskripten genutzt.
- Zusatzskripte (klassische `<script>` mit Zugriff auf die globalen const/let aus `index.html`):
  - `eur_models.js`: Wahrzeichen als prozedurale Modelle an echten Koordinaten (Tabelle `LM`: Name, Lat, Lon, Drehung in Grad aus der OSM-Gebäudeachse, Radius, Builder, Ansicht, Höhe). `buildEur()` wird in `buildWorld()` aufgerufen; `eurZones()` blendet überlagernde OSM-Gebäude in `buildBuildings()` aus (Abstand Zentrum < r); `EURLM` füttert die Orte-Liste und `shows.js`. Jede Stätte bekommt einen Fundament-Sockel (kein Spalt am Hang). Neue Wahrzeichen: Builder schreiben, Eintrag in `LM`.
  - `night_sky.js`: Nachtmodus (`setNight`, Taste N): Sternkatalog, NASA-Sternkarte, Galaxien, Mond mit Ephemeride für Rom (LAT 41,83 / LON 12,47, Zeitzone Europe/Rome); hängt als Kind an `sky`. Daten in `assets/`. Bei `file://` sind `fetch` und Bild-Texturen gesperrt: `init()` lädt dann `night_data.js` (Base64-Kopie von Sternkatalog, Sternbildern und den fünf Bildern aus `assets/`, ~2,2 MB). **Ändert sich etwas in `assets/`, `night_data.js` neu erzeugen** mit `python3 data/make_night_data.py`, sonst weicht `file://` vom Server ab. Schlägt `init()` fehl, springt Nacht zurück auf Tag (Fehler in der Konsole „Nachthimmel: …“). Bei Änderungen `?v=N` von `night_sky.js` erhöhen.
  - `rocket.js`: Falcon 9 (70 m) neben dem „Fungo“; Rampe über den `LM`-Eintrag in `eur_models.js`, Standort steht auch in `buildTrees` (Rampe baumfrei). Start, sobald der Fahrer nahe ist; währenddessen `window.EURCUT` = true (`updateCamera` pausiert), danach vorige Ansicht. Test: `?rocket` (kurz vor den Auslösepunkt), `?rocket&rt=12` (direkt zu T+12 s).
  - `panels.js`: Panels verschiebbar/minimierbar (localStorage-Schlüssel `eur.panel.*`).
  - `shows.js`: Feuerwerk am Colosseo Quadrato, Lasershow an der Nuvola (Achse = Gebäudeachse, `span` 85 m); Spiegelung nur über Wasserzellen (`CLS===2`); nur nachts, < 5 km.
  - `bikelights.js` (Fahrradlichter), `aura.js` (rote Aura über dem eigenen Fahrer `me`), `roadrunner.js` (Wegekuckuck läuft schräg hinter `me`, prozedural), `music.js` (Tarantella, reine WebAudio-Synthese: Notentabelle `BARS` → `NOTES`; 16 Takte 6/8 als Schleife, `BEAT` 0,3 s je Viertel; Klarinette = Melodie, Klavier = Begleitung).
- Lade-Reihenfolge in `index.html`: three → OrbitControls → i18n → `eur_models.js` → Hauptscript → `night_sky.js` → `music.js` → `shows.js` → `bikelights.js` → `aura.js` → `panels.js`.
- Konventionen im Hauptscript: Höhe über `hAt(x,z)`, Streckenposition über `tf(s)` (Punkt + Tangente + Steigung, Abstand `TS=3 m`), nächste Streckenstelle über `nearTrack`/`distTrack` (Hash `TH`). Brückendecks werden in `buildBridges` so angehoben, dass sie die Strecke mit ≥ 6,5 m Abstand überqueren (Überführungen wirken dadurch als hohe Bogenbrücken). Freie Kamera: `updateCamera` hält die Kamera ≥ 2,5 m über Boden/Wasser; Klick auf die Welt fliegt dorthin (`fly`).
- **Stufen/Runden:** `stageRange(v)`: `full` = alle `SC.laps` Runden, `lap` = eine Runde (`SC.lapLen`), `sprint` = 5 km. `buildArches` setzt Bögen an Start, jede Rundengrenze und Ziel. Die Strecke wird in `process.py` als `LAPS`-fache Wiederholung der geschlossenen Runde (+ 2 Punkte Auslauf) gespeichert.
- Fernsicht: In der freien Kamera ist `camera.far=14000` und `sky.scale=8`, sonst `far=1800`; Himmelsobjekte liegen als Kinder von `sky`.
- **Rangliste:** `orderUpdate()` (aus dem HUD-Takt, Tabelle `#vOrder`): Leistung (du: gemessen; KI: aus Tempo und Steigung mit `pOf()` geschätzt), FTP (du: Vorgabeleistung `simPower`; KI: Grundleistung), Zeit- und Streckenabstand zu dir aus den Spuren `e.tr` = `[Rennzeit, Strecke]`.
- **Ergometer-Regeln** (`getPower`, `update`): verbunden = nur echte Werte (ohne Daten > 3 s: 0 W), Start erst ab 15 W; `simPower` ist die Vorgabeleistung: die Mitfahrer fahren mit `simPower·e.pf` (`AI_PF`) → bei Einhaltung der Vorgabe Platz 3–4. Trittfrequenz-Regelung `easeG` (< 60 U/min senken bis ≥ 65, > 95 erhöhen bis ≤ 90, max. +8 %). Gewicht `MASS` gilt für alle.
- **Widerstand am Gerät:** `resTarget`/`sendLevel` (FTMS 0x04, Stufe×10) statt Steigungs-Simulation (FITSHOW kann nur Zielwiderstand/Zielleistung, Stufen 1–24). Sollwert ist die **gemeldete** Stufe (`ergo.res`): eben 11, +6 % → 14, −3 % → 8; gesendet wird Soll + gelernter Versatz (`ergo.off`); Bereich `RES_MIN`/`RES_MAX` (Standard 8–14, localStorage `eur.res`), max. 1 Stufe je 1,5 s.
- **Culling:** Instanzierte Meshes liegen in Abschnitten (`instChunk`, `CHROWS`=96 Zeilen ≈ 770 m) in `chunksVis`; die Schleife blendet Abschnitte außerhalb des Abstands oder des Kamera-Frustums aus und lässt nur Abschnitte nahe der Schattenbox Schatten werfen.
- **Bäume:** OSM-Bäume + Wald (Klasse 1) + einzelne Pinien auf Grün- (Klasse 0, 16 %/Zelle) und Stadtflächen (Klasse 5, 3,5 %) + Zypressenallee entlang der Strecke.
- Service Worker: bei Änderungen `CACHE` in `sw.js` hochzählen (das Handy braucht danach zwei Neuladevorgänge).
- **Mehrsprachigkeit:** `i18n.js` (de/en/it/ru/la/grc/ja/zh/sa/gsw): Schlüssel = deutscher Text. Statische Texte per Textknoten-Abgleich (`apply()`), Blöcke mit Markup über `data-i="#name"`, dynamische Texte über `t('Text {0}', wert)`, Dezimaltrenner `DEC()`. Neue UI-Texte in `D.en`/`D.it`/`D.ru`/`D.la`/`D.grc`/`D.ja`/`D.zh`/`D.sa`/`D.gsw` eintragen; per JS gesetzte UI-Texte danach mit `I18N.apply()` übersetzen lassen; `I18N.hooks` für Neuaufbau nach Sprachwechsel. Flaggen = `#lang`. Ortsnamen (Wahrzeichen) sind nicht übersetzt.
