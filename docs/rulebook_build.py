# -*- coding: utf-8 -*-
INK="#2B2118"; CREAM="#FBF6EC"; RED="#C8402F"; GREEN="#4F7A4A"; MUST="#E0A526"; PLUM="#6D4C7D"; WOOD="#E9D8BD"; LINE="#CDBB9C"
COURSE={'appetizer':('#F2A65A','#8A4B08'),'main':('#D9605A','#7A1712'),'side':('#8DBF78','#2F5E1F'),'dessert':('#6D9EEB','#123E8C'),'drink':('#A99AD0','#3A2470')}
ING={'staple':('#F2CF3B','#7A6200','St'),'dairy':('#FFFFFF','#555','Da'),'meat':('#E0564F','#fff','Me'),'veg':('#5DB85B','#fff','Ve'),'fruit':('#F27DB5','#fff','Fr'),'spice':('#F08A2B','#fff','Sp'),'alcohol':('#3A3A3A','#fff','Al'),'wild':('#8E5CC7','#fff','W')}
PCOL={'Maya':'#C8402F','Theo':'#2F6FB0','Jo':'#E0A526','Sam':'#4F7A4A'}

def tok(x,y,kind,r=9,fs=None):
    f,t,l=ING[kind]; fs=fs or r*0.95
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" stroke="{INK}" stroke-width="0.9"/><text x="{x}" y="{y+fs*0.36}" font-size="{fs}" font-weight="700" text-anchor="middle" fill="{t}">{l}</text>'
def marker(x,y,col,s=8):
    return f'<rect x="{x-s/2}" y="{y-s/2}" width="{s}" height="{s}" rx="1.6" fill="{col}" stroke="{INK}" stroke-width="0.7"/>'
def pawn(x,y,col,s=1.0):
    return f'<g transform="translate({x},{y}) scale({s})"><path d="M-7 14 L-5 0 Q-11 -2 -9 -9 Q-6 -15 0 -13 Q6 -15 9 -9 Q11 -2 5 0 L7 14 Z" fill="{col}" stroke="{INK}" stroke-width="1"/></g>'
def wrap(text,n):
    out=[];cur=""
    for w in text.split():
        if len(cur)+len(w)+1>n and cur: out.append(cur);cur=w
        else: cur=(cur+" "+w).strip()
    if cur: out.append(cur)
    return out
def tlines(x,y,text,n,fs,lh=None,anchor="start",fill=INK,weight="400",style="normal",fam="Inter"):
    lh=lh or fs*1.25
    return "".join(f'<text x="{x}" y="{y+i*lh}" font-size="{fs}" text-anchor="{anchor}" fill="{fill}" font-weight="{weight}" font-style="{style}" font-family="{fam}">{l}</text>' for i,l in enumerate(wrap(text,n)))

def recipe(x,y,name,sub,course,pts,station,cost,tags,power=None,quote="",s=1.0,callouts=False):
    AH=96 if not (power and quote) else 73
    bg,dk=COURSE[course]; W,H=170,238
    o=f'<g transform="translate({x},{y}) scale({s})">'
    o+=f'<rect width="{W}" height="{H}" rx="9" fill="#fff" stroke="{INK}" stroke-width="1.3"/>'
    o+=f'<path d="M0 9 Q0 0 9 0 H118 L134 22 H0 Z" fill="{bg}"/><text x="9" y="15.5" font-size="9.5" font-weight="700" fill="#fff" letter-spacing="1">{course.upper()}</text>'
    o+=f'<text x="{W-12}" y="31" font-size="30" font-weight="700" font-family="Lora" font-style="italic" text-anchor="end" fill="{dk}">{pts}</text>'
    o+=tlines(9,38,name,17,12.5,13.5,fill=dk,weight="700",fam="Lora")
    ny=38+13.5*(len(wrap(name,17))-1)
    o+=f'<text x="9" y="{ny+11}" font-size="7.5" fill="{dk}" font-style="italic">{sub}</text>'
    # art placeholder
    o+=f'<rect x="9" y="{ny+17}" width="{W-18}" height="{AH-(ny-38)}" rx="6" fill="{bg}" opacity="0.18"/><ellipse cx="{W/2}" cy="{ny+17+(AH-(ny-38))/2+2}" rx="42" ry="{(AH-(ny-38))/2-9}" fill="#fff" stroke="{bg}" stroke-width="2"/><ellipse cx="{W/2}" cy="{ny+17+(AH-(ny-38))/2+2}" rx="26" ry="{(AH-(ny-38))/2-18}" fill="{bg}" opacity="0.55"/>'
    # power box
    py=152
    if power and quote:
        o+=tlines(W/2,138,quote,48,6.2,7.2,anchor="middle",style="italic",fill="#6b5b4a")
    if power:
        o+=f'<rect x="9" y="{py}" width="{W-18}" height="34" rx="5" fill="{CREAM}" stroke="{LINE}"/>'
        o+=f'<text x="14" y="{py+11}" font-size="7.6" font-weight="700" fill="{RED}">{power[0]}</text>'
        o+=tlines(14,py+20.5,power[1],44,6.6,7.6)
    else:
        o+=tlines(W/2,py+14,quote,40,7,8.6,anchor="middle",style="italic",fill="#6b5b4a")
    # cost strip
    cy=192
    o+=f'<rect x="0" y="{cy}" width="{W}" height="24" fill="{bg}" opacity="0.22"/>'
    cx=14
    for k,n in cost:
        for _ in range(n): o+=tok(cx,cy+12,k,8,7); cx+=18
    o+=f'<rect x="{W-58}" y="{cy}" width="58" height="24" fill="{bg}"/><text x="{W-29}" y="{cy+15.5}" font-size="8.5" font-weight="700" text-anchor="middle" fill="#fff">{station}</text>'
    o+=f'<text x="{W-64}" y="{cy+16}" font-size="11" text-anchor="end" fill="{dk}">→</text>'
    o+=f'<text x="9" y="{H-8}" font-size="6.8" fill="#5a4a3a">{tags}</text>'
    o+='</g>'
    return o
def guest(x,y,name,loves,wont=None,marks=(),s=1.0,tag=""):
    W,H=128,150
    o=f'<g transform="translate({x},{y}) scale({s})"><rect width="{W}" height="{H}" rx="9" fill="#fff" stroke="{INK}" stroke-width="1.3"/>'
    o+=f'<rect width="{W}" height="26" rx="9" fill="{PLUM}"/><rect y="14" width="{W}" height="12" fill="{PLUM}"/><text x="{W/2}" y="17.5" font-size="10.5" font-weight="700" font-family="Lora" text-anchor="middle" fill="#fff">{name}</text>'
    o+=f'<circle cx="24" cy="48" r="13" fill="{WOOD}" stroke="{INK}" stroke-width="0.8"/><circle cx="24" cy="44" r="5" fill="{INK}" opacity="0.55"/><path d="M13 56 Q24 46 35 56" fill="{INK}" opacity="0.55"/>'
    o+=f'<text x="44" y="41" font-size="7" font-weight="700" fill="{GREEN}">♥ LOVES</text>'+tlines(44,50,loves,21,6.8,7.8)
    if wont:
        o+=f'<text x="9" y="78" font-size="7" font-weight="700" fill="{RED}">✕ WON\'T HAVE</text>'+tlines(9,87,wont,30,6.8,7.8)
    o+=f'<rect x="8" y="104" width="{W-16}" height="38" rx="5" fill="{CREAM}" stroke="{LINE}" stroke-dasharray="3 2"/><text x="{W/2}" y="113" font-size="5.8" text-anchor="middle" fill="#8a7a66">FAVOR MARKERS</text>'
    mx=16;my=124
    for col,n in marks:
        for _ in range(n):
            o+=marker(mx,my,col,9); mx+=12
            if mx>W-14: mx=16; my+=11
        mx+=4
    if tag: o+=f'<text x="{W/2}" y="{H+13}" font-size="9.5" font-weight="700" text-anchor="middle" fill="{RED}">{tag}</text>'
    return o+'</g>'

