"""Ausweich-Abruf über die offizielle OSM-API (api.openstreetmap.org, /map?bbox=…), falls Overpass nicht erreichbar ist.
Holt die in tiles_osm/ fehlenden Kacheln (inkl. Multipolygon-Relationen: viele Großbauten in EUR sind Relationen) (gleiche Kachelaufteilung wie fetch_osm.py) und schreibt sie im Overpass-JSON-Format
(way/node/relation mit 'geometry'), damit process.py sie unverändert liest. Außerdem osm_water.json (Wasserflächen als Ways/Relationen)."""
import json, math, os, subprocess, sys, time
import xml.etree.ElementTree as ET
LAT0, LON0 = 41.830, 12.470
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110574
LAT_MIN, LAT_MAX, LON_MIN, LON_MAX = 41.810, 41.850, 12.445, 12.495
TILE = 0.008; DLON = TILE * KY / KX
KEEP = ('building', 'building:part', 'highway', 'railway', 'natural', 'landuse', 'leisure', 'waterway', 'man_made')
tiles = []
lat = LAT_MIN
while lat < LAT_MAX:
    lon = LON_MIN
    while lon < LON_MAX: tiles.append((round(lat, 5), round(lon, 5))); lon += DLON
    lat += TILE


def api(bb):
    for attempt in range(5):
        r = subprocess.run(['curl', '-s', '-m', '120', '-A', 'eur-ergometer/1.0 (hobby project)', '-w', '\n%{http_code}',
                            f'https://api.openstreetmap.org/api/0.6/map?bbox={bb[1]:.5f},{bb[0]:.5f},{bb[3]:.5f},{bb[2]:.5f}'], capture_output=True).stdout
        body, _, code = r.rpartition(b'\n')
        if code == b'200': return ET.fromstring(body)
        print('  HTTP', code, flush=True); time.sleep(10 * (attempt + 1))
    return None


def convert(root, want):
    nodes = {n.get('id'): (float(n.get('lat')), float(n.get('lon'))) for n in root.iter('node')}
    out = []; ways = {}
    for n in root.iter('node'):
        t = {k.get('k'): k.get('v') for k in n.findall('tag')}
        if t.get('natural') == 'tree' and 'tree' in want: out.append(dict(type='node', id=int(n.get('id')), lat=float(n.get('lat')), lon=float(n.get('lon')), tags=t))
    for w in root.iter('way'):
        t = {k.get('k'): k.get('v') for k in w.findall('tag')}
        nd = [x.get('ref') for x in w.findall('nd')]
        if any(nd_ not in nodes for nd_ in nd): continue
        e = dict(type='way', id=int(w.get('id')), nodes=[int(x) for x in nd], tags=t, geometry=[dict(lat=nodes[x][0], lon=nodes[x][1]) for x in nd])
        ways[w.get('id')] = e
        if any(k in t for k in KEEP) or t.get('amenity') == 'parking':
            if 'water' in want and not (t.get('natural') == 'water' or t.get('waterway') == 'riverbank' or t.get('landuse') == 'basin'): continue
            out.append(e)
    for r in root.iter('relation'):
        t = {k.get('k'): k.get('v') for k in r.findall('tag')}
        if t.get('type') != 'multipolygon': continue
        water = t.get('natural') == 'water' or t.get('waterway') == 'riverbank'
        if 'water' in want:
            if not water: continue
        elif not (water or any(k in t for k in KEEP)): continue
        mem = []
        for m in r.findall('member'):
            if m.get('type') == 'way' and m.get('ref') in ways: mem.append(dict(type='way', ref=int(m.get('ref')), role=m.get('role'), geometry=ways[m.get('ref')]['geometry']))
        if mem: out.append(dict(type='relation', id=int(r.get('id')), tags=t, members=mem))
    return out


os.makedirs('tiles_osm', exist_ok=True)
for k, (la, lo) in enumerate(tiles):
    fn = f'tiles_osm/t{k}.json'
    if os.path.exists(fn) and os.path.getsize(fn) > 100: continue
    root = api((la, lo, la + TILE, lo + DLON))
    if root is None: print(k, 'FAILED', flush=True); continue
    el = convert(root, {'tree'}); json.dump(dict(elements=el), open(fn, 'w')); print(k, len(el), flush=True); time.sleep(3)
if not os.path.exists('osm_water.json'):   # Wasserflächen: Laghetto dell'EUR + Umgebung (kleiner Ausschnitt)
    root = api((41.824, 12.455, 41.836, 12.475))
    if root is not None: json.dump(dict(elements=convert(root, {'water'})), open('osm_water.json', 'w')); print('Wasser ok')
print('DONE')
