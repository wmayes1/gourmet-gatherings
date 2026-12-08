#!/usr/bin/env python3
"""Gourmet Gatherings game board, 22 x 17 inches. 1 unit = 0.01 inch.
Writes ../out/board_22x17.pdf (one sheet) and ../out/board_tiled_letter.pdf (4 letter pages)."""
import os,subprocess,sys
from icons import icon
from render import ING,COURSE,INK,CREAM,LINE,RED,GREEN,PLUM,MUST,TEAL,GREY,chrome,ROOT
BW,BH=2200,1700
def T(x,y,s,size,weight=400,fill=INK,anchor="start",fam="Inter",ls=0,style="normal"):
    return f'<text x="{x}" y="{y}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" font-style="{style}" letter-spacing="{ls}">{s}</text>'
def tok(cx,cy,kind,r=24):
    f,g=ING[kind]; s=r*1.36
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{f}" stroke="{INK}" stroke-width="2"/>'+icon(kind,cx-s/2,cy-s/2,s,g)
def panel(x,y,w,h,title,fill="#FBF6EC",ic=None):
    o=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="22" fill="{fill}" stroke="{LINE}" stroke-width="3"/>'
    if title:
        tx=x+24
        if ic: o+=icon(ic,x+22,y+14,40,INK); tx=x+72
        o+=T(tx,y+47,title,38,700,INK,fam="Lora")
    return o
def station(x,y,w,h,name,ic,col,spots,plus,action):
    o=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="#fff" stroke="{col}" stroke-width="5"/>'
    o+=f'<path d="M{x} {y+16}a16 16 0 0 1 16-16h{w-32}a16 16 0 0 1 16 16v38h-{w}z" fill="{col}"/>'
    o+=icon(ic,x+12,y+8,38,"#fff")+T(x+58,y+37,name.upper(),21 if len(name)<12 else 17.5,700,"#fff",ls=1)
    ay=y+92; ax=x+16
    for part in action:
        if part[0]=='tok': o+=tok(ax+24,ay,part[1]); ax+=56
        elif part[0]=='txt': o+=T(ax,ay+7,part[1],19,600,INK); ax+=len(part[1])*10.4+10
        elif part[0]=='ico': o+=icon(part[1],ax,ay-17,34,col); ax+=42
        elif part[0]=='br': ay+=39; ax=x+16
    n=spots+plus; sy=y+h-42
    for i in range(n):
        cx=x+50+i*((w-100)/(max(n-1,1)) if n>1 else 0) if n>1 else x+w/2
        if n==2: cx=x+w/2-42+i*84
        if n==3: cx=x+w/2-80+i*80
        if n==5: cx=x+w/2-176+i*88
        dash=' stroke-dasharray="7 5"' if i>=spots else ''
        o+=f'<circle cx="{cx}" cy="{sy}" r="31" fill="{CREAM}" stroke="{col}" stroke-width="4"{dash}/>'
        if i>=spots: o+=T(cx,sy+7,"4+",20,700,col,"middle")
    return o
