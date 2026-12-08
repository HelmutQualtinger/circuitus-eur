#!/usr/bin/env python3
"""Erzeugt ../night_data.js (Base64-Kopie der Nachthimmel-Daten aus ../assets/) als Rückgriff für file://."""
import base64, json, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
A = lambda f: os.path.join(ROOT, 'assets', f)
IMGS = ['starmap_smooth', 'm31', 'm33', 'm51', 'moon_full']

def uri(n):
    return 'data:image/jpeg;base64,' + base64.b64encode(open(A(n + '.jpg'), 'rb').read()).decode()

out = 'window.NIGHT_DATA={stars:%s,lines:%s,img:%s};' % (
    open(A('stars6.json')).read(), open(A('constellations.lines.json')).read(),
    json.dumps({n: uri(n) for n in IMGS}))
open(os.path.join(ROOT, 'night_data.js'), 'w').write(out)
print('night_data.js: %.1f MB' % (len(out) / 1e6))