def board():
    W,H=1000,636
    o=f'<svg viewBox="0 0 {W} {H}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter">'
    o+=f'<rect width="{W}" height="{H}" rx="18" fill="{WOOD}" stroke="{INK}" stroke-width="2"/>'
    o+=f'<rect x="14" y="14" width="606" height="466" rx="14" fill="#F6ECD9" stroke="{LINE}" stroke-width="1.5"/><text x="30" y="41" font-family="Lora" font-size="22" font-weight="700" fill="{INK}">The Kitchen</text>'
    def st(x,y,w,h,name,act,col,spots,plus=0):
        s=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="10" fill="#fff" stroke="{col}" stroke-width="2.5"/><rect x="{x}" y="{y}" width="{w}" height="24" rx="10" fill="{col}"/><rect x="{x}" y="{y+12}" width="{w}" height="12" fill="{col}"/><text x="{x+9}" y="{y+17.5}" font-size="13" font-weight="700" fill="#fff">{name}</text>'
        s+=tlines(x+9,y+40,act,int(w/6.0),10.5,12.5)
        for i in range(spots+plus):
            cx=x+19+i*27; cy=y+h-16
            s+=f'<circle cx="{cx}" cy="{cy}" r="10.5" fill="{CREAM}" stroke="{col}" stroke-width="1.6" {"stroke-dasharray=\'3 2\'" if i>=spots else ""}/>'
            if i>=spots: s+=f'<text x="{cx}" y="{cy+3.5}" font-size="9" font-weight="700" text-anchor="middle" fill="{col}">4+</text>'
        return s
    h=96
    o+=st(30,54,170,h,"PANTRY","Take 2 staples","#C9A40F",1,1)
    o+=st(212,54,190,h,"REFRIGERATOR","Take 1 meat or 1 dairy","#D9605A",3,2)
    o+=st(414,54,190,h,"BAR","Take 1 alcohol, then you may prepare 1 Bar recipe","#3A3A3A",1,1)
    o+=st(30,160,170,h,"FRUIT BOWL","Take 1 fruit","#E0589A",2)
    o+=st(212,160,190,h,"PREP STATION","Take 1 vegetable, then you may prepare 1 Prep recipe","#4FA24D",2,1)
    o+=st(414,160,190,h,"SPICE RACK","Take 1 spice","#E07A1A",1,1)
    o+=st(30,266,136,h,"STOVE","Prepare 1 Stove recipe","#7A6A58",2)
    o+=st(176,266,136,h,"OVEN","Prepare 1 Oven recipe","#7A6A58",2)
    o+=st(322,266,136,h,"DEEP FRYER","Prepare 1 Fryer recipe","#7A6A58",1)
    o+=st(468,266,136,h,"ICE CREAM","Prepare 1 Ice Cream recipe","#7A6A58",1)
    o+=st(30,372,220,h,"COMPUTER","Take 1 wild ingredient, then Search for a recipe","#6D4C7D",1)
    o+=f'<text x="264" y="386" font-size="13" font-weight="700" fill="{INK}">RECIPE MARKET</text>'
    for i in range(5): o+=f'<rect x="{264+i*58}" y="394" width="50" height="72" rx="5" fill="#fff" stroke="{LINE}" stroke-width="1.4" stroke-dasharray="4 3"/>'
    o+=f'<rect x="556" y="394" width="50" height="72" rx="5" fill="{RED}" stroke="{INK}"/><text x="581" y="434" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">DECK</text>'
    o+=f'<rect x="634" y="14" width="352" height="466" rx="14" fill="#F3E3E0" stroke="{LINE}" stroke-width="1.5"/><text x="650" y="41" font-family="Lora" font-size="22" font-weight="700" fill="{INK}">The Table</text>'
    o+=f'<ellipse cx="810" cy="240" rx="88" ry="135" fill="#fff" stroke="{INK}" stroke-width="1.6"/><ellipse cx="810" cy="240" rx="74" ry="119" fill="none" stroke="{LINE}" stroke-dasharray="4 4"/>'
    o+=f'<text x="810" y="232" font-size="11.5" text-anchor="middle" fill="#8a7a66">dishes are served</text><text x="810" y="247" font-size="11.5" text-anchor="middle" fill="#8a7a66">to everyone here</text>'
    seats=[(656,72),(656,206),(656,340),(908,72),(908,206),(908,340),(782,400)]
    for i,(sx,sy) in enumerate(seats):
        d='' if i<6 else 'stroke-dasharray="4 3"'
        o+=f'<rect x="{sx}" y="{sy}" width="56" height="66" rx="6" fill="{PLUM}" opacity="{0.92 if i<6 else 0.45}" stroke="{INK}" {d}/><text x="{sx+28}" y="{sy+30}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">GUEST</text><text x="{sx+28}" y="{sy+44}" font-size="9.5" text-anchor="middle" fill="#fff">seat {i+1}</text>'
    T=36
    o+=f'<rect x="14" y="{456+T}" width="972" height="130" rx="14" fill="#fff" stroke="{LINE}" stroke-width="1.5"/><text x="30" y="{482+T}" font-family="Lora" font-size="18" font-weight="700" fill="{INK}">The Evening</text>'
    labels=["Morning","1","2","3","4","5","6","7"]; x0=150; step=100
    bands=[(0,1,"#B9AE9C","Set up"),(1,3,"#B9AE9C","Prep"),(3,5,COURSE['appetizer'][0],"Appetizers"),(5,7,COURSE['main'][0],"Mains &amp; Sides"),(7,8,COURSE['dessert'][0],"Dessert")]
    for a,b,c,l in bands:
        o+=f'<rect x="{x0+a*step}" y="{534+T}" width="{(b-a)*step-6}" height="20" rx="5" fill="{c}"/><text x="{x0+a*step+((b-a)*step-6)/2}" y="{548.5+T}" font-size="11.5" font-weight="700" text-anchor="middle" fill="#fff">{l}</text>'
    o+=f'<rect x="{x0+3*step}" y="{558+T}" width="{5*step-6}" height="18" rx="5" fill="{COURSE["drink"][0]}"/><text x="{x0+3*step+(5*step-6)/2}" y="{571.5+T}" font-size="11.5" font-weight="700" text-anchor="middle" fill="#fff">Drinks</text>'
    for i,l in enumerate(labels):
        cx=x0+i*step+47
        o+=f'<circle cx="{cx}" cy="{506+T}" r="20" fill="{CREAM}" stroke="{INK}" stroke-width="1.5"/><text x="{cx}" y="{(512 if i else 509.5)+T}" font-size="{17 if i else 8.5}" font-weight="700" font-family="{"Lora" if i else "Inter"}" text-anchor="middle" fill="{INK}">{l}</text>'
    o+=f'<circle cx="{x0+47}" cy="{506+T}" r="24" fill="none" stroke="{RED}" stroke-width="3"/><text x="30" y="{510+T}" font-size="11" fill="{RED}" font-weight="700">round marker ➜</text>'
    return o+'</svg>'

def svg(w,h,body,width="100%"):
    return f'<svg viewBox="0 0 {w} {h}" width="{width}" xmlns="http://www.w3.org/2000/svg" font-family="Inter">{body}</svg>'

