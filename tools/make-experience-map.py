# Builds the experience map fragment (mockups/xmap-fragment.html) and splices it into the pages that use it.
# Countries: Natural Earth 1:50m admin-0 (public domain), from
#   https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
# saved to /tmp/mapdata. Needs: pip install shapely
import json, math, re
from shapely.geometry import shape
from shapely.ops import transform
SRC='/tmp/mapdata/ne_50m_admin_0_countries.geojson'
ROOT='/home/user/ryangrunwald.com/mockups/'
WW=1600; LATN,LATS=80,-60
merc=lambda lat: math.log(math.tan(math.pi/4+math.radians(lat)/2))
sc=WW/(2*math.pi); yN=merc(LATN); yS=merc(LATS); HH=round((yN-yS)*sc)
P=lambda lon,lat,z=None: ((lon+180)/360*WW,(yN-merc(max(min(lat,LATN),LATS)))*sc)
x0,y0=P(-128,60); x1,y1=P(146,-14)          # crop: Pacific coast of the US to Indonesia
cw,ch=x1-x0,y1-y0
pc=lambda lon,lat:((P(lon,lat)[0]-x0)/cw*100,(P(lon,lat)[1]-y0)/ch*100)

IMG={'oss':'oss','id':'id','bt':'bt','co':'co'}  # tooltip photos in mockups/img/xmap/
KICK={'svc':'Deployment','adv':'Partner engagement','hks':'Academic exchange'}
def TIP(g):
    cat,title,det=G[g]
    fig=f'<figure><img src="/mockups/img/xmap/{IMG[g]}.jpg" alt=""></figure>' if g in IMG else ''
    h=f'<div class="xt c-{cat}">{fig}<div class="tx"><span class="k">{KICK[cat]}</span><b>{title}</b>'+(f'<span class="d">{det}</span>' if det else '')+'</div></div>'
    return h.replace('<','&lt;').replace('>','&gt;').replace('"','&quot;').replace("'",'&#39;')
# Highlighted countries grouped by what they were part of. Hovering one lights the whole group.
G={ # group: category, tooltip title, detail
 'oir':('svc','Operation Inherent Resolve','Combat missions, EC-130H Compass Call'),
 'ofs':('svc',"Operation Freedom's Sentinel",'Combat missions, EC-130H Compass Call'),
 'oss':('svc','Operation Spartan Shield','Deployment, EC-130H Compass Call'),
 'co':('adv','Advising &middot; Colombia','Led an advisory team to the Colombian Air Force Weapons School'),
 'de':('adv','Exercise &middot; Germany','Coordinated an exercise'),
 'it':('adv','Foreign Military Sales &middot; Italy',''),
 'il':('hks','HKS &middot; Israel Trek','ITrek'),
 'id':('hks','HKS &middot; Indonesia',''),
 'bt':('hks','HKS &middot; Bhutan','Institute of Happiness'),
 'cn':('hks','Student Ambassadors &middot; China','People to People Student Ambassadors, 2008'),
}
C={ # Natural Earth name: (group or None for home, label)
 'United States of America':(None,None),
 'Iraq':('oir','Iraq'),'Syria':('oir','Syria'),'Kuwait':('oir','Kuwait'),
 'Afghanistan':('ofs','Afghanistan'),'Yemen':('ofs','Yemen'),'Djibouti':('ofs','Djibouti'),'Somalia':('ofs','Somalia'),'Somaliland':('ofs',None),
 'United Arab Emirates':('oss','UAE'),'Qatar':('oss','Qatar'),'Saudi Arabia':('oss','Saudi Arabia'),
 'Colombia':('co','Colombia'),'Germany':('de','Germany'),'Italy':('it','Italy'),'China':('cn','China'),
 'Israel':('il','Israel'),'Indonesia':('id','Indonesia'),'Bhutan':('bt','Bhutan'),
}
OFF={'Kuwait':(1.2,-0.6),'Syria':(-1.0,-2.4),'Iraq':(1.4,1.6),'Israel':(-2.6,0.8),'Qatar':(0.6,-1.6),'UAE':(1.8,0.4),'Djibouti':(-2.4,0.2),'Yemen':(0,0.6)}
paths=[]; labels=[]
feats={f['properties']['ADMIN']:f for f in json.load(open(SRC))['features']}
def d_of(g):
    polys=[g] if g.geom_type=='Polygon' else list(g.geoms)
    out=''
    for p in polys:
        for r in [p.exterior,*p.interiors]:
            out+='M'+' L'.join(f'{x:.1f} {y:.1f}' for x,y in r.coords)+'Z'
    return out
