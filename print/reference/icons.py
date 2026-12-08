"""Gourmet Gatherings icon set. Every icon is a 24x24 glyph drawn in currentColor.
S(...) = stroked element, everything else is filled."""
import math
def S(d,w=1.8): return f'<path d="{d}" fill="none" stroke="currentColor" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def E(cx,cy,rx,ry,rot=0): return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"'+(f' transform="rotate({rot} {cx} {cy})"' if rot else '')+'/>'
def C(cx,cy,r): return f'<circle cx="{cx}" cy="{cy}" r="{r}"/>'
def R(x,y,w,h,rx=0,rot=None): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}"'+(f' transform="rotate({rot})"' if rot else '')+'/>'
def P(d,eo=False): return f'<path d="{d}"'+(' fill-rule="evenodd"' if eo else '')+'/>'
def star5(cx=12,cy=12.6,R_=10,r=4.3):
    pts=[]
    for i in range(10):
        a=-math.pi/2+i*math.pi/5; rr=R_ if i%2==0 else r
        pts.append(f"{cx+rr*math.cos(a):.2f} {cy+rr*math.sin(a):.2f}")
    return P("M"+"L".join(pts)+"Z")
def shell():
    o=""
    for i in range(5):
        a0=math.radians(-158+i*28); a1=math.radians(-158+i*28+23)
        o+=P(f"M12 20.5L{12+11.5*math.cos(a0):.2f} {20.5+11.5*math.sin(a0):.2f}A11.5 11.5 0 0 1 {12+11.5*math.cos(a1):.2f} {20.5+11.5*math.sin(a1):.2f}Z")
    return o+R(9.2,19.6,5.6,2.6,1.2)
