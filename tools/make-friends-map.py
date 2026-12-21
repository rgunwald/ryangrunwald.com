# Builds the two "Where I've Been" maps on the friends page (friends/index.html)
# and splices them in between the <!--FMAP-WORLD--> and <!--FMAP-US--> markers.
# Which places are shaded is NOT set here: edit the lists at the top of friends/places.js.
# Data: Natural Earth 1:50m (public domain), from
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_1_states_provinces_lakes.geojson
# saved to /tmp/mapdata. Needs: pip install shapely
import json, math, re, html
from shapely.geometry import shape
import warnings; warnings.filterwarnings('ignore', category=DeprecationWarning)
from shapely.ops import transform
ROOT='/home/user/ryangrunwald.com/friends/index.html'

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
us=[]
for f in feats:
    p=f['properties']; g=geoms[p['postal']].simplify(0.4)
    us.append(f'<path id="s-{p["postal"]}" data-n="{html.escape(p["name"])}" d="{d_of(g)}"/>')
usvg=f'<svg class="fmap-svg" viewBox="0 0 {UW} {UH}" role="img" aria-label="Map of US states Ryan has visited">{"".join(us)}</svg>'

src=open(ROOT).read()
src=re.sub(r'<!--FMAP-WORLD-->.*?<!--/FMAP-WORLD-->',lambda m:'<!--FMAP-WORLD-->'+wsvg+'<!--/FMAP-WORLD-->',src,flags=re.S)
src=re.sub(r'<!--FMAP-US-->.*?<!--/FMAP-US-->',lambda m:'<!--FMAP-US-->'+usvg+'<!--/FMAP-US-->',src,flags=re.S)
open(ROOT,'w').write(src)
print('world',len(world),'paths',len(wsvg)//1024,'KB; us',len(us),'paths',len(usvg)//1024,'KB')
