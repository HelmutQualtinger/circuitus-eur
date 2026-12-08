"""Holt OSM-Daten für das römische Viertel EUR von Overpass in kleinen BBox-Kacheln (restartbar, holt nur fehlende nach)
(Höhenkacheln: fetch_dem.py)."""
import json, math, os, subprocess, time
EPS = ['https://overpass.openstreetmap.fr/api/interpreter']   # overpass-api.de sperrt diese IP; dieser öffentliche Spiegel läuft
LAT0, LON0 = 41.830, 12.470
KX = 111320 * math.cos(math.radians(LAT0)); KY = 110574
# Spielbereich (≈ 4,2 km × 4,4 km um das Viertel)
LAT_MIN, LAT_MAX = 41.810, 41.850
LON_MIN, LON_MAX = 12.445, 12.495
TILE = 0.008
DLON = TILE * KY / KX
tiles = []
lat = LAT_MIN
while lat < LAT_MAX:
    lon = LON_MIN
    while lon < LON_MAX:
        tiles.append((round(lat, 5), round(lon, 5))); lon += DLON
    lat += TILE
print(len(tiles), 'Kacheln', flush=True)
os.makedirs('tiles_osm', exist_ok=True)


def post(q, timeout):
    for attempt in range(8):
        r = subprocess.run(['curl', '-s', '-m', str(timeout), '-A', 'eur-ergometer/1.0', '--data-urlencode', 'data=' + q, EPS[attempt % len(EPS)]], capture_output=True).stdout
        try:
            json.loads(r); return r
        except Exception:
            time.sleep(5 * (attempt + 1))
    return None


for k, (la, lo) in enumerate(tiles):
    fn = f'tiles_osm/t{k}.json'
    if os.path.exists(fn) and os.path.getsize(fn) > 100: continue
    bb = f'{la},{lo},{la + TILE},{lo + DLON}'
    q = (f'[out:json][timeout:120];(way["building"]({bb});way["building:part"]({bb});way["highway"]({bb});way["railway"]({bb});way["man_made"="bridge"]({bb});'
         f'way["natural"]({bb});way["landuse"]({bb});way["leisure"]({bb});way["waterway"]({bb});way["amenity"="parking"]({bb});node["natural"="tree"]({bb}););out geom;')
    r = post(q, 200)
    if r: open(fn, 'wb').write(r); print(k, len(json.loads(r)['elements']), flush=True)
    else: print(k, 'FAILED', flush=True)
    time.sleep(1.5)
fn = 'osm_water.json'
if not os.path.exists(fn):
    bb = f'{LAT_MIN},{LON_MIN},{LAT_MAX},{LON_MAX}'
    q = f'[out:json][timeout:240];(relation["natural"="water"]({bb});way["natural"="water"]({bb});way["landuse"="basin"]({bb}););out geom;'
    r = post(q, 300)
    if r: open(fn, 'wb').write(r); print('Wasser', len(r) // 1024, 'KB')
print('DONE')
