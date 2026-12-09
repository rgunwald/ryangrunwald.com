# Builds mockups/maps/oshkosh-streets.svg, an engraved-style street plan of Oshkosh.
# Data: US Census TIGER/Line 2024 (public domain), Winnebago County WI (FIPS 55139):
#   https://www2.census.gov/geo/tiger/TIGER2024/ROADS/tl_2024_55139_roads.zip
#   https://www2.census.gov/geo/tiger/TIGER2024/AREAWATER/tl_2024_55139_areawater.zip
# Unzip both into /tmp/tiger. Needs: pip install pyshp shapely
import math, shapefile
from shapely.geometry import shape, box, MultiLineString
from shapely.ops import unary_union, transform
D='/tmp/tiger/'; OUT='/home/user/ryangrunwald.com/mockups/maps/'
lon0,lon1,lat0,lat1=-88.640,-88.470,43.962,44.078
kx=math.cos(math.radians(44.02)); W=1400; k=W/((lon1-lon0)*kx); H=round((lat1-lat0)*k)
proj=lambda x,y,z=None:((x-lon0)*kx*k,(lat1-y)*k)
clip=box(lon0,lat0,lon1,lat1)

def d_of(g):
    t=g.geom_type
    if t=='Polygon': return ''.join(d_of(r) for r in [g.exterior,*g.interiors])
    if t in ('MultiPolygon','GeometryCollection','MultiLineString'): return ''.join(d_of(x) for x in g.geoms)
    if t in ('LineString','LinearRing'):
        c=list(g.coords)
        if len(c)<2: return ''
        return 'M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in c)+('Z' if t=='LinearRing' else '')
    return ''

# Water: lakes and the Fox River
ws=[]
for sr in shapefile.Reader(D+'tl_2024_55139_areawater').iterShapeRecords():
    g=shape(sr.shape.__geo_interface__)
    if g.intersects(clip) and g.area>2e-7: ws.append(g.intersection(clip))
water=transform(proj,unary_union(ws).buffer(0).simplify(0.00003))

# Roads by class
cls={'hwy':[],'art':[],'st':[]}
for sr in shapefile.Reader(D+'tl_2024_55139_roads').iterShapeRecords():
    m=sr.record['MTFCC']
    c='hwy' if m=='S1100' else 'art' if m=='S1200' else 'st' if m in ('S1400','S1640') else None
    if not c: continue
    g=shape(sr.shape.__geo_interface__)
    if g.intersects(clip): cls[c].append(g.intersection(clip))
roads={c:transform(proj,unary_union(v).simplify(0.00002)) for c,v in cls.items()}

s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" class="engraved" aria-hidden="true" preserveAspectRatio="xMidYMid slice">']
g=[]; la=43.97
while la<lat1: y=proj(0,la)[1]; g.append(f'M0 {y:.1f}H{W}'); la+=0.02
lo=-88.62
while lo<lon1: x=proj(lo,0)[0]; g.append(f'M{x:.1f} 0V{H}'); lo+=0.02
s.append(f'<path class="e-grat" d="{"".join(g)}"/>')
for i,dist in enumerate([3,6.5,10.5,15,20,26,33]):
    r=water.buffer(-dist,join_style=1)
    if r.is_empty: break
    s.append(f'<path class="e-wl e-wl{i}" d="{d_of(r.boundary)}"/>')
s.append(f'<path class="e-street" d="{d_of(roads["st"])}"/>')
s.append(f'<path class="e-art" d="{d_of(roads["art"])}"/>')
s.append(f'<path class="e-hwy" d="{d_of(roads["hwy"])}"/>')
s.append(f'<path class="e-shore" d="{d_of(water.boundary)}"/>')

def lbl(t,lon,lat,c,rot=0):
    x,y=proj(lon,lat); return f'<text class="{c}" transform="translate({x:.1f} {y:.1f}) rotate({rot})" text-anchor="middle">{t}</text>'
s.append(lbl('LAKE WINNEBAGO',-88.492,44.020,'e-lake',-80))
s.append(lbl('Lake Butte des Morts',-88.612,44.052,'e-lake-s',-35))
inv=lambda x,y:(lon0+x/(kx*k), lat1-y/k)
s.append(lbl('Fox River',*inv(722,610),'e-lake-s',40))
s.append(lbl('OSHKOSH',-88.575,43.990,'e-city e-spaced'))
# compass rose, lower right in the lake
def rose(cx,cy,R):
    out=[f'<g class="e-rose" transform="translate({cx:.1f} {cy:.1f})">',f'<circle r="{R}"/><circle r="{R*0.86}"/><circle r="{R*0.3}"/>']
    for a in range(0,360,10):
        r1=R*(0.86 if a%30 else 0.78); t=math.radians(a)
        out.append(f'<line x1="{r1*math.sin(t):.1f}" y1="{-r1*math.cos(t):.1f}" x2="{R*math.sin(t):.1f}" y2="{-R*math.cos(t):.1f}"/>')
    for a,L in [(0,1.15),(90,1.0),(180,1.0),(270,1.0),(45,0.62),(135,0.62),(225,0.62),(315,0.62)]:
        w=R*0.11; t=math.radians(a); tip=(L*R*math.sin(t),-L*R*math.cos(t)); l=(w*math.sin(t-math.pi/2),-w*math.cos(t-math.pi/2)); r=(w*math.sin(t+math.pi/2),-w*math.cos(t+math.pi/2))
        out.append(f'<path class="e-pt" d="M{l[0]:.1f} {l[1]:.1f}L{tip[0]:.1f} {tip[1]:.1f}L0 0Z"/><path class="e-pt2" d="M{r[0]:.1f} {r[1]:.1f}L{tip[0]:.1f} {tip[1]:.1f}L0 0Z"/>')
    out.append(f'<text class="e-n" y="{-R*1.22:.1f}" text-anchor="middle">N</text></g>')
    return ''.join(out)
s.append(rose(*proj(-88.488,43.975),60))
s.append(f'<rect class="e-neat" x="14" y="14" width="{W-28}" height="{H-28}"/><rect class="e-neat2" x="22" y="22" width="{W-44}" height="{H-44}"/>')
s.append('</svg>')
open(OUT+'oshkosh-streets.svg','w').write('\n'.join(s))
print('streets',W,H)
