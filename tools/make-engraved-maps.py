# Builds mockups/maps/*-engraved.svg from Natural Earth GeoJSON (public domain).
# Download the ne_* files from github.com/nvkelso/natural-earth-vector/geojson into /tmp/mapdata first. Needs: pip install shapely
import json, math
from shapely.geometry import shape, box, Polygon, MultiPolygon, LineString
from shapely.ops import unary_union, transform
D='/tmp/mapdata/'; OUT='/home/user/ryangrunwald.com/mockups/maps/'
def load(f): return [x for x in json.load(open(D+f+'.json'))['features'] if x.get('geometry')]

def d_of(g, close=True):
    t=g.geom_type
    if t=='Polygon': return ''.join(d_of(r) for r in [g.exterior,*g.interiors])
    if t in ('MultiPolygon','GeometryCollection','MultiLineString'): return ''.join(d_of(x,close) for x in g.geoms)
    if t in ('LineString','LinearRing'):
        c=list(g.coords)
        if len(c)<2: return ''
        s='M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in c)
        return s+('Z' if t=='LinearRing' else '')
    return ''
def boundary_lines(g):
    return g.boundary

# ============ Engraved Lake Winnebago region ============
lon0,lon1,lat0,lat1=-89.30,-87.45,43.55,44.70
kx=math.cos(math.radians(44.1)); W=1400; k=W/((lon1-lon0)*kx); H=round((lat1-lat0)*k)
proj=lambda x,y,z=None:((x-lon0)*kx*k,(lat1-y)*k)
clip=box(lon0,lat0,lon1,lat1)
def grab(files,filt=lambda p:True,tol=0.0005):
    gs=[]
    for f in files:
        for ft in load(f):
            if not filt(ft['properties']): continue
            g=shape(ft['geometry'])
            if g.intersects(clip): gs.append(g.intersection(clip))
    u=unary_union(gs) if gs else None
    return transform(proj,u.simplify(tol)) if u is not None else None
land=grab(['ne_10m_land'])
lakes=grab(['ne_10m_lakes','ne_10m_lakes_north_america'])
frame=transform(proj,clip)
water=unary_union([frame.difference(land), lakes]).buffer(0)
rivers=grab(['ne_10m_rivers_lake_centerlines','ne_10m_rivers_north_america'])
roads=grab(['ne_10m_roads'],lambda p:p.get('type') in ('Major Highway','Secondary Highway'))
# water lines: inward offsets of water polygons (classic engraved shore ripples)
rings=[]
for i,dist in enumerate([3,6.5,10.5,15,20,26,33]):
    r=water.buffer(-dist,join_style=1)
    if r.is_empty: break
    rings.append(f'<path class="e-wl e-wl{i}" d="{d_of(r.boundary)}"/>')
shore=water.boundary
s=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" class="engraved" aria-hidden="true" preserveAspectRatio="xMidYMid slice">']
# graticule every 0.25 deg
g=[]
la=43.75
while la<lat1: y=proj(0,la)[1]; g.append(f'M0 {y:.1f}H{W}'); la+=0.25
lo=-89.25
while lo<lon1: x=proj(lo,0)[0]; g.append(f'M{x:.1f} 0V{H}'); lo+=0.25
s.append(f'<path class="e-grat" d="{"".join(g)}"/>')
s+=rings
s.append(f'<path class="e-shore" d="{d_of(shore)}"/>')
if rivers is not None: s.append(f'<path class="e-river" d="{d_of(rivers)}"/>')
if roads is not None: s.append(f'<path class="e-road" d="{d_of(roads)}"/>')
# compass rose (south-west corner, on land)
cx,cy=proj(-89.05,43.72)
def rose(cx,cy,R):
    out=[f'<g class="e-rose" transform="translate({cx:.1f} {cy:.1f})">',f'<circle r="{R}"/><circle r="{R*0.86}"/><circle r="{R*0.3}"/>']
    for a in range(0,360,10):
        r1=R*(0.86 if a%30 else 0.78); x1,y1=r1*math.sin(math.radians(a)),-r1*math.cos(math.radians(a)); x2,y2=R*math.sin(math.radians(a)),-R*math.cos(math.radians(a))
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>')
    for a,L in [(0,1.15),(90,1.0),(180,1.0),(270,1.0),(45,0.62),(135,0.62),(225,0.62),(315,0.62)]:
        w=R*0.11; t=math.radians(a); tip=(L*R*math.sin(t),-L*R*math.cos(t)); l=(w*math.sin(t-math.pi/2),-w*math.cos(t-math.pi/2)); r=(w*math.sin(t+math.pi/2),-w*math.cos(t+math.pi/2))
        out.append(f'<path class="e-pt" d="M{l[0]:.1f} {l[1]:.1f}L{tip[0]:.1f} {tip[1]:.1f}L0 0Z"/><path class="e-pt2" d="M{r[0]:.1f} {r[1]:.1f}L{tip[0]:.1f} {tip[1]:.1f}L0 0Z"/>')
    out.append(f'<text class="e-n" y="{-R*1.22:.1f}" text-anchor="middle">N</text></g>')
    return ''.join(out)
