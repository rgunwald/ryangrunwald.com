# Guilloché background for the GW (points tracker) tile: banknote-style wave bands plus a rosette.
import math
W,H=800,300
out=[]
# wave bands
for i in range(26):
    ph=i*0.32; amp=10+6*math.sin(i*0.5)
    pts=[]
    for x in range(0,W+1,8):
        y=H*0.5+amp*math.sin(x/58+ph)+18*math.sin(x/170+ph*0.5)+(i-13)*7.5
        pts.append(f'{x},{y:.1f}')
    out.append(f'<polyline class="w" points="{" ".join(pts)}"/>')
# rosette
cx,cy,R=W*0.8,H*0.5,118
for k in range(36):
    ph=k*2*math.pi/36; pts=[]
    for j in range(0,721):
        t=j/720*2*math.pi
        r=R*(0.62+0.18*math.sin(9*t+ph)+0.08*math.sin(23*t-ph*2))
        pts.append(f'{cx+r*math.cos(t):.1f},{cy+r*math.sin(t):.1f}')
    out.append(f'<polyline class="r" points="{" ".join(pts[::2])}"/>')
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMaxYMid slice"><style>polyline{{fill:none;stroke:#2b4f8e;stroke-width:.6}}.w{{opacity:.45}}.r{{opacity:.7;stroke-width:.5}}</style>{"".join(out)}</svg>'''
open('/home/user/ryangrunwald.com/mockups/gw-bg.svg','w').write(svg)
print(len(svg))