for name,(grp,lab) in C.items():
    g=shape(feats[name]['geometry']).simplify(0.03)
    gp=transform(P,g)
    if grp is None:
        paths.append(f'<path class="c-home" d="{d_of(gp)}"/>'); continue
    cat,tt,det=G[grp]
    tip=TIP(grp)
    paths.append(f'<path class="c-{cat}" data-g="{grp}" data-tip="{tip}" d="{d_of(gp)}"/>')
    if lab:
        pt=g.representative_point(); lx,ly=pc(pt.x,pt.y); dx,dy=OFF.get(lab,(0,0))
        labels.append(f'<span class="clab" data-g="{grp}" style="left:{lx+dx:.2f}%;top:{ly+dy:.2f}%">{lab}</span>')
# US postings as pins with a route
places=[('wi',-89.40,43.07,'Wisconsin','k-split',[('2011&ndash;15','BA, Economics &amp; Political Science','UW&ndash;Madison'),('2013','Research Interviewer','UW&ndash;Madison Survey Center'),('2014','Congressional Intern','Office of Rep. Paul Ryan'),('Jan 2023','Legislative Fellow','Wisconsin State Legislature')]),
 ('pn',-87.22,30.42,'Pensacola','k-svc',[('2015&ndash;16','Undergraduate Flight Training','479th Flying Training Group')]),
 ('wc',-97.15,31.55,'Waco','k-svc',[('2024&ndash;','Flight Test EWO','U.S. Air Force')]),
 ('az',-110.97,32.22,'Tucson','k-svc',[('2016&ndash;22','Mission Crew Commander &amp; Instructor EWO','55th Electronic Combat Group')]),
 ('ma',-71.11,42.37,'Cambridge','k-edu',[('2022&ndash;24','MPP &middot; Strategic Economics Scholar','Harvard Kennedy School &amp; AFIT')]),
 ('dc',-77.04,38.90,'Washington','k-pol',[('Summer 2023','Research Aide, Foreign &amp; Defense Policy','American Enterprise Institute')])]
pts={k:pc(lo,la) for k,lo,la,*_ in places}
asp=ch/cw*100
def arc(a,b,bend=.2):
    (ax,ay),(bx,by)=pts[a],pts[b]; mx,my=(ax+bx)/2,(ay+by)/2; dx,dy=bx-ax,by-ay
    return f'<path class="r-main" d="M{ax:.2f} {ay*asp/100:.2f} Q{mx-dy*bend:.2f} {(my-dx*bend)*asp/100:.2f} {bx:.2f} {by*asp/100:.2f}"/>'
ORDER=['wi','pn','wc','az','ma','dc']
# Domestic order: Madison-DC-Madison-Pensacola-Tucson-Cambridge-DC-Cambridge-Waco; each city pair drawn once
TRAIL=['wi','dc','wi','pn','az','ma','dc','ma','wc']
EXTRA=[('ma','wi')]   # Cambridge-Wisconsin trip
EDGES=[]
for a,b in zip(TRAIL,TRAIL[1:]):
    if (a,b) not in EDGES and (b,a) not in EDGES: EDGES.append((a,b))
EDGES+=[e for e in EXTRA if e not in EDGES and e[::-1] not in EDGES]
BEND={('ma','wi'):.28,('pn','az'):.75,('ma','wc'):.12,('wi','pn'):-.18}
arcs=''.join(arc(a,b,BEND.get((a,b),.2)) for a,b in EDGES)
pins=''
for i,(k,lo,la,lab,kind,items) in enumerate(places):
    x,y=pts[k]; li=''.join(f'<li><i>{yy}</i><b>{r}</b><span>{o}</span></li>' for yy,r,o in items)
    li=''  # US pin cards removed (Ryan, 2026-12-14)
    side=' left' if k in ('az','wc','wi') else ''
    pins+=f'<button class="pin {kind}{side}" style="left:{x:.2f}%;top:{y:.2f}%;--d:{600+i*140}ms" aria-label="{lab}"><span class="dot"></span><span class="pl">{lab}</span>{f'<span class="card"><b class="ct">{lab}</b><ul>{li}</ul></span>' if li else ''}</button>'