def board():
    o=f'<rect width="{BW}" height="{BH}" fill="#E7D7BA"/><rect x="14" y="14" width="{BW-28}" height="{BH-28}" rx="30" fill="none" stroke="{INK}" stroke-width="4"/>'
    # ---- kitchen
    o+=panel(40,40,1060,800,"The Kitchen",ic='chef')
    o+=T(1076,86,"Place one chef on an empty space and take the action",19,500,GREY,"end",style="italic")
    cw,ch,g=245,232,12; gx=58; gy=110
    BR="#7A5C46"
    def cell(c,r,span=1): return gx+c*(cw+g),gy+r*(ch+g),cw*span+g*(span-1),ch
    S=[(cell(0,0),"Pantry","pantry","#B88A0C",1,1,[('tok','staple'),('tok','staple')]),
       (cell(1,0,2),"Refrigerator","fridge","#4E7CA8",3,2,[('tok','meat'),('txt','or'),('tok','dairy')]),
       (cell(3,0),"Bar","bar","#3A3A3A",1,1,[('tok','alcohol'),('txt','then you may'),('br',),('ico','prepared'),('txt','1 Bar recipe')]),
       (cell(0,1),"Fruit Bowl","fruitbowl","#C74A8B",2,0,[('tok','fruit')]),
       (cell(1,1),"Prep Station","prep","#4C9A4A",2,1,[('tok','veg'),('txt','then you may'),('br',),('ico','prepared'),('txt','1 Prep recipe')]),
       (cell(2,1),"Spice Rack","spicerack","#D56F12",1,1,[('tok','spice')]),
       (cell(3,1),"Computer","computer","#7E4FB8",1,0,[('tok','wild'),('txt','then'),('ico','search'),('txt','Search')]),
       (cell(0,2),"Stove","stove",BR,2,0,[('ico','prepared'),('txt','1 Stove recipe')]),
       (cell(1,2),"Oven","oven",BR,2,0,[('ico','prepared'),('txt','1 Oven recipe')]),
       (cell(2,2),"Deep Fryer","fryer",BR,1,0,[('ico','prepared'),('txt','1 Fryer recipe')]),
       (cell(3,2),"Ice Cream Maker","icecream",BR,1,0,[('ico','prepared'),('txt','1 Ice Cream recipe')])]
    for (x,y,w,h),name,ic,col,sp,pl,act in S: o+=station(x,y,w,h,name,ic,col,sp,pl,act)
    # ---- table
    o+=panel(1120,40,1050,800,"The Table",fill="#F5E9EE",ic='served')
    o+=T(2146,86,"Seat players + 2 guests",19,500,GREY,"end",style="italic")
    seats=[(1130+i*260,105) for i in range(4)]+[(1260+i*260,485) for i in range(3)]
    need=["","","","","3+ players","4+ players","5 players"]
    o+=f'<rect x="1150" y="461" width="990" height="18" rx="9" fill="{PLUM}" opacity="0.28"/>'
    for i,(x,y) in enumerate(seats):
        d=' stroke-dasharray="10 7"' if i>=4 else ''
        o+=f'<rect x="{x}" y="{y}" width="250" height="350" rx="14" fill="#fff" stroke="{PLUM}" stroke-width="4"{d}/>'
        o+=f'<g opacity="0.2">{icon("loves",x+85,y+110,80,PLUM)}</g>'+T(x+125,y+235,f"GUEST {i+1}",22,700,PLUM,"middle",ls=2)
        if need[i]: o+=T(x+125,y+265,need[i],18,500,PLUM,"middle")
    # ---- evening
    o+=panel(40,860,2130,160,None)
    o+=T(64,925,"The Evening",38,700,INK,fam="Lora")+T(64,958,"Serve only the course",18,500,GREY,style="italic")+T(64,981,"shown under the round",18,500,GREY,style="italic")
    x0=330; step=228
    bands=[(0,1,"#B9AE9C","MORNING · no limits"),(1,3,"#B9AE9C","PREP · no serving"),(3,5,COURSE['appetizer'][0],"APPETIZERS"),(5,7,COURSE['main'][0],"MAINS  &amp;  SIDES"),(7,8,COURSE['dessert'][0],"DESSERT")]
    for a,b,c,l in bands:
        w=(b-a)*step-10
        o+=f'<rect x="{x0+a*step}" y="960" width="{w}" height="24" rx="8" fill="{c}"/>'+T(x0+a*step+w/2,978,l,15.5,700,"#fff","middle",ls=1.2)
    w=5*step-10
    o+=f'<rect x="{x0+3*step}" y="988" width="{w}" height="22" rx="8" fill="{COURSE["drink"][0]}"/>'+T(x0+3*step+w/2,1004.5,"DRINKS",15.5,700,"#fff","middle",ls=1.2)
    for i,l in enumerate(["☀","1","2","3","4","5","6","7"]):
        cx=x0+i*step+(step-10)/2
        o+=f'<circle cx="{cx}" cy="912" r="38" fill="#fff" stroke="{INK}" stroke-width="3.5"/>'+T(cx,926,l,40,700,INK,"middle","Lora")
    # ---- market
    o+=panel(40,1040,1620,620,"Recipe Market",ic='main')
    o+=T(1636,1086,"Prepare from your hand or from here, then refill",19,500,GREY,"end",style="italic")
    for i in range(5):
        x=62+i*264
        o+=f'<rect x="{x}" y="1110" width="250" height="350" rx="14" fill="#fff" stroke="{LINE}" stroke-width="3.5" stroke-dasharray="10 7"/>'+f'<g opacity="0.16">{icon("main",x+85,y:=1245,80,INK)}</g>'.replace("y:=1245","1245")
    o+=f'<rect x="1390" y="1110" width="250" height="350" rx="14" fill="{RED}" stroke="{INK}" stroke-width="3.5"/>'+icon("chef",1475,1215,80,"#fff")+T(1515,1340,"RECIPE DECK",22,700,"#fff","middle",ls=2)
    # legend strip
    o+=f'<rect x="62" y="1480" width="1578" height="160" rx="14" fill="#fff" stroke="{LINE}" stroke-width="2.5"/>'
    o+=T(84,1512,"INGREDIENTS",16,700,GREY,ls=1.5)
    lx=110
    for k,n in [('staple','Staple'),('dairy','Dairy'),('meat','Meat'),('veg','Vegetable'),('fruit','Fruit'),('spice','Spice'),('alcohol','Alcohol'),('wild','Wild: any')]:
        o+=tok(lx,1560,k,26)+T(lx,1612,n,16,500,INK,"middle"); lx+=96
    o+=f'<line x1="880" y1="1496" x2="880" y2="1624" stroke="{LINE}" stroke-width="2.5"/>'
    o+=T(904,1512,"SERVING A DISH",16,700,GREY,ls=1.5)
    steps=[("served","1  Announce it and score its points",INK),("loves","2  Each guest who loves it takes 1 of your markers",GREEN),("wont","3  Each guest who won't have it gives 1 back",RED),("star","4  Use its “when served” power",MUST)]
    for i,(ic,s,c) in enumerate(steps):
        o+=icon(ic,904,1524+i*28,22,c)+T(936,1541+i*28,s,18.5,500,INK)
    # ---- score track
    o+=panel(1680,1040,490,620,"Score",ic='star')
    o+=T(2146,1086,"0 – 59, then go round again",19,500,GREY,"end",style="italic")
    cw2,ch2=75,52
    for n in range(60):
        r=n//6; c=n%6
        x=1700+c*cw2; y=1108+r*(ch2+2)
        hi=n%10==0
        o+=f'<rect x="{x}" y="{y}" width="{cw2-4}" height="{ch2-2}" rx="8" fill="{"#F3E3B5" if hi else "#fff"}" stroke="{LINE}" stroke-width="2"/>'+T(x+(cw2-4)/2,y+33,str(n),22,700 if hi else 500,INK,"middle")
    return o
