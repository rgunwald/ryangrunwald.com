# Builds the two "Where I've Been" maps for the friends page: friends/map-world.svg and friends/map-us.svg.
# Each country/state is a <path id="w-USA"> / <path id="s-WI"> with its name in data-n.
# Which places are shaded is NOT set here: edit the lists at the top of friends/places.js.
# Data: Natural Earth 1:50m (public domain), from
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces_lakes.geojson
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_lakes.geojson
# saved to /tmp/mapdata. Needs: pip install shapely
import json, math, re, html
from shapely.geometry import shape
import warnings; warnings.filterwarnings('ignore', category=DeprecationWarning)
from shapely.ops import transform
ROOT='/home/user/ryangrunwald.com/friends/'

def d_of(g,nd=1):
    polys=[g] if g.geom_type=='Polygon' else list(g.geoms)
    out=''
    for p in polys:
        for r in [p.exterior,*p.interiors]:
            pts=list(r.coords)
            if len(pts)<4: continue
            out+='M'+'L'.join(f'{x:.{nd}f} {y:.{nd}f}' for x,y in pts)+'Z'
    return out

# ---- World: Winkel Tripel (Ryan's pick), 84N to 58S, Antarctica left off ----
# The compromise projection National Geographic uses; far less stretched up north than Mercator.
WW=1000; LATN,LATS=84,-58
C1=math.cos(math.acos(2/math.pi))  # standard parallel 50.46 deg (cos phi1 = 2/pi)
def wt(lon,lat):
    l=math.radians(lon)/2; f=math.radians(lat)
    a=math.acos(math.cos(f)*math.cos(l)); sa=math.sin(a)/a if a else 1
    x=(math.radians(lon)*C1+2*math.cos(f)*math.sin(l)/sa)/2
    y=(f+math.sin(f)/sa)/2
    return x,y
# The frame is cropped to the land itself (Alaska to eastern Russia, Greenland to
# Tierra del Fuego) so the map fills the tile's full width; set after the countries load.
WRAP=shape({'type':'Polygon','coordinates':[[(-180,-90),(-169.5,-90),(-169.5,90),(-180,90),(-180,-90)]]})
def P(lon,lat,z=None):
    x,y=wt(lon,max(min(lat,LATN),LATS)); return ((x-X0)*sc,(Y1-y)*sc)
world=[]
from shapely.ops import unary_union
cfeats=json.load(open('/tmp/mapdata/ne_50m_admin_0_countries.geojson'))['features']
# Puerto Rico is drawn as part of the US shape, like Alaska and Hawaii
PART_OF={'PRI':'USA'}
extra={}
for f in cfeats:
    c=f['properties']['ADM0_A3']
    if c in PART_OF: extra.setdefault(PART_OF[c],[]).append(shape(f['geometry']))
def geom_of(f):
    code=f['properties']['ADM0_A3']; geom=shape(f['geometry'])
    if code in extra: geom=unary_union([geom]+extra[code])
    if code in ('RUS','FJI'): geom=geom.difference(WRAP)  # drop slivers that wrap past the date line
    return geom
raw=[transform(lambda lo,la,z=None: wt(lo,max(min(la,LATN),LATS)),geom_of(f)) for f in cfeats
     if f['properties']['ADM0_A3']!='ATA' and f['properties']['ADM0_A3'] not in PART_OF]
# Frame on the larger land masses; Hawaii and small Pacific islands fall outside (Ryan's call).
parts=[q for g in raw for q in (g.geoms if hasattr(g,'geoms') else [g]) if q.area>0.0004]
X0=min(q.bounds[0] for q in parts); X1=max(q.bounds[2] for q in parts)
Y0=min(q.bounds[1] for q in parts); Y1=max(q.bounds[3] for q in parts)
pad=(X1-X0)*0.008; X0-=pad; X1+=pad; Y0-=pad; Y1+=pad
sc=WW/(X1-X0); WH=round((Y1-Y0)*sc)
for f in cfeats:
    p=f['properties']; code=p['ADM0_A3']
    if code=='ATA' or code in PART_OF: continue
    geom=geom_of(f)
    g=transform(P,geom).simplify(0.2)
    if g.is_empty: continue
    name={'United States of America':'United States'}.get(p['NAME'],p['NAME'])
    world.append(f'<path id="w-{code}" data-n="{html.escape(name)}" d="{d_of(g,1)}"/>')
# Big lakes, drawn as water over the countries: the Great Lakes and every lake at least
# Lake Ontario's size (the Caspian is already open water in the country data).
LAKES={'Lake Superior','Lake Michigan','Lake Huron','Lake Erie','Lake Ontario','Lake Victoria','Lake Tanganyika',
       'Lake Baikal','Great Bear Lake','Lake Malawi','Great Slave Lake','Lake Winnipeg'}
lk=[transform(P,shape(f['geometry'])).simplify(0.2) for f in json.load(open('/tmp/mapdata/ne_50m_lakes.geojson'))['features']
    if f['properties'].get('name') in LAKES]
world.append('<g class="lakes">'+''.join(f'<path d="{d_of(g,1)}"/>' for g in lk)+'</g>')
# Cities Ryan has lived in, drawn as stars on both maps: name, lon, lat, label side on the US map
CITIES=[('Oshkosh, WI',-88.54,44.02,'r'),('Madison, WI',-89.40,43.07,'l'),('Pensacola, FL',-87.22,30.42,'r'),
        ('Tucson, AZ',-110.97,32.22,'r'),('Cambridge, MA',-71.11,42.37,'r'),('Washington, DC',-77.04,38.90,'r'),('Waco, TX',-97.15,31.55,'r')]