il,it,iw,ih=-x0/cw*100,-y0/ch*100,WW/cw*100,HH/ch*100
frag=f'''<h3 class="xmap-h">Worldwide Perspectives</h3>
      <div class="xmap" data-reveal style="aspect-ratio:{cw:.0f}/{ch:.0f}">
        <div class="xmap-bg" style="left:{il:.2f}%;top:{it:.2f}%;width:{iw:.2f}%;height:{ih:.2f}%" data-svg="/mockups/maps/world-engraved.svg"></div>
        <svg class="xmap-c" style="left:{il:.2f}%;top:{it:.2f}%;width:{iw:.2f}%;height:{ih:.2f}%" viewBox="0 0 {WW} {HH}" preserveAspectRatio="none">{"".join(paths)}</svg>
        <svg class="routes" viewBox="0 0 100 {asp:.2f}" preserveAspectRatio="none">{arcs}</svg>
        {"".join(labels)}
        {pins}
      </div>
      <div class="key xkey"><span><i class="sw c-svc"></i>Deployments</span><span><i class="sw c-adv"></i>Partner engagement</span><span><i class="sw c-hks"></i>Academic exchanges</span></div>
'''


# ---------------- Three treatments for comparison: /mockups/maps/ ----------------
MEMBERS={}
for name,(grp,lab) in C.items():
    if grp and lab: MEMBERS.setdefault(grp,[]).append(lab)
ANCHOR={'oir':'Iraq','ofs':'Afghanistan','oss':'Saudi Arabia','co':'Colombia','de':'Germany','il':'Israel','id':'Indonesia','bt':'Bhutan','it':'Italy','cn':'China'}
SHORT={'oir':'OIR','ofs':'OFS','oss':'OSS','co':'Colombia','de':'Germany','il':'Israel','id':'Indonesia','bt':'Bhutan','it':'Italy','cn':'China'}
apt={}
for grp,cn in ANCHOR.items():
    q=shape(feats[cn]['geometry']).representative_point(); apt[grp]=pc(q.x,q.y)
base_bg=f'<div class="xmap-bg" style="left:{il:.2f}%;top:{it:.2f}%;width:{iw:.2f}%;height:{ih:.2f}%" data-svg="/mockups/maps/world-engraved.svg"></div>'
csvg=f'<svg class="xmap-c" style="left:{il:.2f}%;top:{it:.2f}%;width:{iw:.2f}%;height:{ih:.2f}%" viewBox="0 0 {WW} {HH}" preserveAspectRatio="none">{"".join(paths)}</svg>'
usroute=f'<svg class="routes" viewBox="0 0 100 {asp:.2f}" preserveAspectRatio="none">{arcs}</svg>'
# B: numbered markers + legend list
order=['oir','ofs','oss','co','de','it','il','id','bt','cn']
marks=''.join(f'<button class="gm c-{G[g][0]}" data-g="{g}" data-tip="{TIP(g)}" style="left:{apt[g][0]:.2f}%;top:{apt[g][1]:.2f}%"><span>{i+1}</span></button>' for i,g in enumerate(order))
lis=''
for cat,title in [('svc','Deployments'),('adv','Advising'),('hks','HKS travel')]:
    items=''.join(f'<li data-g="{g}"><span class="n c-{cat}">{order.index(g)+1}</span><span><b>{G[g][1].replace("HKS &middot; ","").replace("Advising &middot; ","")}</b>{"" if len(MEMBERS[g])<2 else "<small>"+", ".join(MEMBERS[g])+"</small>"}</span></li>' for g in order if G[g][0]==cat)
    lis+=f'<div><h4>{title}</h4><ol>{items}</ol></div>'
B=f'''<div class="mapB"><div class="xmap quiet" data-reveal style="aspect-ratio:{cw:.0f}/{ch:.0f}">{base_bg}{csvg}{usroute}{"".join(labels)}{marks}{pins}</div><aside class="mlist">{lis}</aside></div>'''
# C: flight lines from the base each trip started from
ORIG={'oir':'az','ofs':'az','oss':'az','co':'az','de':'az','it':'wc','cn':'wi','il':'ma','id':'ma','bt':'ma'}
def garc(o,g):
    (ax,ay)=pts[o]; (bx,by)=apt[g]; mx,my=(ax+bx)/2,(ay+by)/2; dx=bx-ax
    lift=min(18,abs(dx)*.22)
    return f'<path class="fl c-{G[g][0]}" data-g="{g}" pathLength="1" d="M{ax:.2f} {ay*asp/100:.2f} Q{mx:.2f} {(my-lift)*asp/100:.2f} {bx:.2f} {by*asp/100:.2f}"/>'