SATAY=dict(quote="Savory peanut flavored chicken and spices inside a dumpling",name="Chicken Satay",sub="dumpling",course="main",pts=2,station="STOVE",cost=[('staple',1),('meat',1),('spice',1)],tags="Omnivore · Asia · contains peanut, wheat",power=("SECOND HELPING · when served","One guest who loves this takes 2 markers, not 1."))
MALBEC=dict(name="Malbec",sub="red wine",course="drink",pts=1,station="BAR",cost=[('alcohol',1)],tags="Vegan · North America",power=("PAIRING · when served","Add 1 marker to a guest who loved another dish you served this round."))
VELVET=dict(name="Velvet Chocolate",sub="meringue pie",course="dessert",pts=4,station="OVEN",cost=[('staple',1),('dairy',2)],tags="Vegetarian · Europe · contains egg, milk",power=("HOT FROM THE OVEN · when served","+2 points if you prepared this dish this round."))
EGG=dict(name="Honey-Cured Egg Yolk",sub="on crispy rice",course="appetizer",pts=5,station="STOVE",cost=[('staple',1),('dairy',1),('spice',1)],tags="Vegetarian · Asia · contains egg, soy, wheat",power=("ICEBREAKER · when served","Place 1 marker on a guest where you have none."))
SPUDS=dict(name="Fir Roasted",sub="potatoes",course="side",pts=2,station="OVEN",cost=[('veg',1),('spice',1)],tags="Vegan · North America · no allergens",power=("CROWD-PLEASER · when served","If two or more guests love this, +2 points."))
G={'Kimiko':("Kimiko Nakamura","Asian dishes, not fusions",None),'Lazer':("Lazer Buffington","Mains with meat","Vegan appetizers, mains and sides"),'Herb':("Herb Zelenchukova","Vegetarian or vegan appetizers, mains, sides","Any dish with meat"),'Shelly':("Shelly Carver","Food worth 4 or 5 points","Peanuts"),'Lolly':("Lolly Cooper","Desserts",None),'Blaise':("Blaise Delgado","Appetizers, mains and sides with spice",None)}
def table_row(marks,tags=None,s=0.78,gap=6):
    o="";x=0
    for k in ['Kimiko','Lazer','Herb','Shelly','Lolly','Blaise']:
        n,l,w=G[k]; o+=guest(x,0,n,l,w,[(PCOL[p],c) for p,c in marks.get(k,[])],s,(tags or {}).get(k,"")); x+=128*s+gap
    return svg(x-gap,150*s+(18 if tags else 2),o)

CSS=f"""
@page{{size:8.5in 11in;margin:0}}
*{{box-sizing:border-box}}
html,body{{margin:0;padding:0;background:{CREAM};-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{{font-family:Inter,sans-serif;color:{INK};font-size:9.6pt;line-height:1.42}}
.page{{width:8.5in;height:11in;padding:.55in .62in .6in;position:relative;page-break-after:always;overflow:hidden;background:{CREAM}}}
.page:last-child{{page-break-after:auto}}
h1{{font-family:Lora,serif;font-size:25pt;margin:0 0 4pt;color:{RED};line-height:1.1}}
h2{{font-family:Lora,serif;font-size:14.5pt;margin:13pt 0 4pt;color:{INK};border-bottom:1.5pt solid {MUST};padding-bottom:2pt}}
h3{{font-size:10pt;margin:8pt 0 2pt;text-transform:uppercase;letter-spacing:.06em;color:{GREEN}}}
p{{margin:0 0 5.5pt}} ul,ol{{margin:0 0 6pt;padding-left:15pt}} li{{margin-bottom:2.2pt}}
.lead{{font-size:11pt;line-height:1.45;color:#4a3b2c}}
.cols{{display:flex;gap:.28in}} .cols>div{{flex:1;min-width:0}}
.foot{{position:absolute;bottom:.28in;left:.62in;right:.62in;display:flex;justify-content:space-between;font-size:7.5pt;color:#8a7a66;border-top:.6pt solid {LINE};padding-top:4pt}}
table{{border-collapse:collapse;width:100%;font-size:8.6pt;margin:3pt 0 7pt}}
th{{text-align:left;background:{INK};color:#fff;padding:3.5pt 6pt;font-weight:600}}
td{{padding:3.2pt 6pt;border-bottom:.6pt solid {LINE};vertical-align:top}}
tr:nth-child(even) td{{background:#F5EDDD}}
.sc{{background:#fff;border:1.2pt solid {INK};border-radius:9pt;padding:9pt 11pt 8pt;margin:8pt 0;position:relative}}
.sc .tag{{display:inline-block;background:{RED};color:#fff;font-weight:700;font-size:7.6pt;letter-spacing:.08em;padding:2pt 7pt;border-radius:20pt;text-transform:uppercase;margin-bottom:4pt}}
.sc h4{{font-family:Lora,serif;font-size:12pt;margin:0 0 4pt}}
.learn{{background:#EEF4EA;border-left:3pt solid {GREEN};padding:5pt 8pt;margin-top:6pt;font-size:9pt;border-radius:0 5pt 5pt 0}}
.learn b{{color:{GREEN}}}
.note{{background:#FFF6DC;border-left:3pt solid {MUST};padding:5pt 8pt;margin:6pt 0;font-size:9pt;border-radius:0 5pt 5pt 0}}
.pw{{display:grid;grid-template-columns:1fr 1fr;gap:6pt 10pt;margin:4pt 0}}
.pw div{{background:#fff;border:.8pt solid {LINE};border-radius:6pt;padding:5pt 8pt;font-size:8.8pt}}
.pw b{{color:{RED}}} .pw i{{color:#8a7a66;font-style:normal;font-size:7.6pt;text-transform:uppercase;letter-spacing:.05em}}
.cap{{font-size:7.8pt;color:#7a6a58;text-align:center;margin-top:2pt}}
.big{{font-family:Lora,serif;font-weight:700;color:{RED}}}
.kv td:first-child{{font-weight:600;white-space:nowrap}}
"""
def page(n,body,title="Gourmet Gatherings · Rulebook · playtest draft v0.2"):
    return f'<section class="page">{body}<div class="foot"><span>{title}</span><span>{n}</span></div></section>'

# ---------- cover
cov=f'<svg viewBox="0 0 600 430" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Inter"><ellipse cx="300" cy="215" rx="255" ry="160" fill="{WOOD}" stroke="{INK}" stroke-width="2.5"/><ellipse cx="300" cy="215" rx="235" ry="142" fill="none" stroke="{LINE}" stroke-width="1.5" stroke-dasharray="6 5"/>'
import math
cols=[COURSE['appetizer'][0],COURSE['main'][0],COURSE['side'][0],COURSE['dessert'][0],COURSE['drink'][0],COURSE['main'][0],COURSE['appetizer'][0],COURSE['dessert'][0]]
for i in range(8):
    a=i*math.pi/4+0.2; cx=300+185*math.cos(a); cy=215+105*math.sin(a)
    cov+=f'<circle cx="{cx:.0f}" cy="{cy:.0f}" r="30" fill="#fff" stroke="{INK}" stroke-width="1.6"/><circle cx="{cx:.0f}" cy="{cy:.0f}" r="18" fill="{cols[i]}" opacity=".85"/>'
    px=300+262*math.cos(a); py=215+172*math.sin(a)
    cov+=f'<circle cx="{px:.0f}" cy="{py:.0f}" r="15" fill="{PLUM}" stroke="{INK}" stroke-width="1.2"/>'
