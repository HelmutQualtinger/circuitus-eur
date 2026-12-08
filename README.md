# Circuitus EUR

Ergometer-Simulation im römischen Viertel **EUR** (Esposizione Universale Roma): 3D-Rundstrecke im Rom-Look, per Bluetooth-Ergometer steuerbar. Eigenständiges Projekt nach dem Muster der „Donauinsel“-Simulation (three.js, kein Build-Schritt).

## Starten
`./start.sh` startet den lokalen Server (Port 8124), wartet bis er antwortet und öffnet dann den Browser → http://localhost:8124 (Chrome/Edge; Web Bluetooth braucht localhost/https). Beenden mit Strg+C.

## Strecke und Welt
- Rundstrecke von **7,3 km** (Standard: 2 Runden = 14,7 km; Etappen „Eine Runde“ und „Sprint 5 km“): Colosseo Quadrato → Obelisco Marconi → Palazzo dei Congressi → Nuvola → Laghetto → Palazzo dello Sport → Il Fungo → Westring → Basilica dei Santi Pietro e Paolo → zurück. Die Strecke folgt echten Straßen und Radwegen (OpenStreetMap), das Gelände kommt aus einem Höhenmodell (ca. 20–50 m ü. A.).
- Gebäude, Straßen, Parks, Wasserflächen (Laghetto, Tiber) und Bäume aus OpenStreetMap; Brücken und Überführungen als römische Bogenbrücken.
- **Wahrzeichen** als prozedurale Modelle an den echten Koordinaten: Colosseo Quadrato (Palazzo della Civiltà Italiana, 68 m, mit Inschrift und Dioskuren), Basilica dei Santi Pietro e Paolo, Obelisco Marconi, Roma Convention Center „La Nuvola“, Palazzo dei Congressi, Palazzo dello Sport (Nervi), „Il Fungo“ (Torre Piezometrica).
- Rom-Elemente: Pinien, Triumphbögen (Start, Runden, Ziel), Banner mit SPQR.

## Ergometer
- Bluetooth FTMS (Indoor Bike Data) oder Cycling Power; die gemessenen Watt treiben den Fahrer (Physik: Fahrer + Rad 80 kg einstellbar, CdA 0,32). Trittfrequenz und Puls werden angezeigt, falls vom Gerät geliefert.
- **Ist ein Ergometer verbunden, zählen nur seine Werte.** Kommen keine Daten (nicht treten), sind es 0 W und der Fahrer rollt aus. Das Rennen startet erst, wenn du trittst (ab 15 W), ohne Countdown.
- Der Regler „Simulierte Leistung“ gibt dann nur das Tempo der Mitfahrer vor (180 W = Grundtempo). Ohne Gerät treibt er deinen Fahrer: ↑/↓ (Shift = ±25 W) oder Regler, Start mit Countdown.
- **Steigung/Widerstand:** echte Steigung aus dem Höhenmodell plus „Zusatzwiderstand“ (0–10 %) werden im Spiel berechnet. Ans Gerät geht eine **Zielwiderstandsstufe** (FTMS `0x04`). Maßgeblich ist die vom Gerät **gemeldete** Stufe (beim FITSHOW eine Stufe unter der gesendeten, das Spiel lernt den Versatz selbst): in der Ebene Stufe 11, ab +6 % Steigung 14, ab −3 % Gefälle 8, dazwischen linear; Änderung höchstens 1 Stufe je 1,5 s; Begrenzung im Feld „Widerstandsstufe am Gerät“ (Standard 8 bis 14). Im Log: `widerstand_gesendet_stufe`, `widerstand_geraet_stufe` und `vorgabe_w`.
- **Automatische Widerstandsregelung nach Trittfrequenz:** unter 60 U/min wird der Widerstand gesenkt, bis sie wieder ≥ 65 liegt; über 95 U/min wird er erhöht (bis +8 %), bis sie wieder ≤ 90 liegt.
- **Gewicht** (Fahrer + Rad, 40–200 kg) im Ergometer-Panel; gilt für alle Fahrer gleich und wird gespeichert.
- Anzeigen: Tacho mit Watt, U/min, Steigung, **kumulierten kcal** (Arbeit / (4,184 · 24 % Wirkungsgrad)) und Puls; Rangliste mit Watt, FTP und Zeit-/Streckenabstand.

