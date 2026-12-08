# Circuitus EUR

**Live:** https://helmutqualtinger.github.io/circuitus-eur/

[🇩🇪 Deutsch](#deutsch) · [🇬🇧 English](#english) · [🇮🇹 Italiano](#italiano)

| Colosseo Quadrato | Rennen / Race / Gara | Nacht / Night / Notte |
|---|---|---|
| ![Colosseo Quadrato](docs/colosseo.jpg) | ![Rennen](docs/rennen.jpg) | ![Nuvola bei Nacht](docs/nacht.jpg) |

---

## Deutsch

Ergometer-Simulation im römischen Viertel **EUR** (Esposizione Universale Roma): 3D-Rundstrecke im Rom-Look, per Bluetooth-Ergometer steuerbar (three.js, kein Build-Schritt).

### Starten
- Online: siehe Link oben (Chrome/Edge; Web Bluetooth braucht https oder localhost).
- Lokal: `./start.sh` startet den Server (Port 8124) und öffnet http://localhost:8124. Beenden mit Strg+C. `index.html` lässt sich auch direkt per Doppelklick öffnen (`file://`, inkl. Nachtmodus); Bluetooth geht dort nicht.

### Strecke und Welt
- Rundstrecke von **7,3 km** (Standard 2 Runden = 14,7 km; Etappen „Eine Runde“ und „Sprint 5 km“) auf echten Straßen und Radwegen (OpenStreetMap), Gelände aus einem Höhenmodell.
- Gebäude, Straßen, Parks, Wasser und Bäume aus OpenStreetMap; Brücken als römische Bogenbrücken.
- **Wahrzeichen** als prozedurale Modelle an echten Koordinaten: Colosseo Quadrato, Basilica dei Santi Pietro e Paolo, Obelisco Marconi, Nuvola, Palazzo dei Congressi, Palazzo dello Sport, Il Fungo.

### Ergometer
- Bluetooth FTMS (Indoor Bike Data) oder Cycling Power; die gemessenen Watt treiben den Fahrer (Physik: Fahrer + Rad 80 kg einstellbar, CdA 0,32). Trittfrequenz und Puls werden angezeigt.
- **Ist ein Ergometer verbunden, zählen nur seine Werte** (ohne Daten 0 W; Start ab 15 W). Der Regler „Simulierte Leistung“ gibt dann nur das Tempo der Mitfahrer vor; ohne Gerät treibt er deinen Fahrer (↑/↓, Shift = ±25 W).
- **Widerstand:** echte Steigung plus Zusatzwiderstand ergeben eine Zielwiderstandsstufe (FTMS `0x04`): eben 11, ab +6 % 14, ab −3 % 8; höchstens 1 Stufe je 1,5 s; Bereich einstellbar (Standard 8–14).
- **Trittfrequenz-Regelung:** < 60 U/min senkt den Widerstand bis ≥ 65, > 95 erhöht ihn bis ≤ 90.
- Anzeigen: Watt, U/min, Steigung, kcal, Puls; Rangliste mit Watt, FTP und Abständen.

### Mitfahrer
Fünf KI-Fahrer orientieren sich an deiner Vorgabeleistung (−10 % bis +10 %). Hältst du die Vorgabe, liegst du auf Platz 3 oder 4 von 6.

### Trainingslog
Jede Sekunde ein Datensatz (Zeit, Puls, Geschwindigkeit, Watt, Höhe, Koordinaten, Strecke, kJ, kcal, Trittfrequenz, Steigung, Widerstand); Download als CSV.

### Steuerung und Ansicht
- ←/→ bzw. A/D lenken · P Pause · R Neustart · N Nacht · M Musik (Tarantella) · F Show · V Zoomstufen der Verfolgerkamera; „Frei“-Kamera im Ansicht-Panel, Klick aufs Gelände fliegt dorthin.
- URL-Parameter: `?auto` ohne Menü · `&z=0.3` bei 30 % · `&w=250` Leistung · `&free` · `&night` / `&day` · `&view=1…5|free` · `&lang=de|en|it|ru|ua|la|grc|ja|zh|sa` · `&stage=full|lap|sprint` · `&place=Nuvola` (+ `&pv=Azimut,Neigung,Abstand`).

### Nacht und Shows
Sternkatalog, Mond (Ephemeride für Rom), Fahrradlichter. Nur nachts und nahe (< 5 km): Feuerwerk am Colosseo Quadrato, Lasershow an der Nuvola, gespiegelt im Laghetto.

### Sprachen
Deutsch, Englisch, Italienisch, Russisch, Latein, Altgriechisch, Japanisch, Chinesisch, Sanskrit, Schweizerdeutsch (Flaggen oben rechts; Texte in `i18n.js`).

### Datenpipeline (einmalig, offline)
```
cd data
python3 fetch_dem.py        # Höhenkacheln (Terrarium)
python3 fetch_osm_api.py    # OSM-API (/map?bbox), inkl. Multipolygon-Relationen (fetch_osm.py: Overpass, nur Ways)
python3 process.py          # -> ../scene.json, ../scene.bin, ../scene_data.js (numpy, scipy, Pillow)
python3 make_night_data.py  # -> ../night_data.js (Nachthimmel für file://)
```
`scene.*` sind eingecheckt; zum Spielen ist keine Pipeline nötig.

---

## English

Ergometer simulation in Rome's **EUR** district (Esposizione Universale Roma): a 3D circuit in a Roman look, controllable with a Bluetooth smart trainer (three.js, no build step).

### Getting started
- Online: see the link above (Chrome/Edge; Web Bluetooth needs https or localhost).
- Locally: `./start.sh` starts the server (port 8124) and opens http://localhost:8124. Stop with Ctrl+C. `index.html` also opens directly by double-click (`file://`, night mode included); Bluetooth does not work there.

### Course and world
- **7.3 km** circuit (default 2 laps = 14.7 km; stages "one lap" and "sprint 5 km") on real streets and cycle paths (OpenStreetMap), terrain from an elevation model.
- Buildings, roads, parks, water and trees from OpenStreetMap; bridges built as Roman arch bridges.
- **Landmarks** as procedural models at their real coordinates: Colosseo Quadrato, Basilica dei Santi Pietro e Paolo, Obelisco Marconi, Nuvola, Palazzo dei Congressi, Palazzo dello Sport, Il Fungo.

### Trainer
- Bluetooth FTMS (Indoor Bike Data) or Cycling Power; measured watts drive the rider (physics: rider + bike 80 kg adjustable, CdA 0.32). Cadence and heart rate are shown.
- **With a trainer connected, only its values count** (no data = 0 W; start from 15 W). The "simulated power" slider then only sets the pace of the other riders; without a trainer it drives your rider (↑/↓, Shift = ±25 W).
- **Resistance:** real gradient plus extra resistance give a target resistance level (FTMS `0x04`): flat 11, from +6 % 14, from −3 % 8; at most 1 level per 1.5 s; range adjustable (default 8–14).
- **Cadence control:** < 60 rpm lowers resistance until ≥ 65, > 95 raises it until ≤ 90.
- Displays: watts, rpm, gradient, kcal, heart rate; leaderboard with watts, FTP and gaps.

### Other riders
Five AI riders follow your target power (−10 % to +10 %). Hold the target and you finish 3rd or 4th of 6.

### Training log
One record per second (time, heart rate, speed, watts, elevation, coordinates, distance, kJ, kcal, cadence, gradient, resistance); download as CSV.

### Controls and view
- ←/→ or A/D steer · P pause · R restart · N night · M music (tarantella) · F show · V chase-camera zoom levels; "Free" camera in the view panel, click the terrain to fly there.
- URL parameters: `?auto` skip menu · `&z=0.3` at 30 % · `&w=250` power · `&free` · `&night` / `&day` · `&view=1…5|free` · `&lang=de|en|it|ru|ua|la|grc|ja|zh|sa` · `&stage=full|lap|sprint` · `&place=Nuvola` (+ `&pv=azimuth,tilt,distance`).

### Night and shows
Star catalogue, moon (ephemeris for Rome), bike lights. Only at night and nearby (< 5 km): fireworks at the Colosseo Quadrato, laser show at the Nuvola, reflected in the Laghetto.

### Languages
German, English, Italian, Russian, Latin, Ancient Greek, Japanese, Chinese, Sanskrit, Swiss German (flags top right; texts in `i18n.js`).

### Data pipeline (one-off, offline)
```
cd data
python3 fetch_dem.py        # elevation tiles (Terrarium)
python3 fetch_osm_api.py    # OSM API (/map?bbox), incl. multipolygon relations (fetch_osm.py: Overpass, ways only)
python3 process.py          # -> ../scene.json, ../scene.bin, ../scene_data.js (numpy, scipy, Pillow)
python3 make_night_data.py  # -> ../night_data.js (night sky for file://)
```
`scene.*` are checked in; no pipeline is needed to play.

---

## Italiano

Simulazione per rulli nel quartiere romano **EUR** (Esposizione Universale Roma): circuito 3D in stile romano, controllabile con un rullo smart Bluetooth (three.js, senza build).

### Avvio
- Online: vedi il link in alto (Chrome/Edge; Web Bluetooth richiede https o localhost).
- In locale: `./start.sh` avvia il server (porta 8124) e apre http://localhost:8124. Chiudere con Ctrl+C. `index.html` si apre anche con doppio clic (`file://`, modalità notte inclusa); il Bluetooth lì non funziona.

### Percorso e mondo
- Circuito di **7,3 km** (predefinito 2 giri = 14,7 km; tappe «un giro» e «sprint 5 km») su strade e piste ciclabili reali (OpenStreetMap), terreno da un modello altimetrico.
- Edifici, strade, parchi, acqua e alberi da OpenStreetMap; ponti realizzati come ponti romani ad arco.
- **Monumenti** come modelli procedurali alle coordinate reali: Colosseo Quadrato, Basilica dei Santi Pietro e Paolo, Obelisco Marconi, Nuvola, Palazzo dei Congressi, Palazzo dello Sport, Il Fungo.

### Rullo
- Bluetooth FTMS (Indoor Bike Data) o Cycling Power; i watt misurati muovono il ciclista (fisica: ciclista + bici 80 kg regolabile, CdA 0,32). Cadenza e frequenza cardiaca sono visualizzate.
- **Con il rullo collegato contano solo i suoi valori** (nessun dato = 0 W; partenza da 15 W). Il cursore «potenza simulata» imposta allora solo il ritmo degli altri ciclisti; senza rullo muove il tuo ciclista (↑/↓, Shift = ±25 W).
- **Resistenza:** pendenza reale più resistenza aggiuntiva danno un livello di resistenza target (FTMS `0x04`): in piano 11, da +6 % 14, da −3 % 8; al massimo 1 livello ogni 1,5 s; intervallo regolabile (predefinito 8–14).
- **Controllo della cadenza:** < 60 giri/min abbassa la resistenza fino a ≥ 65, > 95 la aumenta fino a ≤ 90.
- Indicatori: watt, giri/min, pendenza, kcal, frequenza cardiaca; classifica con watt, FTP e distacchi.

### Altri ciclisti
Cinque avversari IA seguono la tua potenza target (da −10 % a +10 %). Se la mantieni, arrivi 3° o 4° su 6.

### Registro allenamento
Un record al secondo (tempo, frequenza cardiaca, velocità, watt, altitudine, coordinate, distanza, kJ, kcal, cadenza, pendenza, resistenza); download in CSV.

### Comandi e vista
- ←/→ o A/D sterzo · P pausa · R riavvio · N notte · M musica (tarantella) · F spettacolo · V livelli di zoom della camera inseguitrice; camera «libera» nel pannello vista, un clic sul terreno vola fin lì.
- Parametri URL: `?auto` senza menu · `&z=0.3` al 30 % · `&w=250` potenza · `&free` · `&night` / `&day` · `&view=1…5|free` · `&lang=de|en|it|ru|ua|la|grc|ja|zh|sa` · `&stage=full|lap|sprint` · `&place=Nuvola` (+ `&pv=azimut,inclinazione,distanza`).

### Notte e spettacoli
Catalogo stellare, luna (effemeridi per Roma), luci della bici. Solo di notte e nelle vicinanze (< 5 km): fuochi d'artificio al Colosseo Quadrato, spettacolo laser alla Nuvola, riflessi nel Laghetto.

### Lingue
Tedesco, inglese, italiano, russo, latino, greco antico, giapponese, cinese, sanscrito, svizzero tedesco (bandiere in alto a destra; testi in `i18n.js`).

### Pipeline dei dati (una tantum, offline)
```
cd data
python3 fetch_dem.py        # tile altimetrici (Terrarium)
python3 fetch_osm_api.py    # API OSM (/map?bbox), incl. relazioni multipoligono (fetch_osm.py: Overpass, solo way)
python3 process.py          # -> ../scene.json, ../scene.bin, ../scene_data.js (numpy, scipy, Pillow)
python3 make_night_data.py  # -> ../night_data.js (cielo notturno per file://)
```
`scene.*` sono nel repository; per giocare non serve alcuna pipeline.

---

Kartendaten / Map data / Dati cartografici © OpenStreetMap-Mitwirkende / contributors / collaboratori (ODbL) · Höhen / Elevation / Altitudini: Terrarium / AWS Terrain Tiles.