s.append(rose(cx,cy,70))
# labels, engraved style
def lbl(t,lon,lat,cls,rot=0):
    x,y=proj(lon,lat); return f'<text class="{cls}" transform="translate({x:.1f} {y:.1f}) rotate({rot})" text-anchor="middle">{t}</text>'
s.append(lbl('LAKE WINNEBAGO',-88.40,43.985,'e-lake',-82))
s.append(lbl('LAKE MICHIGAN',-87.56,43.98,'e-lake',-78))
s.append(lbl('Lake Poygan',-88.86,44.13,'e-lake-s',-8))
x,y=proj(-88.5426,44.0247)
s.append(f'<g class="e-home"><circle cx="{x:.1f}" cy="{y:.1f}" r="5"/><circle cx="{x:.1f}" cy="{y:.1f}" r="11" class="e-o"/><text class="e-city" x="{x-20:.1f}" y="{y+6:.1f}" text-anchor="end">Oshkosh</text></g>')
for t,lat,lon in [('Appleton',44.2619,-88.4154),('Fond du Lac',43.7730,-88.4471),('Green Bay',44.5133,-88.0133)]:
    x,y=proj(lon,lat); s.append(f'<circle class="e-town-dot" cx="{x:.1f}" cy="{y:.1f}" r="3"/><text class="e-town" x="{x+9:.1f}" y="{y+4:.1f}">{t}</text>')
# neat line border
s.append(f'<rect class="e-neat" x="14" y="14" width="{W-28}" height="{H-28}"/><rect class="e-neat2" x="22" y="22" width="{W-44}" height="{H-44}"/>')
s.append('</svg>')
open(OUT+'oshkosh-engraved.svg','w').write('\n'.join(s))
print('osh',W,H)

# ============ Engraved world (Equal Earth projection) ============
A1,A2,A3,A4=1.340264,-0.081106,0.000893,0.003796
M=math.sqrt(3)/2
LATN,LATS=80,-60
def merc(lat): return math.log(math.tan(math.pi/4+math.radians(lat)/2))
WW=1600; sc=WW/(2*math.pi); yN=merc(LATN); yS=merc(LATS); HH=round((yN-yS)*sc)
def P(lon,lat,z=None):
    lat=max(min(lat,LATN),LATS); return ((lon+180)/360*WW, (yN-merc(lat))*sc)
def densify_ring(c):
    out=[]
    for (a,b),(c2,d) in zip(c,c[1:]):
        n=max(1,int(max(abs(c2-a),abs(d-b))/2))
        for i in range(n): out.append((a+(c2-a)*i/n,b+(d-b)*i/n))
    out.append(c[-1]); return out
landw=unary_union([shape(f['geometry']) for f in json.load(open(D+'land.json'))['features']]).simplify(0.18)
landw=landw.intersection(box(-180,-60,180,80))
GL=('Lake Superior','Lake Michigan','Lake Huron','Lake Erie','Lake Ontario')
lakes_gl=unary_union([shape(f['geometry']) for f in load('ne_10m_lakes') if f['properties'].get('name') in GL]).simplify(0.05)
landw=landw.difference(lakes_gl)
landp=transform(lambda x,y,z=None:P(x,y),landw).buffer(0)
w=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WW} {HH}" class="engraved" aria-hidden="true" preserveAspectRatio="xMidYMid slice">']
w.append('<defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" class="e-hatch"/></pattern></defs>')
# globe outline + graticule
w.append(f'<rect class="e-neat" x="2" y="2" width="{WW-4}" height="{HH-4}"/><rect class="e-neat2" x="9" y="9" width="{WW-18}" height="{HH-18}"/>')
gr=[]
for lo in range(-180,181,15):
    pts=[P(lo,la) for la in (LATS,LATN)]; gr.append('M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts))
for la in range(-60,76,15):
    pts=[P(lo,la) for lo in (-180,180)]; gr.append('M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in pts))
w.append(f'<path class="e-grat" d="{"".join(gr)}"/>')
eq=[P(lo,0) for lo in range(-180,181,5)]
w.append('<path class="e-eq" d="M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in eq)+'"/>')
for i,dist in enumerate([3.5,8,13]):
    big=unary_union([p for p in getattr(landp,'geoms',[landp]) if p.area>60])
    r=big.buffer(dist,join_style=1).simplify(1.2)
    w.append(f'<path class="e-wl e-wl{i}" d="{d_of(r.boundary)}"/>')
w.append(f'<path class="e-land" d="{d_of(landp)}" fill="url(#hatch)"/>')
w.append(f'<path class="e-shore" d="{d_of(landp.boundary)}"/>')
x,y=P(-88.54,44.02); w.append(f'<g class="e-home"><circle cx="{x:.1f}" cy="{y:.1f}" r="2.5"/><circle cx="{x:.1f}" cy="{y:.1f}" r="6" class="e-o"/></g>')
w.append(rose(*P(-150,-40),70))
for la in range(-45,76,15):
    x,y=P(-180,la); w.append(f'<text class="e-lat" x="{x+14:.1f}" y="{y-3:.1f}">{abs(la)}°{"N" if la>0 else ("S" if la<0 else "")}</text>')
w.append('</svg>')
open(OUT+'world-engraved.svg','w').write('\n'.join(w))
print('world',WW,HH)