cov+=f'<ellipse cx="300" cy="215" rx="70" ry="42" fill="#fff" stroke="{INK}" stroke-width="1.6"/><ellipse cx="300" cy="215" rx="48" ry="26" fill="{MUST}" opacity=".85"/>'
for dx,c in [(-30,'#C8402F'),(-10,'#2F6FB0'),(10,'#E0A526'),(30,'#4F7A4A')]: cov+=marker(300+dx,215,c,13)
cov+='</svg>'
P=[]
P.append(f'''<section class="page" style="background:{CREAM};padding-top:1.1in;text-align:center">
<div style="font-size:9pt;letter-spacing:.3em;text-transform:uppercase;color:{GREEN};font-weight:700">A dinner party game for 2–5 co-hosts</div>
<div style="font-family:Lora,serif;font-size:54pt;font-weight:700;color:{RED};line-height:1.02;margin:10pt 0 2pt">Gourmet<br>Gatherings</div>
<div style="font-family:Lora,serif;font-style:italic;font-size:14pt;color:#4a3b2c;margin-bottom:16pt">Cook the menu. Read the table. Be the dish they talk about.</div>
<div style="width:6.1in;margin:0 auto">{cov}</div>
<div style="display:flex;justify-content:center;gap:.5in;margin-top:20pt;font-size:10.5pt"><div><span class="big" style="font-size:17pt">2–5</span><br>players</div><div><span class="big" style="font-size:17pt">60</span><br>minutes</div><div><span class="big" style="font-size:17pt">10+</span><br>ages</div></div>
<div style="margin-top:26pt;font-size:8.5pt;color:#8a7a66">Rulebook · playtest draft v0.2 · November 2026 · working title</div></section>''')

# ---------- p2 overview + components
comp=""
x=14
for k,lab in [('staple','Staple'),('dairy','Dairy'),('meat','Meat'),('veg','Vegetable'),('fruit','Fruit'),('spice','Spice'),('alcohol','Alcohol'),('wild','Wild')]:
    comp+=tok(x+14,22,k,13,10)+f'<text x="{x+14}" y="50" font-size="8" text-anchor="middle" fill="{INK}">{lab}</text>'; x+=58
comp+=f'<line x1="478" y1="6" x2="478" y2="56" stroke="{LINE}"/>'
x=500
for c in ['#C8402F','#2F6FB0','#E0A526','#4F7A4A','#6D4C7D']: comp+=pawn(x,22,c,1.0); x+=24
comp+=f'<text x="548" y="50" font-size="8" text-anchor="middle" fill="{INK}">Chef tokens</text>'
x=640
for c in ['#C8402F','#2F6FB0','#E0A526','#4F7A4A','#6D4C7D']: comp+=marker(x,22,c,13); x+=19
comp+=f'<text x="678" y="50" font-size="8" text-anchor="middle" fill="{INK}">Favor markers</text>'
P.append(page(2,f'''<h1>Tonight, you are hosting</h1>
<p class="lead">You and your friends are throwing a dinner party together. You share one kitchen, one table and one guest list. Everybody wants the evening to go well, and everybody quietly wants their own dish to be the one the guests rave about.</p>
<div class="cols"><div>
<h2>The game in one minute</h2>
<p>Over a Morning and seven rounds, you send your chefs around the kitchen to <b>gather ingredients</b> and <b>prepare recipes</b>. When a course begins, you <b>serve</b> your dishes to the whole table.</p>
<p>Every guest reacts to every dish. A guest who loves it takes one of your <b>favor markers</b>. A guest who can't eat it hands one back.</p>
<p>At the end of the night you score the points printed on the dishes you served, plus points for each guest whose favorite chef you became. The most points wins.</p>
<h2>What makes a good host</h2>
<ul><li><b>Read the table.</b> The same dish is a hit with one guest list and a miss with another.</li><li><b>Mind the clock.</b> Each course is only served for a round or two.</li><li><b>Share the kitchen.</b> There are only so many burners.</li></ul>
</div><div>
<h2>Components</h2>
<table class="kv"><tr><td>1</td><td>Game board: the Kitchen, the Table, the Evening track</td></tr><tr><td>144</td><td>Recipe cards in five courses</td></tr><tr><td>12</td><td>Guest cards</td></tr><tr><td>6</td><td>Chef cards</td></tr><tr><td>20</td><td>Menu Theme cards</td></tr><tr><td>240</td><td>Ingredient tokens: 30 each of 7 ingredients and wild</td></tr><tr><td>25</td><td>Chef tokens: 5 in each of 5 colors</td></tr><tr><td>100</td><td>Favor markers: 20 in each of 5 colors</td></tr><tr><td>1 + 1</td><td>Round marker and first player token</td></tr></table>
</div></div>
<div style="background:#fff;border:.8pt solid {LINE};border-radius:8pt;padding:8pt 10pt 4pt;margin-top:6pt">{svg(740,58,comp)}</div>
<div class="cap">Ingredient tokens are told apart by color and by a two-letter mark, so the game stays readable for color-blind players.</div>
<h2>How to read this rulebook</h2>
<p>Rules are in the main text. <span style="background:{RED};color:#fff;font-weight:700;font-size:7.6pt;padding:1.5pt 6pt;border-radius:20pt;letter-spacing:.06em">SCENARIO</span> boxes walk through a real situation with real cards and end with the lesson to take from it. If you are teaching the game, read the six scenarios aloud and you have taught it.</p>'''))

# ---------- p3 board
P.append(page(3,f'''<h1>The board</h1>
<p>The board has three areas. Chefs work in the <b>Kitchen</b>. Guests sit at the <b>Table</b>. The <b>Evening</b> track shows the round and which courses may be served.</p>
{board()}
<div class="cap">Spaces marked 4+ are used only with four or five players. With five players, seat 7 at the Table is used.</div>
<h2>Kitchen stations</h2>
<table><tr><th>Station</th><th>Spaces (2–3 / 4–5 players)</th><th>When you place a chef here</th></tr>
<tr><td>Pantry</td><td>1 / 2</td><td>Take 2 staples</td></tr><tr><td>Refrigerator</td><td>3 / 5</td><td>Take 1 meat or 1 dairy</td></tr><tr><td>Fruit Bowl</td><td>2 / 2</td><td>Take 1 fruit</td></tr><tr><td>Spice Rack</td><td>1 / 2</td><td>Take 1 spice</td></tr>
<tr><td>Prep Station</td><td>2 / 3</td><td>Take 1 vegetable, then you may prepare 1 Prep recipe</td></tr><tr><td>Bar</td><td>1 / 2</td><td>Take 1 alcohol, then you may prepare 1 Bar recipe</td></tr>
<tr><td>Stove · Oven</td><td>2 / 2 each</td><td>Prepare 1 recipe that needs this station</td></tr><tr><td>Deep Fryer · Ice Cream Maker</td><td>1 / 1 each</td><td>Prepare 1 recipe that needs this station</td></tr>
<tr><td>Computer</td><td>1 / 1</td><td>Take 1 wild ingredient, then Search</td></tr></table>
<p>A <b>wild</b> ingredient can be spent as any one ingredient.</p>'''))