flines=''.join(garc(ORIG[g],g) for g in order)
ends=''.join(f'<button class="ge c-{G[g][0]}{' left' if g=='il' else ''}" data-g="{g}" data-tip="{TIP(g)}" style="left:{apt[g][0]:.2f}%;top:{apt[g][1]:.2f}%"><i></i><span>{SHORT[g]}</span></button>' for g in order)
Cv=f'''<div class="xmap quiet flights" data-reveal style="aspect-ratio:{cw:.0f}/{ch:.0f}">{base_bg}{csvg}<svg class="routes fls" viewBox="0 0 100 {asp:.2f}" preserveAspectRatio="none">{arcs}{flines}</svg>{"".join(labels)}{ends}{pins}</div>'''
# D: shading + flight lines to each group's anchor, always visible
Dv=f'''<div class="xmap flights combo" data-reveal style="aspect-ratio:{cw:.0f}/{ch:.0f}">{base_bg}{csvg}<svg class="routes fls" viewBox="0 0 100 {asp:.2f}" preserveAspectRatio="none">{arcs}{flines}</svg>{"".join(labels)}{ends}{pins}</div>'''
# E: shading; on hover, lines fan out from the origin to every country in the group
fan=''; fdots=''
for name,(grp,lab) in C.items():
    if not grp or not lab: continue
    q=shape(feats[name]['geometry']).representative_point(); bx,by=pc(q.x,q.y)
    (ax,ay)=pts[ORIG[grp]]; mx,my=(ax+bx)/2,(ay+by)/2; lift=min(34,abs(bx-ax)*.4)
    fan+=f'<path class="fl c-{G[grp][0]}" data-g="{grp}" d="M{ax:.2f} {ay*asp/100:.2f} Q{mx:.2f} {(my-lift)*asp/100:.2f} {bx:.2f} {by*asp/100:.2f}"/>'
    fdots+=f'<i class="fd c-{G[grp][0]}" data-g="{grp}" style="left:{bx:.2f}%;top:{by:.2f}%"></i>'
Ev=f'''<div class="xmap fanout" data-reveal style="aspect-ratio:{cw:.0f}/{ch:.0f}">{base_bg}{csvg}<svg class="routes fls" viewBox="0 0 100 {asp:.2f}" preserveAspectRatio="none">{arcs}{fan}</svg>{"".join(labels)}{fdots}{pins}</div>'''
key=frag[frag.index('<div class="key xkey">'):]
page=open(ROOT+'maps/compare-template.html').read()
page=page.replace('<!--A-->',frag).replace('<!--B-->',B+key).replace('<!--C-->',Cv+key).replace('<!--D-->',Dv+key).replace('<!--E-->',Ev+key)
open(ROOT+'maps/index.html','w').write(page)
print('compare page ok')

# ---------------- Chosen map (shading with routes) -> fragment, spliced into pages ----------------
final='<h3 class="xmap-h">Worldwide Perspectives</h3>\n      <div class="xmap-sc">'+Dv+'</div>\n      <p class="xmap-hint">Swipe to see the rest of the map &rarr;</p>\n      '+key
open(ROOT+'xmap-fragment.html','w').write(final)
tls=open(ROOT+'tlscroll-fragment.html').read()
def put(s,tag,body):
    A,B=f'<!--{tag}-START-->',f'<!--{tag}-END-->'
    a=s.index(A); b=s.index(B)+len(B)
    return s[:a]+A+body+B+s[b:]
for page in ['timelines/index.html','atlas-plate/index.html','institute/index.html','hybrid/index.html','journal-tiles/index.html']:
    s=open(ROOT+page).read()
    if page in ('institute/index.html','hybrid/index.html') and '<!--TLS-START-->' not in s:
        a=s.index('<div class="tl" data-reveal>'); b=s.index('<table class="cv"',a)
        s=s[:a]+'<div class="xp-tl" data-reveal><!--TLS-START--><!--TLS-END--></div>\n      <div class="xp-map" data-reveal><!--XMAP-START--><!--XMAP-END--></div>\n      '+s[b:]
    if page=='journal-tiles/index.html' and '<!--TLS-START-->' not in s:
        a=s.index('<div class="work">')
        s=s[:a]+'<div class="xp-tl" data-reveal><!--TLS-START--><!--TLS-END--></div>\n      <div class="xp-map" data-reveal><!--XMAP-START--><!--XMAP-END--></div>\n      '+s[a:]
    if '<!--TLS-START-->' in s: s=put(s,'TLS',tls)
    s=put(s,'XMAP',final)
    for inc in ['<link rel="stylesheet" href="/mockups/tlscroll.css" />','<link rel="stylesheet" href="/mockups/xmap.css" />','<script src="/mockups/xmap.js"></script>','<script src="/mockups/tlscroll.js"></script>']:
        if inc not in s: s=s.replace('</head>','  '+inc+'\n</head>',1)
    if '.xp-tl' not in s.split('</style>')[0] and 'xp-tl' in s:
        s=s.replace('</style>','  .xp-tl { margin: 8px 0 34px; } .xp-map { margin: 0 0 40px; }\n  </style>',1)
    open(ROOT+page,'w').write(s)
print('final map ok')
