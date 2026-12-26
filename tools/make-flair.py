#!/usr/bin/env python3
"""Generate the friends page Flair pins as full-picture round SVG buttons.

Original artwork in team / school colors (not official logos).
Wisconsin outline: Natural Earth 50m admin-1 (public domain), expected at
/tmp/mapdata/ne_50m_admin_1_states_provinces_lakes.geojson.
Writes friends/flair/*.svg
"""
import json, math, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'friends', 'flair')
os.makedirs(OUT, exist_ok=True)

FONT = "font-family=\"'Arial Black','Arial',sans-serif\" font-weight=\"900\""


def pin(name, bg, body, ring='#fff', top=None, bottom=None):
    arcs = ''
    if top:
        arcs += f'<text {FONT} font-size="12" fill="{tc}" letter-spacing="1.5" text-anchor="middle"><textPath href="#t" startOffset="50%">{top}</textPath></text>'
    if bottom:
        arcs += f'<text {FONT} font-size="12" fill="{tc}" letter-spacing="1.5" text-anchor="middle"><textPath href="#b" startOffset="50%">{bottom}</textPath></text>'
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><clipPath id="c"><circle cx="50" cy="50" r="48"/></clipPath>
<path id="t" d="M14,50 A36,36 0 0 1 86,50"/><path id="b" d="M10,50 A40,40 0 0 0 90,50"/>
<radialGradient id="g" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<g clip-path="url(#c)"><rect width="100" height="100" fill="{bg}"/>{body}{arcs}</g>
<circle cx="50" cy="50" r="48" fill="url(#g)"/>
<circle cx="50" cy="50" r="47" fill="none" stroke="{ring}" stroke-width="2.5"/>
</svg>'''
    open(os.path.join(OUT, name + '.svg'), 'w').write(svg)


# 1-4, 6. Official logos (team/school marks, used for a personal fan page),
# downloaded from Wikimedia to friends/flair/logos/, embedded as data URIs.
import base64
def logo_pin(name, bg, ring, size=64, src=None):
    src = src or name + '.svg'
    raw = open(os.path.join(OUT, 'logos', src), 'rb').read()
    mime = 'image/png' if src.endswith('.png') else 'image/svg+xml'
    uri = f'data:{mime};base64,' + base64.b64encode(raw).decode()
    o = 50 - size / 2
    pin(name, bg, f'<image href="{uri}" x="{o}" y="{o}" width="{size}" height="{size}" preserveAspectRatio="xMidYMid meet"/>', ring=ring)

logo_pin('badgers', '#ffffff', '#c5050c', 80, src='bucky.png')  # Bucky (image from Ryan)
logo_pin('packers', '#ffb612', '#203731', 90)
logo_pin('brewers', '#12284b', '#ffc52f', 92)
logo_pin('bucks', '#eee1c6', '#00471b', 90)
logo_pin('harvard', '#ffffff', '#a51c30', 66)

# 5. Wisconsin outline with a heart on Oshkosh
f = [f for f in json.load(open('/tmp/mapdata/ne_50m_admin_1_states_provinces_lakes.geojson'))['features']
     if f['properties'].get('iso_3166_2') == 'US-WI'][0]
polys = f['geometry']['coordinates']
lat0 = 44.6
k = math.cos(math.radians(lat0))
pts = [(x * k, -y) for poly in polys for x, y in poly[0]]
minx = min(p[0] for p in pts); maxx = max(p[0] for p in pts)
miny = min(p[1] for p in pts); maxy = max(p[1] for p in pts)
s = 58 / max(maxx - minx, maxy - miny)
ox = 50 - (minx + maxx) / 2 * s; oy = 50 - (miny + maxy) / 2 * s
def P(x, y): return (x * k * s + ox, -y * s + oy)
d = ''
for poly in polys:
    ring = [P(x, y) for x, y in poly[0]]
    d += 'M' + ' '.join(f'{a:.1f},{b:.1f}' for a, b in ring) + 'Z'
hx, hy = P(-88.54, 44.02)
heart = (f'<path transform="translate({hx:.1f} {hy:.1f}) scale(.55)" '
         'd="M0,6 C-9,-1 -6,-9 0,-4 C6,-9 9,-1 0,6Z" fill="#c5050c" stroke="#fff" stroke-width="1.2"/>')
pin('wisconsin', '#2a6fdb', f'<rect width="100" height="100" fill="#7fc3ff"/><path d="{d}" fill="#fff8e1" stroke="#0d3b8c" stroke-width="1.4" stroke-linejoin="round"/>{heart}',
    ring='#0d3b8c')

# 7. Window seat: plane window with clouds and sun
pin('window-seat', '#dfe6ee', '''
<rect x="27" y="16" width="46" height="68" rx="23" fill="#b8c4d2"/>
<rect x="32" y="21" width="36" height="58" rx="18" fill="#58a8ff"/>
<clipPath id="w"><rect x="32" y="21" width="36" height="58" rx="18"/></clipPath>
<g clip-path="url(#w)"><rect x="32" y="21" width="36" height="30" fill="#2f86f0"/>
<circle cx="58" cy="36" r="6" fill="#ffd84a"/>
<ellipse cx="42" cy="62" rx="14" ry="6" fill="#fff"/><ellipse cx="58" cy="68" rx="14" ry="6" fill="#fff"/>
<ellipse cx="46" cy="74" rx="16" ry="5" fill="#fff"/></g>''', ring='#8796a8')

# 8. Sailing: sunset, sailboat, waves
pin('sailing', '#ff9a3c', '''
<rect width="100" height="60" fill="#ffb347"/><rect y="0" width="100" height="30" fill="#ff7b54"/>
<circle cx="70" cy="56" r="12" fill="#ffe08a"/>
<rect y="60" width="100" height="40" fill="#1e5fa8"/>
<path d="M0,66 Q8,62 16,66 T32,66 T48,66 T64,66 T80,66 T96,66 T112,66" fill="none" stroke="#8ec5ff" stroke-width="1.6"/>
<path d="M0,76 Q8,72 16,76 T32,76 T48,76 T64,76 T80,76 T96,76 T112,76" fill="none" stroke="#8ec5ff" stroke-width="1.6"/>
<path d="M47,20 L47,58 L24,58 Z" fill="#fff"/><path d="M50,26 L50,58 L66,58 Z" fill="#f2f2f2"/>
<rect x="47.3" y="18" width="2.4" height="42" fill="#5a3b1e"/>
<path d="M28,60 L72,60 L64,68 L34,68 Z" fill="#7a1f1f"/>''', ring='#fff')

print('wrote', sorted(os.listdir(OUT)))