def svg(vb=(0,0,BW,BH),w="22in",h="17in"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb[0]} {vb[1]} {vb[2]} {vb[3]}" width="{w}" height="{h}">{board()}</svg>'
def pdf(name,pages,size):
    out=os.path.join(ROOT,"out"); hp=os.path.join(out,name+".html")
    doc=f'<!doctype html><meta charset="utf-8"><style>@page{{size:{size};margin:0}}html,body{{margin:0}}svg{{display:block}}section{{page-break-after:always;overflow:hidden;display:flex;align-items:center;justify-content:center}}*{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>'+"".join(pages)
    open(hp,"w",encoding="utf-8").write(doc)
    subprocess.run([chrome(),"--headless=new","--no-sandbox","--disable-gpu","--no-pdf-header-footer",f"--print-to-pdf={os.path.join(out,name+'.pdf')}",hp],check=True,capture_output=True)
    os.remove(hp); print("wrote",name+".pdf")
if __name__=="__main__":
    open(os.path.join(ROOT,"out","board.svg"),"w").write(svg())
    pdf("board_22x17",[f'<section style="width:22in;height:17in">{svg()}</section>'],"22in 17in")
    # four letter-landscape tiles at 96% so every home printer can reach the edges
    tiles=[]
    for (qx,qy,lab) in [(0,0,"top left"),(1100,0,"top right"),(0,850,"bottom left"),(1100,850,"bottom right")]:
        tiles.append(f'<section style="width:11in;height:8.5in;position:relative">{svg((qx,qy,1100,850),"10.56in","8.16in")}<div style="position:absolute;bottom:0.02in;left:0;right:0;text-align:center;font:7pt Inter,sans-serif;color:#888">{lab} · trim to the picture edge and tape the four tiles together · board is 21.1 x 16.3 in at this scale</div></section>')
    pdf("board_tiled_letter",tiles,"11in 8.5in")