FLAME="M12 2c1 4 5.2 5.6 5.2 11.2a5.2 5.2 0 0 1-10.4 0c0-2.6 1.2-3.9 2-5.1.3 2 1.2 2.7 1.9 2.9C10.2 8.6 10.6 5 12 2z"
WHEAT=S("M12 22V9",1.7)+E(12,4.6,1.8,3.1)+E(8.6,8.2,1.7,3,-38)+E(15.4,8.2,1.7,3,38)+E(8.6,13,1.7,3,-38)+E(15.4,13,1.7,3,38)+E(8.6,17.8,1.7,3,-38)+E(15.4,17.8,1.7,3,38)
BOTTLE=R(9.4,1.8,5.2,2,0.6)+P("M9.6 4.6h4.8v1.6l2.3 3.3V20a2 2 0 0 1-2 2H9.3a2 2 0 0 1-2-2V9.5l2.3-3.3z")
FISH=E(10,12,7.4,4.6)+P("M15.8 12l6.2-4.8v9.6z")
POT=R(5,10.2,14,10.3,2.2)+R(2.2,11.8,3.4,2.2,1)+R(18.4,11.8,3.4,2.2,1)+R(4.2,7.4,15.6,1.9,0.95)+C(12,5.6,1.6)
BOWL=P("M2.8 10.5h18.4c0 5.2-4.1 9-9.2 9s-9.2-3.8-9.2-9z")+R(8.6,19.6,6.8,1.9,0.9)
GLASS_STEM=R(11.2,12,1.6,7.6)+R(7.4,19.4,9.2,1.9,0.95)
ICONS={
 # ingredients
 'staple':WHEAT,
 'dairy':BOTTLE,
 'meat':E(14.4,9.2,6.4,5.2,-40)+S("M9.6 14.2L5.6 18.2",2.8)+C(4.4,17.2,2)+C(6.8,19.6,2),
 'veg':P("M12 22.5L7.2 10.2Q12 7 16.8 10.2Z")+E(12,5,1.4,3.4)+E(8.8,6,1.3,3.2,-34)+E(15.2,6,1.3,3.2,34),
 'fruit':P("M12 8.4c-1.9-1.7-6.8-1.4-6.8 4.1 0 4.8 3.1 9.1 5.2 9.1.8 0 1.1-.5 1.6-.5s.8.5 1.6.5c2.1 0 5.2-4.3 5.2-9.1 0-5.5-4.9-5.8-6.8-4.1z")+S("M12 8V4.6",1.7)+E(14.8,4.4,2.5,1.25,-28),
 'spice':P("M7.2 7c-1.6 5.6 2.2 12.6 12.6 14-4.6-3.6-6.2-8.2-6.2-13.6z")+S("M6.6 7.2c1.8-2 5.6-2.2 7.6.2",2)+S("M10.4 5.6c0-1.6.6-2.6 2.2-3.4",1.8),
 'alcohol':P("M6.8 2.8h10.4c0 5.8-2.1 9.6-5.2 9.6s-5.2-3.8-5.2-9.6z")+GLASS_STEM,
 'wild':P("M12 1.8l2.7 7.5 7.5 2.7-7.5 2.7-2.7 7.5-2.7-7.5L1.8 12l7.5-2.7z"),
 # stations
 'stove':P(FLAME)+R(5,20,14,2.1,1),
 'oven':P("M5.5 3h13A2.5 2.5 0 0 1 21 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.500v-13A2.5 2.5 0 0 1 5.5 3zM7 10.5v7h10v-7zM7.5 5.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4zM12 5.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4zM16.5 5.3a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 1 0 0-2.4z",True),
 'fryer':P("M5 10h14l-1.6 11.5H6.6z")+R(7.2,3.5,2.2,7.4,0.6)+R(10.9,2,2.2,8.9,0.6)+R(14.6,3.5,2.2,7.4,0.6),
 'icecream':P("M7 12.6h10L12 22.6z")+C(12,7.6,5.4),
 'prep':P("M1.8 14.2C5.4 8.4 12 7 15 7v7.2z")+R(15.7,9.4,6.8,4.8,1.3),
 'bar':R(10,1.8,4,2.6,0.8)+P("M8.6 5.2h6.8l1.6 3.4H7z")+P("M7.1 9.6h9.8L15.6 22H8.4z"),
 'computer':P("M4.8 4h14.4A1.8 1.8 0 0 1 21 5.800v8.4a1.8 1.8 0 0 1-1.8 1.8H4.800A1.8 1.8 0 0 1 3 14.200V5.800A1.8 1.8 0 0 1 4.800 4zM5 6v8h14V6z",True)+R(10.6,16,2.8,3.2)+R(7.4,19,9.2,1.9,0.95),
 'pantry':R(7,2.6,10,3.2,1.1)+R(5.4,6.8,13.2,15,3.2),
 'fridge':P("M8 2h8a2 2 0 0 1 2 2v5H6V4a2 2 0 0 1 2-2zM8 4.400v2.800h1.500V4.400zM6 10.200h12V20a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM8 12.400v4h1.500v-4z",True),
 'fruitbowl':P("M2.8 12h18.4c0 4.6-4.1 8-9.2 8s-9.2-3.4-9.2-8z")+R(8.6,20,6.8,1.8,0.9)+C(8.2,8,3)+C(14.6,7.4,3.6),
 'spicerack':R(8,2.4,8,3.2,1)+P("M7 6.800h10V20a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM9 11v5h6v-5z",True),
 # courses
 'appetizer':S("M4 20L20 4",1.7)+C(8.6,15.4,3.3)+'<rect x="12.2" y="6.8" width="5" height="5" rx="0.8" transform="rotate(45 14.7 9.3)"/>',
 'main':'<circle cx="12" cy="12" r="6.6" fill="none" stroke="currentColor" stroke-width="1.9"/>'+C(12,12,3.1)+S("M2.4 5v14",1.7)+S("M21.6 5v14",1.7),
 'side':P("M2.8 12.500h18.400c0 4.800-4.100 8-9.200 8s-9.200-3.200-9.200-8z")+R(8.6,20.400,6.8,1.8,0.9)+S("M9 3.200c-1.200 1.600 1.200 2.800 0 4.600",1.7)+S("M14.600 3.200c-1.200 1.600 1.200 2.800 0 4.600",1.7),
 'dessert':P("M6.800 13.200h10.400l-1.400 8.600H8.200z")+P("M5.200 12.400c0-4.200 3.100-6.800 6.800-6.800s6.800 2.600 6.800 6.800z")+C(12,3.900,1.900),
 'drink':P("M3.600 3.600h16.800L12 12.800z")+GLASS_STEM,
 # allergens
 'peanut':C(9.4,8.4,4.9)+C(14.6,15.6,4.9)+'<rect x="8.6" y="8" width="6.8" height="8" transform="rotate(-36 12 12)"/>',
 'treenut':P("M4.800 10.200c0-4.200 3.300-6.400 7.200-6.400s7.200 2.200 7.200 6.400z")+P("M6.200 11.600h11.600c0 5.200-2.600 9.800-5.800 10.900-3.200-1.100-5.800-5.700-5.800-10.900z")+R(11.250,1.300,1.500,3.200,0.5),
 'egg':P("M12 2.400c3.600 0 7.200 6.200 7.200 11.300a7.200 7.200 0 0 1-14.400 0c0-5.100 3.600-11.300 7.200-11.300z"),
 'soy':'<ellipse cx="12" cy="12" rx="10" ry="4.6" transform="rotate(-35 12 12)" fill="none" stroke="currentColor" stroke-width="1.7"/>'+C(7.7,15,2.1)+C(12,12,2.1)+C(16.3,9,2.1),
 'fish':FISH,
 'shellfish':shell(),
 'milk':BOTTLE,
 'wheat':WHEAT,
 # diets
 'vegan':S("M12 22.200v-9",1.8)+P("M12 14.800c-5.400 0-8.600-3.200-8.600-8.600 5.400 0 8.600 3.200 8.600 8.600z")+P("M12 12.200c0-5.400 3.200-8.600 8.600-8.600 0 5.400-3.200 8.600-8.600 8.600z"),
 'vegetarian':P("M5.600 18.400c0-8.800 4.800-13.600 13.600-13.600 0 8.800-4.800 13.600-13.600 13.600z")+S("M6.200 17.800L3 21",1.9),
 'pescatarian':FISH,
 'omnivore':E(14.4,9.2,6.4,5.2,-40)+S("M9.6 14.2L5.6 18.2",2.8)+C(4.4,17.2,2)+C(6.8,19.6,2),
 # timing
 'prepared':POT,
 'served':P("M3.400 17.200a8.600 8.600 0 0 1 17.200 0z")+R(2,18.200,20,2.100,1)+C(12,6.600,1.700),
 'endnight':P("M20.400 14.600A8.800 8.800 0 1 1 9.400 3.600a7.200 7.200 0 0 0 11 11z"),
 # reactions and misc
 'loves':P("M12 21.200s-8.400-5.500-8.400-11.700C3.600 6.300 6.100 4.200 8.800 4.200c1.700 0 2.800.900 3.200 1.700.400-.800 1.500-1.700 3.200-1.700 2.700 0 5.200 2.100 5.200 5.300 0 6.200-8.400 11.700-8.400 11.700z"),
 'wont':'<circle cx="12" cy="12" r="8.600" fill="none" stroke="currentColor" stroke-width="2.300"/>'+S("M6 18L18 6",2.3),
 'chef':C(7.400,9,4.100)+C(12,7,4.700)+C(16.600,9,4.100)+R(7,11.400,10,8.800,1.200)+'',
 'search':'<circle cx="10.4" cy="10.4" r="6.200" fill="none" stroke="currentColor" stroke-width="2.300"/>'+S("M15.200 15.200L21 21",2.8),
 'theme':P("M7 2.800h10v5.400a5 5 0 0 1-10 0z")+S("M7 4.800H4.200c0 3 1.200 4.600 3.300 5",1.6)+S("M17 4.800h2.800c0 3-1.200 4.600-3.300 5",1.6)+R(11,13,2,4.400)+R(7.400,17.400,9.200,2.600,1),
 'star':star5(),
 'marker':R(4.500,4.500,15,15,3),
 'pot':POT,
 'firstplayer':P("M12 2.500l2.800 6 6.600.800-4.900 4.500 1.300 6.500L12 17.100l-5.800 3.200 1.300-6.500L2.600 9.300l6.600-.800z"),
}
def icon(name,x=0,y=0,size=24,color="#000"):
    s=size/24
    return f'<g transform="translate({x},{y}) scale({s})" color="{color}" fill="{color}">{ICONS[name]}</g>'
def svg_file(name):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">{ICONS[name]}</svg>\n'
if __name__=="__main__":
    import os
    here=os.path.dirname(os.path.abspath(__file__)); out=os.path.join(here,"..","icons"); os.makedirs(out,exist_ok=True)
    for n in ICONS: open(os.path.join(out,n+".svg"),"w").write(svg_file(n))
    names=list(ICONS); cols=8; cell=110
    rows=(len(names)+cols-1)//cols
    o=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {cols*cell} {rows*cell}" font-family="Inter" width="{cols*cell}"><rect width="100%" height="100%" fill="#FBF6EC"/>'
    for i,n in enumerate(names):
        x=(i%cols)*cell; y=(i//cols)*cell
        o+=icon(n,x+31,y+16,48,"#2B2118")+icon(n,x+84,y+44,14,"#2B2118")+f'<text x="{x+55}" y="{y+86}" font-size="11" text-anchor="middle" fill="#2B2118">{n}</text>'
    o+='</svg>'
    open(os.path.join(here,"..","out","icon_contact.svg"),"w").write(o)
    print(len(names),"icons")