# ---------- p4 cards
def call(x1,y1,x2,y2,t,anchor="end",fs=11,n=26):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{RED}" stroke-width="1.1"/><circle cx="{x2}" cy="{y2}" r="3" fill="{RED}"/>'+tlines(x1+(-5 if anchor=="end" else 5),y1+4,t,n,fs,fs*1.2,anchor=anchor,weight="600")
anat=recipe(232,6,**SATAY,s=1.5)
anat+=call(205,24,262,24,"Course: which rounds it can be served in")
anat+=call(205,68,244,62,"Name")
anat+=call(205,214,262,214,"Tasting line: read it aloud when you serve")
anat+=call(205,262,246,262,"Power, and when it happens")
anat+=call(205,312,246,312,"Ingredients you pay")
anat+=call(515,40,476,40,"Points you score when it is served","start")
anat+=call(515,312,480,312,"Station that prepares it","start")
anat+=call(515,351,440,351,"Tags the guests react to","start")
gst=guest(8,6,*G['Shelly'],[('#C8402F',2),('#2F6FB0',1)],1.35)
gst+=call(205,25,170,25,"Guest","start",10.5,20)+call(205,66,176,66,"Loves: gives you a marker","start",10.5,20)+call(205,118,150,118,"Won't have: takes one of yours back","start",10.5,20)+call(205,172,172,172,"Markers placed so far","start",10.5,20)
chef=f'<g transform="translate(6,6)"><rect width="250" height="160" rx="10" fill="#fff" stroke="{INK}" stroke-width="1.3"/><rect width="250" height="30" rx="10" fill="{MUST}"/><rect y="16" width="250" height="14" fill="{MUST}"/><text x="125" y="21" font-family="Lora" font-size="14" font-weight="700" text-anchor="middle" fill="{INK}">Flavor Renegade</text>{pawn(44,78,"#C8402F",2.4)}{tlines(92,58,"You may spend spice in place of meat or vegetables.",24,11,14)}<text x="14" y="130" font-size="8.5" font-weight="700" fill="{GREEN}">STARTING INGREDIENTS</text>{tok(26,145,"spice",9,7.5)}{tok(48,145,"spice",9,7.5)}{tok(70,145,"spice",9,7.5)}</g>'
P.append(page(4,f"""<h1>The cards</h1>
<h2>Recipe cards</h2>
{svg(720,372,anat)}
<p>A recipe is paid for with ingredients and prepared at one station. Its <b>course</b> decides which rounds it can be served in. Guests react to the course, the tags, the ingredients and the points. About two thirds of recipes also have a <b>power</b>, described on page 8.</p>
<div class="cols"><div style="flex:1.25">
<h2>Guest cards</h2>
{svg(360,215,gst)}
<p>Each guest loves one kind of dish. Some also have something they won't have. Markers stay on the card until the end of the night.</p>
</div><div>
<h2>Chef cards</h2>
{svg(262,172,chef,"88%")}
<p>Your chef gives you one ability for the whole game and your starting ingredients.</p>
<h3>Menu Theme cards</h3>
<p>A goal for your whole menu, such as <i>Sugar Rush: serve 5 desserts</i>. Three are revealed each game.</p>
</div></div>"""))

