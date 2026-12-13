# Generates the scrollable timeline HTML fragment (mockups/tlscroll-fragment.html). Edit ROLES, then run.
PX=230          # pixels per year
Y0,YEND=2011,2024.5   # "Present" segment starts at YEND
NOW_W=300       # width of the Present segment
ROLES=[ # start, end (None = present), lane, label, title, org, years
 (2011.65,2015.4,'edu','BA &middot; UW&ndash;Madison','BA, Economics &amp; Political Science','University of Wisconsin&ndash;Madison','2011&ndash;2015'),
 (2013.25,2013.62,'pol','Survey Center','Research Interviewer','UW&ndash;Madison Survey Center','April&ndash;August 2013'),
 (2014.42,2014.66,'pol','Congressional Intern','Congressional Intern','Office of Rep. Paul Ryan','Summer 2014'),
 (2015.5,2016.97,'svc','Undergraduate Flight Training','Undergraduate Flight Training','479th Flying Training Group &middot; NAS Pensacola','July 2015&ndash;December 2016'),
 (2017.0,2022.55,'svc','Mission Crew Commander &middot; Instructor EWO','Mission Crew Commander &amp; Instructor EWO','55th Electronic Combat Group &middot; 119 combat missions','2016&ndash;2022'),
 (2022.55,2024.5,'svc','AFIT Strategic Economics Scholar','Strategic Economics Scholar','Air Force Institute of Technology','2022&ndash;July 2024'),
 (2022.65,2024.4,'edu','MPP &middot; Harvard Kennedy School','Master in Public Policy','Harvard Kennedy School','2022&ndash;2024'),
 (2023.0,2023.09,'pol','WI Legislative Fellow','Legislative Fellow','Wisconsin State Legislature','January 2023','lft'),
 (2023.37,2023.66,'pol','AEI','Research Aide, Foreign &amp; Defense Policy','American Enterprise Institute','Summer 2023'),
 (2024.5,None,'svc','Flight Test EWO','Flight Test EWO','U.S. Air Force','July 2024&ndash;present'),
]
W=(YEND-Y0)*PX+NOW_W
x=lambda y: W if y is None else (y-Y0)*PX
def frag():
    rows=[]
    for lane in ('svc','edu','pol'):
        bars=''
        for i,r in enumerate(ROLES):
            a,z,l,lab,t,o,yrs=r[:7]; extra=r[7] if len(r)>7 else ''
            if l!=lane: continue
            L=x(a); Wd=max(x(z)-L,8)
            if l=='svc': L+=3; Wd-=6   # small gaps between Air Force assignments
            if z is None: Wd-=28
            short=' short' if Wd<len(lab.replace('&middot;','.').replace('&ndash;','-'))*6.6+20 else ''
            now=' now' if z is None else ''
            tipt=f'<b>{t}</b>{o}<i>{yrs}</i>'.replace('"','&quot;')
            bars+=f'<button class="tls-bar {l}{short}{now} {extra}" style="left:{L:.0f}px;width:{Wd:.0f}px;animation-delay:{i*90}ms" data-tip="{tipt}" aria-label="{t}, {o}, {yrs}"><span class="lab">{lab}</span></button>'
        rows.append(f'<div class="tls-row">{bars}</div>')
    years=list(range(2012,2025))
    grid=''.join(f'<i style="left:{x(y):.0f}px"></i>' for y in years)+f'<i style="left:{x(YEND):.0f}px"></i>'
    axis=''.join(f'<span style="left:{x(y):.0f}px">{y}</span>' for y in years)+f'<span class="now" style="left:{x(YEND)+NOW_W/2:.0f}px">Present</span>'
    return f'''<div class="tls">
  <div class="tls-lanes"><div>Air Force Service</div><div>Education</div><div>Research and Policy</div><div></div></div>
  <div class="tls-view" tabindex="0" aria-label="Experience timeline, scroll for earlier years"><div class="tls-in" style="width:{W:.0f}px"><div class="tls-grid">{grid}</div>{"".join(rows)}<div class="tls-axis">{axis}</div></div></div>
  <div class="tls-fade"></div>
  <div class="tls-hint"><button class="back" type="button">&larr; Earlier years</button><button class="fwd" type="button">Back to present &rarr;</button></div>
</div>'''+tlv()
def tlv():
    # Phone layout: a vertical list, newest first, colored by lane (shown under 700px instead of the scroller)
    LN={'svc':'Air Force Service','edu':'Education','pol':'Research and Policy'}
    items=''
    for r in sorted(ROLES,key=lambda r:-r[0]):
        a,z,l,lab,t,o,yrs=r[:7]
        s0=int(a); s1='Present' if z is None else int(z-0.01)
        span=f'{s0}' if s1==s0 else f'{s0}&ndash;{s1}'
        items+=f'<li class="{l}"><span class="y">{span}</span><div><b>{t}</b><span class="o">{o}</span></div></li>'
    key=''.join(f'<span class="{k}"><i></i>{v}</span>' for k,v in LN.items())
    more=len(ROLES)-5
    btn=f'<button class="tlv-more" type="button" aria-expanded="false" onclick="var t=this.parentNode;t.classList.toggle(\'open\');this.setAttribute(\'aria-expanded\',t.classList.contains(\'open\'))"><span class="a">Show {more} earlier roles</span><span class="b">Show fewer</span></button>'
    return f'\n<div class="tlv"><div class="tlv-key">{key}</div><ol>{items}</ol>{btn}</div>'
open('/home/user/ryangrunwald.com/mockups/tlscroll-fragment.html','w').write(frag())
print('width',W)
