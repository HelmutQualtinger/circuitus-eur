"""Lädt die Terrarium-Höhenkacheln (z15, AWS Terrain Tiles) für den Spielbereich nach tiles/ und schreibt tiles/list.txt."""
import math, os, subprocess
LON_MIN, LON_MAX, LAT_MIN, LAT_MAX = 12.445, 12.495, 41.810, 41.850
Z = 15; N = 2 ** Z
tx = lambda lon: int((lon + 180) / 360 * N)
ty = lambda lat: int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N)
os.makedirs('tiles', exist_ok=True); lst = []
for a in range(tx(LON_MIN) - 1, tx(LON_MAX) + 2):
    for b in range(ty(LAT_MAX) - 1, ty(LAT_MIN) + 2):
        lst.append(f'{Z}/{a}/{b}'); fn = f'tiles/{Z}_{a}_{b}.png'
        if not os.path.exists(fn) or os.path.getsize(fn) < 100:
            subprocess.run(['curl', '-s', '-m', '60', '-o', fn, f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{a}/{b}.png'])
open('tiles/list.txt', 'w').write('\n'.join(lst))
print(len(lst), 'Höhenkacheln')