## Mitfahrer
Fünf KI-Fahrer, deren Leistung sich an deiner **Vorgabeleistung** (Regler „Simulierte Leistung“) orientiert: zwei sind stärker (etwa +10 % und +4 %), einer ungefähr gleich stark, zwei schwächer (−4 % und −10 %), mit leichter Schwankung (±5 %). Hältst du die Vorgabe, liegst du auf Platz 3 oder 4 von 6. Sie fahren nach derselben Physik wie du.

## Trainingslog
Ab dem Start wird jede Sekunde ein Datensatz geschrieben: Uhrzeit, Zeit, Puls, Geschwindigkeit, Watt, Höhe, Koordinaten, gefahrene Strecke, Arbeit (kJ), kcal, Trittfrequenz, Steigung, Widerstandsstufen. Download als CSV über „Log als CSV“ (Ansicht-Panel und Zielzusammenfassung); ein Neustart löscht das Log.

## Steuerung und Ansicht
- ←/→ bzw. A/D lenken · P Pause · R Neustart · N Nacht · M Musik (Tarantella, synthetisiert) · F Show
- **V** schaltet durch 5 Zoomstufen der Verfolgerkamera; „Frei“ (Zoom 3–5000 m) im Ansicht-Panel, Klick auf Gelände fliegt dorthin.
- Panels sind verschiebbar und minimierbar. FPS-Anzeige und Auto-Qualität (adaptive Auflösung) im Ansicht-Panel.
- URL-Parameter: `?auto` startet ohne Menü · `&z=0.3` bei 30 % der Strecke · `&w=250` Simulationsleistung · `&free` freie Kamera · `&night` Nachtmodus (`&night=0` oder `&day` = Tag) · `&view=1`…`5` Verfolger-Zoomstufe, `&view=free` · `&lang=de|en|it|ru|ua|la|grc|ja|zh|sa` Sprache · `&stage=full|lap|sprint` · `&place=Nuvola` (Teil des Ortsnamens) setzt die freie Kamera an einen Ort, optional `&pv=Azimut,Neigung,Abstand`.

## Nacht und Shows
Nachtmodus mit Sternkatalog, Mond (Ephemeride für Rom), Fahrradlichtern und dunklem Gelände. Nur nachts und nur in der Nähe (< 5 km): Feuerwerk am Colosseo Quadrato und Lasershow an der Nuvola; beide spiegeln sich im Laghetto, wenn Wasser in der Nähe ist.

## Sprache
Deutsch, Englisch, Italienisch, Russisch (auch über die ukrainische Flagge), Latein, Altgriechisch, Japanisch, Chinesisch, Sanskrit und Schweizerdeutsch, umschaltbar über die Flaggen oben rechts (gespeichert in localStorage `eur.lang`, sonst Browsersprache). Texte stehen in `i18n.js`. Das CSV-Log bleibt deutsch.

## Datenpipeline (einmalig, offline)
```
cd data
python3 fetch_dem.py        # Höhenkacheln (Terrarium)
python3 fetch_osm.py        # OSM über Overpass (nur Ways); bei Sperre/Ausfall (und für Multipolygon-Gebäude, nötig!):
python3 fetch_osm_api.py    # offizielle OSM-API (/map?bbox), dasselbe JSON-Format inkl. Multipolygon-Relationen – so wurden die eingecheckten Kacheln erzeugt
python3 process.py          # -> ../scene.json, ../scene.bin (braucht numpy, scipy, Pillow)
```
`scene.json`/`scene.bin` sind eingecheckt; zum Spielen ist keine Pipeline nötig. `scene_data.js` enthält dieselben Daten als Skript, damit `index.html` auch direkt per Doppelklick (file://) startet; Nachtmodus (Sternkarten) und Bluetooth brauchen weiterhin den Server.

Kartendaten © OpenStreetMap-Mitwirkende (ODbL) · Höhen: Terrarium/AWS Terrain Tiles.
