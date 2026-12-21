# Builds the two "Where I've Been" maps for the friends page: friends/map-world.svg and friends/map-us.svg.
# Each country/state is a <path id="w-USA"> / <path id="s-WI"> with its name in data-n.
# Which places are shaded is NOT set here: edit the lists at the top of friends/places.js.
# Data: Natural Earth 1:50m (public domain), from
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces_lakes.geojson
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

# ---- World: Mercator, 80N to 58S, Antarctica left off ----
WW=1000; LATN,LATS=80,-58
merc=lambda lat: math.log(math.tan(math.pi/4+math.radians(lat)/2))
sc=WW/(2*math.pi); yN=merc(LATN); yS=merc(LATS); WH=round((yN-yS)*sc)
P=lambda lon,lat,z=None: ((lon+180)/360*WW,(yN-merc(max(min(lat,LATN),LATS)))*sc)
world=[]
for f in json.load(open('/tmp/mapdata/ne_50m_admin_0_countries.geojson'))['features']:
    p=f['properties']; code=p['ADM0_A3']
    if code=='ATA': continue
    g=transform(P,shape(f['geometry'])).simplify(0.5)
    if g.is_empty: continue
    name={'United States of America':'United States'}.get(p['NAME'],p['NAME'])
    world.append(f'<path id="w-{code}" data-n="{html.escape(name)}" d="{d_of(g,0)}"/>')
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
def geo(f):
    g=shape(f['geometry']); return g.intersection(AKCLIP) if f['properties']['postal']=='AK' else g
def fit(group,proj,box):
    # scale and move the projected group into box = (x0, y0, x1, y1), keeping its aspect
    gs=[transform(lambda lo,la,z=None: proj(lo,la),geo(f)) for f in group]
    xs=[c for g in gs for c in (g.bounds[0],g.bounds[2])]; ys=[c for g in gs for c in (g.bounds[1],g.bounds[3])]
    bx0,bx1,by0,by1=min(xs),max(xs),min(ys),max(ys)
    k=min((box[2]-box[0])/(bx1-bx0),(box[3]-box[1])/(by1-by0))
    return {f['properties']['postal']:transform(lambda x,y,z=None:(box[0]+(x-bx0)*k, box[3]-(y-by0)*k),g) for f,g in zip(group,gs)}
geoms={}
geoms.update(fit([f for f in feats if f['properties']['postal'] not in ('AK','HI')],L48,(20,10,980,590)))
geoms.update(fit([f for f in feats if f['properties']['postal']=='AK'],AK,(20,430,250,610)))
geoms.update(fit([f for f in feats if f['properties']['postal']=='HI'],HI,(260,500,410,600)))
# Puerto Rico (a country-level feature in Natural Earth) as a small inset off Florida
pri=[f for f in json.load(open('/tmp/mapdata/ne_50m_admin_0_countries.geojson'))['features'] if f['properties']['ADM0_A3']=='PRI'][0]
pri['properties'].update(postal='PR',name='Puerto Rico')
geoms.update(fit([pri],albers(-66.5,18,17,19),(880,560,960,590)))
feats.append(pri)
us=[]
for f in feats:
    p=f['properties']; g=geoms[p['postal']].simplify(0.4)
    us.append(f'<path id="s-{p["postal"]}" data-n="{html.escape(p["name"])}" d="{d_of(g)}"/>')
usvg=f'<svg class="fmap-svg" viewBox="0 0 {UW} {UH}" role="img" aria-label="Map of US states Ryan has visited">{"".join(us)}</svg>'

# The pages load these files (friends/where.js fetches them)
open(ROOT+'map-world.svg','w').write(wsvg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ',1))
open(ROOT+'map-us.svg','w').write(usvg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ',1))
print('world',len(world),'paths',len(wsvg)//1024,'KB; us',len(us),'paths',len(usvg)//1024,'KB')