# ---------- p5 setup
pa=f'<rect x="4" y="4" width="712" height="196" rx="12" fill="#fff" stroke="{LINE}" stroke-width="1.4"/>'
pa+=f'<rect x="18" y="20" width="120" height="78" rx="7" fill="{MUST}" opacity=".9" stroke="{INK}"/><text x="78" y="55" font-size="9.5" font-weight="700" text-anchor="middle">Chef card</text><text x="78" y="68" font-size="7.5" text-anchor="middle">ability · starting ingredients</text>'
for i in range(4): pa+=pawn(34+i*26,128,'#C8402F',1.1)
pa+=f'<text x="72" y="160" font-size="8" text-anchor="middle">4 chef tokens</text>'
for i in range(10): pa+=marker(24+(i%5)*13,174+(i//5)*12,'#C8402F',9)
pa+=f'<text x="118" y="184" font-size="8">20 favor markers</text>'
for i in range(3): pa+=f'<rect x="{168+i*20}" y="{30+i*4}" width="56" height="78" rx="5" fill="{RED}" stroke="{INK}" transform="rotate({-8+i*8} {196+i*20} 70)"/>'
pa+=f'<text x="216" y="132" font-size="9.5" font-weight="700" text-anchor="middle">Hand</text><text x="216" y="144" font-size="7.5" text-anchor="middle">3 recipes, kept secret</text>'
for k,(lab,sub,x0) in enumerate([("Prepared","cooked, waiting for their course",300),("Served: your menu","scored, in the order served",510)]):
    pa+=f'<rect x="{x0}" y="20" width="194" height="92" rx="8" fill="{CREAM}" stroke="{LINE}" stroke-dasharray="5 4"/><text x="{x0+97}" y="132" font-size="9.5" font-weight="700" text-anchor="middle">{lab}</text><text x="{x0+97}" y="144" font-size="7.5" text-anchor="middle">{sub}</text>'
    for i in range(2+k): c=list(COURSE.values())[(i+k*2)%5][0]; pa+=f'<rect x="{x0+12+i*46}" y="30" width="40" height="56" rx="4" fill="#fff" stroke="{INK}"/><rect x="{x0+12+i*46}" y="30" width="40" height="10" rx="4" fill="{c}"/>'
pa+=f'<text x="494" y="68" font-size="18" text-anchor="middle" fill="{RED}">→</text>'
x=310
for k in ['staple','staple','meat','dairy','veg','spice']: pa+=tok(x,178,k,10,8); x+=24
pa+=f'<text x="462" y="182" font-size="8">Your ingredients, in plain view</text>'
P.append(page(5,f'''<h1>Setup</h1>
<ol>
<li><b>Board and supply.</b> Put the board in the middle. Sort the ingredient tokens into a supply beside it.</li>
<li><b>Recipes.</b> Shuffle the recipe cards. Deal 3 to each player as a secret hand. Turn 5 face up in the Recipe Market and leave the deck beside it.</li>
<li><b>Seat the guests.</b> Shuffle the guest cards and deal guests equal to the number of players plus two, face up, into the seats at the Table. Read each one aloud. Return the rest to the box.</li>
<li><b>Menu themes.</b> Shuffle the Menu Theme cards and reveal 3.</li>
<li><b>Chefs.</b> Deal each player 2 chef cards. Keep one. Take its starting ingredients from the supply.</li>
<li><b>Player pieces.</b> Each player takes 5 chef tokens and 20 favor markers in one color. Put one chef token on 0 of the score track. The other four are your chefs.</li>
<li><b>Start.</b> Put the round marker on Morning. Give the first player token to whoever cooked a meal most recently.</li>
</ol>
<h2>Your player area</h2>
{svg(720,204,pa)}
<div class="note"><b>Look at the guests before your recipes.</b> The guests are seated before anyone takes a turn so that every choice you make, from the Morning on, can be made with the table in mind.</div>
<h2>The Morning</h2>
<p>Before round 1, everyone gets a head start. In turn order, each player places <b>all four</b> chefs, one after another, and takes each station's action.</p>
<ul><li>Spaces are not limited in the Morning. Any number of chefs may share a station.</li><li>The Computer is closed in the Morning.</li><li>You may prepare recipes from your hand, but not from the Market.</li></ul>
<p>Then everyone takes their chefs back and round 1 begins. The first player token does not move.</p>'''))

# ---------- p6 rounds, cooking
tl=""
labs=[("1","Prep"),("2","Prep"),("3","Appetizers"),("4","Appetizers"),("5","Mains & Sides"),("6","Mains & Sides"),("7","Dessert")]
cc=["#B9AE9C","#B9AE9C",COURSE['appetizer'][0],COURSE['appetizer'][0],COURSE['main'][0],COURSE['main'][0],COURSE['dessert'][0]]
for i,(n,l) in enumerate(labs):
    x=10+i*100
    tl+=f'<rect x="{x}" y="6" width="92" height="48" rx="8" fill="{cc[i]}"/><text x="{x+46}" y="30" font-family="Lora" font-size="20" font-weight="700" text-anchor="middle" fill="#fff">{n}</text><text x="{x+46}" y="46" font-size="8.5" font-weight="600" text-anchor="middle" fill="#fff">{l.replace("&","&amp;")}</text>'
tl+=f'<rect x="210" y="60" width="492" height="16" rx="6" fill="{COURSE["drink"][0]}"/><text x="456" y="72" font-size="9" font-weight="700" text-anchor="middle" fill="#fff">Drinks may be served in any of these rounds</text><text x="105" y="72" font-size="9" text-anchor="middle" fill="#7a6a58">no serving yet</text>'
s1=f'{recipe(0,0,**SATAY,s=0.8)}'
x=160
s1+=f'<text x="160" y="14" font-size="9" font-weight="700" fill="{INK}">Maya has</text>'+tok(172,32,'staple',10,8)+tok(196,32,'meat',10,8)
s1+=f'<text x="160" y="66" font-size="9" font-weight="700" fill="{INK}">Turn 1: Spice Rack</text>'+pawn(172,86,PCOL['Maya'],0.9)+f'<text x="190" y="90" font-size="11">→</text>'+tok(214,86,'spice',10,8)
s1+=f'<text x="160" y="122" font-size="9" font-weight="700" fill="{INK}">Turn 2: Stove</text>'+pawn(172,142,PCOL['Maya'],0.9)+f'<text x="190" y="146" font-size="11">→</text>'+tok(214,142,'staple',10,8)+tok(238,142,'meat',10,8)+tok(262,142,'spice',10,8)+f'<text x="280" y="146" font-size="8.5">paid to supply</text>'
P.append(page(6,f'''<h1>Playing a round</h1>
{svg(710,80,tl)}
<p>Each of the seven rounds has three phases.</p>
<div class="cols"><div>
<h2>1 · Cooking phase</h2>
<p>Starting with the first player and going clockwise, each player places <b>one chef</b> on an empty space and takes that station's action. Keep going around until everyone has placed all four chefs.</p>
<h3>Gather</h3><p>Take the ingredients shown from the supply. There is no limit to what you can hold.</p>
<h3>Prepare</h3>
<ol><li>Choose a recipe from your hand or the Market that needs this station.</li><li>Pay its ingredients to the supply.</li><li>Put it face up in your Prepared area.</li><li>If it came from your hand, draw 1 from the deck. If it came from the Market, refill the Market.</li><li>If it has a <i>when prepared</i> power, use it now.</li></ol>
<p>At the Bar and the Prep Station you take the ingredient first and may use it straight away.</p>
<h3>Search</h3><p>Draw 3 recipes from the deck. You may swap one of them with a card from your hand. Put the three cards you did not keep on the bottom of the deck.</p>
</div><div>
<h2>2 · Serving phase</h2>
<p>From round 3 on. Players serve to the table in turn order. See the next page.</p>
<h2>3 · Reset</h2>
<ol><li>Everyone takes their chefs back.</li><li>Pass the first player token to the left.</li><li>Move the round marker forward.</li></ol>
<div class="note"><b>A prepared dish is not points yet.</b> It scores only when it is served, and it can only be served during its course. A dish still in your Prepared area when its course ends is wasted.</div>
<div class="sc"><span class="tag">Scenario 1</span><h4>Two turns to make one dish</h4>
{svg(360,192,s1)}
<p>Round 2. Maya holds Chicken Satay and has a staple and a meat. She needs a spice. She places a chef on the Spice Rack, then on her next turn places a chef on the Stove and prepares the dish. It came from her hand, so she draws a new recipe.</p>
<div class="learn"><b>Learn:</b> a main prepared in round 2 waits in your Prepared area until Mains &amp; Sides begin in round 5. Cooking early is safe. It also shows everyone what you are bringing.</div></div>
</div></div>'''))

# ---------- p7 serving
before={'Kimiko':[('Maya',1),('Theo',2)],'Lazer':[('Theo',1)],'Herb':[('Sam',1)],'Shelly':[('Maya',1),('Jo',1)],'Lolly':[('Jo',2)],'Blaise':[('Sam',2)]}
after={'Kimiko':[('Maya',3),('Theo',2)],'Lazer':[('Theo',1),('Maya',1)],'Herb':[('Sam',1)],'Shelly':[('Jo',1)],'Lolly':[('Jo',2)],'Blaise':[('Sam',2),('Maya',1)]}
tags={'Kimiko':'♥ +2 with Second Helping','Lazer':'♥ +1','Herb':'put off, nothing to take','Shelly':'✕ takes 1 back','Lolly':'no reaction','Blaise':'♥ +1'}
P.append(page(7,f'''<h1>Serving to the table</h1>
<p>In the Serving phase, the first player serves, then each other player in turn order. On your turn you may serve <b>any number</b> of your prepared dishes whose course is open this round. Serve them one at a time, in any order you like.</p>
<div class="cols"><div style="flex:1.25">
<h2>For each dish you serve</h2>
<ol><li><b>Announce it.</b> Read the name and the tasting line aloud. Move the card to your Served area.</li>
<li><b>Score its points</b> on the score track.</li>
<li><b>Go around the table.</b> Check the dish against every guest:
<ul><li>A guest who <b>loves</b> it takes one of your favor markers. Put it on their card.</li>
<li>A guest who <b>won't have</b> it hands back one of your markers from their card, if you have one there. This overrides a love.</li>
<li>Every other guest eats happily. Nothing happens.</li></ul></li>
<li><b>Use its power</b> if it has a <i>when served</i> power.</li></ol>
</div><div>
<h2>Good manners</h2>
<ul><li>You only ever lose your <b>own</b> markers. Nobody can remove another chef's.</li><li>A guest who won't have a dish does not cost you points.</li><li>You are never forced to serve. You may hold a dish for a later round of its course.</li><li>There is no limit on markers.</li></ul>
</div></div>
<div class="sc"><span class="tag">Scenario 2</span><h4>One dish, six reactions</h4>
<div class="cols" style="gap:.2in"><div style="flex:0 0 1.3in">{svg(170,238,recipe(0,0,**SATAY))}</div><div>
<p>Round 5. Maya <span style="color:{PCOL['Maya']}">■</span> serves Chicken Satay for 2 points. Before she does, she has one marker on Kimiko and one on Shelly.</p>
<p>Kimiko, Lazer and Blaise love it, so each takes a marker. Herb is put off by meat, but Maya has no marker with him, so nothing happens. Shelly can't eat peanuts and hands Maya's marker back.</p>
<p>Then Second Helping lets Maya choose one guest who loved the dish. She picks Kimiko and overtakes Theo <span style="color:{PCOL['Theo']}">■</span> there.</p></div></div>
<p style="margin:4pt 0 2pt"><b>The table before</b></p>
<div style="width:80%;margin:0 auto">{table_row(before,None,1.0,10)}</div>
<p style="margin:5pt 0 2pt"><b>The table after</b></p>
<div style="width:80%;margin:0 auto">{table_row(after,tags,1.0,10)}</div>
<div class="learn"><b>Learn:</b> a 2-point dish just moved five markers. Check every guest, every time. A "won't have" only hurts where you already have a marker, so serve a risky dish before you invest in that guest, not after.</div></div>'''))

# ---------- p8 powers + chefs
s3=recipe(0,0,**MALBEC,s=0.62)+guest(125,26,*G['Lazer'],[(PCOL['Theo'],1),(PCOL['Maya'],1)],0.62)+f'<text x="222" y="78" font-size="16" fill="{RED}">→</text>'+guest(245,26,*G['Lazer'],[(PCOL['Theo'],1),(PCOL['Maya'],2)],0.62)
P.append(page(8,f'''<h1>Recipe powers</h1>
<p>Powers are printed on the recipe and say when they happen. <i>When prepared</i> powers happen as you cook the dish. <i>When served</i> powers happen after the guests have reacted to it.</p>
<div class="pw">
<div><i>When prepared</i><br><b>Spare Ingredients</b><br>Take 1 ingredient of your choice.</div>
<div><i>When prepared</i><br><b>Quick</b><br>You may prepare another recipe that needs this same station.</div>
<div><i>When served · cocktails</i><br><b>Shaken</b><br>Search for a recipe.</div>
<div><i>When served · wine and beer</i><br><b>Pairing</b><br>Add 1 marker to a guest who loved another dish you served this round.</div>
<div><i>When served</i><br><b>Icebreaker</b><br>Place 1 marker on a guest where you have none.</div>
<div><i>When served</i><br><b>Second Helping</b><br>One guest who loves this dish takes 2 markers, not 1.</div>
<div><i>When served</i><br><b>Crowd-Pleaser</b><br>If two or more guests love this dish, +2 points.</div>
<div><i>When served</i><br><b>Hot from the Oven</b><br>+2 points if you prepared this dish this round.</div>
<div style="grid-column:1/3"><i>End of the night</i><br><b>Twins</b> · Two recipes that belong together name each other. If you served both, each is worth +2 points.</div>
</div>
<div class="cols"><div>
<div class="sc"><span class="tag">Scenario 3</span><h4>The wine goes last</h4>
{svg(330,150,s3)}
<p>Same round. Maya <span style="color:{PCOL['Maya']}">■</span> and Theo <span style="color:{PCOL['Theo']}">■</span> are tied on Lazer. Maya serves Malbec for 1 point. Nobody at this table loves it, but its Pairing power adds a marker to a guest who loved a dish she served this round. Lazer loved the Satay, so she pairs it with him and takes the lead.</p>
<div class="learn"><b>Learn:</b> serve your food first and your drinks last. A cheap drink is how you break a tie.</div></div>
</div><div>
<div class="sc"><span class="tag">Scenario 4</span><h4>The last-round oven</h4>
<div class="cols" style="gap:.12in"><div style="flex:0 0 1.05in">{svg(170,238,recipe(0,0,**VELVET))}</div><div>
<p>Round 7, Dessert. Jo has held Velvet Chocolate in hand all evening with the ingredients ready, hoping for the +2. The Oven has two spaces. Jo is third in turn order, and the first two players each send a chef to the Oven.</p><p>The Oven is full. The pie is never prepared and scores nothing.</p></div></div>
<div class="learn"><b>Learn:</b> Hot from the Oven is a bet on turn order. Preparing it in round 6 was a certain 4 points and two markers. Know who holds the first player token in round 7.</div></div>
</div></div>'''))

# ---------- p9 chefs
P.append(page(9,f"""<h1>The chefs</h1>
<p>Each player is one chef with one ability that lasts the whole game.</p>
<table><tr><th>Chef</th><th>Ability</th><th>Plays like</th></tr>
<tr><td><b>Dessert Diva</b></td><td>Your desserts cost 1 less staple and 1 less dairy.</td><td>A quiet evening, then a big final round.</td></tr>
<tr><td><b>Flavor Renegade</b></td><td>Start with 3 extra spice. You may spend spice in place of meat or vegetables.</td><td>Skips the crowded Refrigerator.</td></tr>
<tr><td><b>Spirit Weaver</b></td><td>Take 1 extra alcohol at the Bar. After any of your chefs acts, you may also prepare 1 drink.</td><td>A drink in every round, and plenty of Pairings.</td></tr>
<tr><td><b>Protein Alchemist</b></td><td>When you take meat at the Refrigerator, take 2.</td><td>Big mains for the meat lovers.</td></tr>
<tr><td><b>Ice Cream Sorceress</b></td><td>+3 points for each Ice Cream Maker recipe you serve.</td><td>Owns a station nobody else wants.</td></tr>
<tr><td><b>Skinny Sous</b></td><td>Once per round, you may place a chef on a full Pantry, Refrigerator, Fruit Bowl or Spice Rack.</td><td>Never short of ingredients.</td></tr></table>
<div class="note"><b>For a first game,</b> play without chef abilities. Everyone starts with 1 staple, 1 dairy and 1 vegetable.</div>
<h2>Reading the table</h2>
<p>The points printed on a recipe are what it is worth to an empty room. What it is worth tonight depends on who is sitting down. Before you take a recipe from the Market or spend a Search, look at the guests and ask three questions.</p>
<ol><li><b>Who loves this?</b> Each one is a marker, and markers decide who is the favorite.</li><li><b>Who won't have it?</b> It only matters if you already have a marker with them.</li><li><b>Who is nobody cooking for?</b> One marker on an ignored guest is worth 7 points.</li></ol>
<div class="sc"><span class="tag">Scenario 5</span><h4>Why Sam takes the potatoes</h4>
<div class="cols" style="gap:.2in"><div style="flex:0 0 1.45in">{svg(170,238,recipe(0,0,**SPUDS))}</div><div>
<p>Round 4. Sam can afford one side for the next course. The Market offers Fir Roasted potatoes for 2 points, and a 3-point side that no guest at this table cares about.</p>
<p>At this table Herb loves vegetarian and vegan sides, and Blaise loves anything with spice. Two guests love the potatoes, so Crowd-Pleaser adds 2 points. That makes 4 points and two markers, against 3 points and none.</p>
<p>Lazer is put off by vegan sides, but Sam has no marker with him, so it costs nothing.</p>
<div class="learn"><b>Learn:</b> printed points are the floor, not the value. Price every recipe against the guests who are actually seated.</div></div></div></div>"""))

# ---------- p10 scoring
def bar(vals,cols,w=150):
    tot=sum(vals); x=0; o=""
    for v,c in zip(vals,cols):
        ww=v*w/50; o+=f'<rect x="{x}" y="0" width="{ww}" height="12" fill="{c}"/>'; x+=ww
    return svg(w+10,12,o,f"{w+10}px")
P.append(page(10,f'''<h1>The end of the night</h1>
<p>The game ends after round 7. Dishes left in your Prepared area or your hand score nothing. Then add up:</p>
<div class="cols"><div>
<h2>1 · Favorite chef</h2>
<p>Score each guest in turn. Count each chef's markers on that guest.</p>
<table><tr><th>On this guest you have</th><th>Points</th></tr><tr><td>The most markers</td><td>7</td></tr><tr><td>The second most</td><td>3</td></tr><tr><td>A tie for the most</td><td>5 each, and nobody scores second</td></tr><tr><td>A tie for second</td><td>1 each</td></tr><tr><td>No markers</td><td>0</td></tr></table>
<h2>2 · Menu themes and Twins</h2>
<p>Three Menu Theme cards were revealed at setup. <b>Every</b> player whose served dishes meet a theme scores it. Themes are not a race. Also score +2 for each Twin whose partner you served.</p>
<table style="font-size:8.2pt"><tr><th>Theme</th><th>You served</th><th>Points</th></tr>
<tr><td>Appetizer Blast</td><td>4 appetizers</td><td>5</td></tr><tr><td>Side Stacker</td><td>4 sides</td><td>8</td></tr><tr><td>Sugar Rush</td><td>5 desserts</td><td>5</td></tr><tr><td>Fusion Scientist</td><td>4 fusion recipes</td><td>6</td></tr><tr><td>Best in Show</td><td>3 recipes worth 5 points</td><td>5</td></tr><tr><td>Cocktail King</td><td>each cocktail</td><td>+1 each</td></tr></table>
<p class="cap" style="text-align:left">Six of the twenty themes.</p>
<h2>3 · Winner</h2>
<p>Add these to the points already on the score track. The highest total wins. If tied, the tied chef with the fewest ingredients left over wins. If still tied, the one who served the most dishes.</p>
<h2>The toast</h2>
<p>The winner reads their whole menu aloud, in the order it was served.</p>
</div><div>
<div class="sc" style="margin-top:13pt"><span class="tag">Scenario 6</span><h4>Counting the table</h4>
<table style="font-size:8.2pt"><tr><th>Guest</th><th>Maya</th><th>Theo</th><th>Jo</th><th>Sam</th><th>Result</th></tr>
<tr><td>Kimiko</td><td>3</td><td>3</td><td>1</td><td>0</td><td>Tie for most: Maya 5, Theo 5. Jo 0</td></tr>
<tr><td>Lazer</td><td>2</td><td>1</td><td>1</td><td>0</td><td>Maya 7. Tie for second: Theo 1, Jo 1</td></tr>
<tr><td>Herb</td><td>0</td><td>0</td><td>0</td><td>0</td><td>Nobody scores</td></tr>
<tr><td>Shelly</td><td>0</td><td>2</td><td>2</td><td>1</td><td>Tie for most: Theo 5, Jo 5. Sam 0</td></tr>
<tr><td>Lolly</td><td>0</td><td>0</td><td>4</td><td>2</td><td>Jo 7, Sam 3</td></tr>
<tr><td>Blaise</td><td>1</td><td>0</td><td>0</td><td>3</td><td>Sam 7, Maya 3</td></tr></table>
<table style="font-size:8.6pt"><tr><th>Final score</th><th>Maya</th><th>Theo</th><th>Jo</th><th>Sam</th></tr>
<tr><td>Score track (dishes and powers)</td><td>24</td><td>27</td><td>25</td><td>29</td></tr>
<tr><td>Favorite chef</td><td>15</td><td>11</td><td>13</td><td>10</td></tr>
<tr><td>Menu themes</td><td>0</td><td>5</td><td>0</td><td>0</td></tr>
<tr><td><b>Total</b></td><td><b>39</b></td><td><b>43</b></td><td><b>38</b></td><td><b>39</b></td></tr></table>
<p>Theo wins with 43. Sam cooked the most valuable menu at 29 points and finished four behind.</p>
<div class="learn"><b>Learn:</b> a tie for the most is worth 5, and a clear lead is worth 7. One more marker on Kimiko would have been worth 2 points to Maya and cost Theo 2, a four-point swing. Herb scored for nobody: an ignored guest is points left on the table.</div></div>
</div></div>'''))

# ---------- p11 guest list + quick ref
P.append(page(11,f'''<h1>The guests</h1>
<p>These twelve guests are in this draft. The number after each rule is how many of the 144 recipes it matches.</p>
<table><tr><th>Guest</th><th>Loves</th><th></th><th>Won't have</th><th></th></tr>
<tr><td>Lolly Cooper</td><td>Desserts</td><td>30</td><td></td><td></td></tr>
<tr><td>Wilfred Bitterman</td><td>Any side, and vegetarian or vegan appetizers</td><td>27</td><td>Desserts</td><td>30</td></tr>
<tr><td>Rico Tapas</td><td>Appetizers</td><td>32</td><td></td><td></td></tr>
<tr><td>Max Merriweather</td><td>Cocktails</td><td>17</td><td></td><td></td></tr>
<tr><td>Kimiko Nakamura</td><td>Asian dishes, not fusions</td><td>20</td><td></td><td></td></tr>
<tr><td>Sofia Rodriguez</td><td>Fusion dishes</td><td>19</td><td></td><td></td></tr>
<tr><td>Lazer Buffington</td><td>Mains with meat</td><td>29</td><td>Vegan appetizers, mains and sides</td><td>13</td></tr>
<tr><td>Herb Zelenchukova</td><td>Vegetarian or vegan appetizers, mains and sides</td><td>29</td><td>Any dish with meat</td><td>50</td></tr>
<tr><td>Blaise Delgado</td><td>Appetizers, mains and sides with spice</td><td>31</td><td></td><td></td></tr>
<tr><td>Shelly Carver</td><td>Food worth 4 or 5 points</td><td>27</td><td>Peanuts</td><td>2</td></tr>
<tr><td>Alexandra Cameron</td><td>Pescatarian dishes and anything with fish</td><td>21</td><td>Shellfish</td><td>11</td></tr>
<tr><td>Hazel Baum</td><td>Food with fruit</td><td>37</td><td>Tree nuts</td><td>19</td></tr></table>
<h2>Quick reference</h2>
<div class="cols"><div>
<h3>A round</h3><ol><li><b>Cook:</b> place one chef at a time until all four are placed.</li><li><b>Serve</b> (rounds 3–7): in turn order, any dishes whose course is open.</li><li><b>Reset:</b> chefs home, first player token left, round marker forward.</li></ol>
<h3>What can be served</h3><table class="kv"><tr><td>Rounds 1–2</td><td>Nothing</td></tr><tr><td>Rounds 3–4</td><td>Appetizers, drinks</td></tr><tr><td>Rounds 5–6</td><td>Mains, sides, drinks</td></tr><tr><td>Round 7</td><td>Desserts, drinks</td></tr></table>
</div><div>
<h3>Serving a dish</h3><ol><li>Announce it.</li><li>Score its points.</li><li>Each guest: loves it, +1 marker. Won't have it, −1 of your markers.</li><li>Use its <i>when served</i> power.</li></ol>
<h3>Favorite chef, per guest</h3><table class="kv"><tr><td>Most markers</td><td>7</td></tr><tr><td>Second most</td><td>3</td></tr><tr><td>Tied for most</td><td>5 each, no second</td></tr><tr><td>Tied for second</td><td>1 each</td></tr></table>
</div></div>'''))

# ---------- p12 designer notes
P.append(page(12,f'''<h1>Designer's notes</h1>
<p class="lead">This page is for the design team, not for players. It records what is new in this draft, what a simulation says about it, and what is still untested.</p>
<div class="cols"><div>
<h2>Changed from the 2024 rules</h2>
<ul><li><b>The Table.</b> Guests react to each dish as it is served. End-game guest scoring and "visit with guests" are gone.</li><li><b>Seven rounds</b>, down from ten.</li><li><b>Search</b> is one action, not a choice of three.</li><li><b>Themes</b> are scored at the end by everyone who qualifies.</li><li><b>Powers.</b> Icebreaker, Second Helping, Crowd-Pleaser and Hot from the Oven are new. Pairing is reworked and now also sits on beer. 94 of 144 recipes have a power, up from 57.</li><li><b>Chefs.</b> Five of six abilities are changed, as below.</li><li><b>Letters, continents and diet icons</b> no longer score by themselves. They matter only through guests and themes.</li><li><b>Age</b> raised from 8+ to 10+ to match the weight.</li></ul>
<h2>Chef changes</h2>
<table style="font-size:8pt"><tr><th>Chef</th><th>Win rate as written</th><th>Change</th><th>After</th></tr>
<tr><td>Flavor Renegade</td><td>40%</td><td>No extra spice at the rack. Starts with 3.</td><td>27%</td></tr>
<tr><td>Skinny Sous</td><td>31%</td><td>Ingredient stations only</td><td>32%</td></tr>
<tr><td>Spirit Weaver</td><td>28%</td><td>None</td><td>27%</td></tr>
<tr><td>Ice Cream Sorceress</td><td>19%</td><td>+3 per recipe, up from +2</td><td>22%</td></tr>
<tr><td>Dessert Diva</td><td>17%</td><td>1 less staple and 1 less dairy</td><td>23%</td></tr>
<tr><td>Protein Alchemist</td><td>15%</td><td>New ability: double meat</td><td>19%</td></tr></table>
<p class="cap" style="text-align:left">Four-player simulated games, 5,000 per row. An even split is 25%.</p>
</div><div>
<h2>What the simulation says</h2>
<p>Bots played several thousand four-player games per test with the real recipe database and station limits.</p>
<ul><li>Bots that cook for the guests beat bots that cook for printed points in 73% of games.</li><li>Guests supply about 40% of all points. Real players cook more dishes than the bots, so expect the mid-30s.</li><li>Powers add about 2 points per player and place about 8 of the 50 markers in a game.</li><li>Bots that plan around powers beat bots that ignore them only 53% to 47%. The powers are safe, and mild.</li><li>Hot from the Oven paid out every time for the bots. Scenario 4 never happened to them. Watch whether +2 is too easy.</li></ul>
<h2>Not yet tested</h2>
<ul><li>Any of this with people. The bots never block on purpose, never hold a dish back and do not build around a chef.</li><li>Starting ingredients, Menu Themes and Twins were not in the simulation.</li><li>Skinny Sous wins 29% of five-player games against an even 20%.</li><li>The Protein Alchemist's old ability almost never fired for bots, but a 2024 tester called it exploitable. The new one is a guess.</li><li>Wilfred and Alexandra are still the hardest guests to please.</li><li>Play time. One hour is the target, not a measurement.</li><li>Only 12 of the 36 guests have been converted to loves and won't-haves.</li></ul>
</div></div>'''))

html=f'<!doctype html><html><head><meta charset="utf-8"><title>Gourmet Gatherings Rulebook</title><style>{CSS}</style></head><body>{"".join(P)}</body></html>'
open('rulebook.html','w').write(html)
print(len(html))