def star(x,y,r):
    pts=[]
    for i in range(10):
        a=-math.pi/2+i*math.pi/5; rr=r if i%2==0 else r*0.45
        pts.append(f'{x+rr*math.cos(a):.1f} {y+rr*math.sin(a):.1f}')
    return 'M'+'L'.join(pts)+'Z'
def stars(proj,r,labels):
    out=''
    for n,lo,la,side in CITIES:
        x,y=proj(lo,la)
        out+=f'<path class="city" data-k="c" data-n="{n}" d="{star(x,y,r)}"/>'
        if labels:
            dx=r+4 if side=='r' else -(r+4)
            out+=f'<text class="clab" x="{x+dx:.1f}" y="{y+4:.1f}" text-anchor="{"start" if side=="r" else "end"}">{n.split(",")[0]}</text>'
    return f'<g class="cities">{out}</g>'
world.append(stars(lambda lo,la:P(lo,la),5,False))
wsvg=f'<svg class="fmap-svg" viewBox="0 0 {WW} {WH}" role="img" aria-label="World map of countries Ryan has visited">{"".join(world)}</svg>'

# ---- United States: Albers equal-area, Alaska and Hawaii as insets ----
def albers(lon0,lat0,p1,p2):
    r=math.radians; n=(math.sin(r(p1))+math.sin(r(p2)))/2; C=math.cos(r(p1))**2+2*n*math.sin(r(p1))
    rho=lambda la: math.sqrt(C-2*n*math.sin(r(la)))/n; rho0=rho(lat0)
    def f(lon,lat,z=None):
        t=n*r(lon-lon0); q=rho(lat); return (q*math.sin(t), rho0-q*math.cos(t))
    return f
L48=albers(-96,37.5,29.5,45.5); AK=albers(-154,50,55,65); HI=albers(-157,3,8,18)
UW,UH=1000,620
feats=[f for f in json.load(open('/tmp/mapdata/ne_50m_admin_1_states_provinces_lakes.geojson'))['features'] if f['properties'].get('adm0_a3')=='USA']
AKCLIP=shape({'type':'Polygon','coordinates':[[(-180,50),(-129,50),(-129,72),(-180,72),(-180,50)]]})
HICLIP=shape({'type':'Polygon','coordinates':[[(-161,18),(-154,18),(-154,23),(-161,23),(-161,18)]]})  # main islands only
def geo(f):
    g=shape(f['geometry']); c=f['properties']['postal']
    return g.intersection(AKCLIP) if c=='AK' else g.intersection(HICLIP) if c=='HI' else g
def fit(group,proj,box):
    # scale and move the projected group into box = (x0, y0, x1, y1), keeping its aspect
    gs=[transform(lambda lo,la,z=None: proj(lo,la),geo(f)) for f in group]
    xs=[c for g in gs for c in (g.bounds[0],g.bounds[2])]; ys=[c for g in gs for c in (g.bounds[1],g.bounds[3])]
    bx0,bx1,by0,by1=min(xs),max(xs),min(ys),max(ys)
    k=min((box[2]-box[0])/(bx1-bx0),(box[3]-box[1])/(by1-by0))
    tf=lambda x,y,z=None:(box[0]+(x-bx0)*k, box[3]-(y-by0)*k)
    fit.last=lambda lon,lat: tf(*proj(lon,lat))  # lon/lat -> map position, for the city stars
    return {f['properties']['postal']:transform(tf,g) for f,g in zip(group,gs)}
geoms={}
geoms.update(fit([f for f in feats if f['properties']['postal'] not in ('AK','HI')],L48,(20,10,980,590)))
PUS=fit.last
geoms.update(fit([f for f in feats if f['properties']['postal']=='AK'],AK,(20,430,250,610)))
geoms.update(fit([f for f in feats if f['properties']['postal']=='HI'],HI,(270,520,400,600)))
# Puerto Rico (a country-level feature in Natural Earth) as a small inset off Florida
pri=[f for f in json.load(open('/tmp/mapdata/ne_50m_admin_0_countries.geojson'))['features'] if f['properties']['ADM0_A3']=='PRI'][0]
pri['properties'].update(postal='PR',name='Puerto Rico')
geoms.update(fit([pri],albers(-66.5,18,17,19),(880,560,960,590)))
feats.append(pri)
us=[]
for f in feats:
    p=f['properties']; g=geoms[p['postal']].simplify(0.4)
    us.append(f'<path id="s-{p["postal"]}" data-n="{html.escape(p["name"])}" d="{d_of(g)}"/>')
us.append(stars(PUS,11,True))
usvg=f'<svg class="fmap-svg" viewBox="0 0 {UW} {UH}" role="img" aria-label="Map of US states Ryan has visited">{"".join(us)}</svg>'

# The pages load these files (friends/where.js fetches them)
open(ROOT+'map-world.svg','w').write(wsvg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ',1))
open(ROOT+'map-us.svg','w').write(usvg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ',1))
print('world',len(world),'paths',len(wsvg)//1024,'KB; us',len(us),'paths',len(usvg)//1024,'KB')
