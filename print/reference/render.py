#!/usr/bin/env python3
"""Reference card renderer for Gourmet Gatherings and Dinner Party (trick-taking).
Reads CSVs from ../data, art from ../art/<deck>/<file>, writes SVG cards and 9-up letter PDFs to ../out.
Usage:  python3 render.py [recipes|guests|chefs|themes|dinner_party|samples|all]
Needs: Google Chrome or Chromium on PATH (for PDF), fonts Lora and Inter installed."""
import csv,os,sys,base64,subprocess,shutil,html
from icons import ICONS,icon
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.join(HERE,"..")
W,H=63.0,88.0   # poker card, millimetres
INK="#2B2118"; CREAM="#FBF6EC"; LINE="#D8C9AE"; RED="#B8372A"; GREEN="#3F7A3C"; PLUM="#6D4C7D"; MUST="#D99A1E"; TEAL="#1F8A8A"; GREY="#6B5B4A"
COURSE={'appetizer':('#E8963A','#8A4B08','#FDF1E3'),'main':('#CF524B','#7A1712','#FBE9E7'),'side':('#6FAE5A','#2F5E1F','#EDF6E9'),
        'dessert':('#4F86DD','#123E8C','#E8F0FC'),'drink':('#8E7CC3','#3A2470','#EFEBF8')}
ING={'staple':('#E3B21C','#fff'),'dairy':('#FFFFFF',INK),'meat':('#C9453D','#fff'),'veg':('#4C9A4A','#fff'),'fruit':('#D9569A','#fff'),
     'spice':('#E07A1A','#fff'),'alcohol':('#3A3A3A','#fff'),'wild':('#7E4FB8','#fff'),'grain':('#E3B21C','#fff')}
ING_ICON={'grain':'staple'}
STATION={'stove':'Stove','oven':'Oven','fryer':'Fryer','icecream':'Ice Cream','prep':'Prep','bar':'Bar'}
TIMING={'prepared':'when prepared','served':'when served','endnight':'end of the night'}
def esc(s): return html.escape(str(s),quote=False)
def read(name):
    with open(os.path.join(ROOT,"data",name),newline='',encoding='utf-8') as f: return list(csv.DictReader(f))
def wrap(text,n):
    out=[];cur=""
    for w in str(text).split():
        if cur and len(cur)+len(w)+1>n: out.append(cur);cur=w
        else: cur=(cur+" "+w).strip()
    if cur: out.append(cur)
    return out
def text(x,y,s,size,weight=400,fill=INK,anchor="start",fam="Inter",style="normal",ls=0):
    return f'<text x="{x:.2f}" y="{y:.2f}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{fill}" text-anchor="{anchor}" font-style="{style}"'+(f' letter-spacing="{ls}"' if ls else '')+f'>{esc(s)}</text>'
def lines(x,y,s,n,size,lh=None,**kw):
    lh=lh or size*1.22
    return "".join(text(x,y+i*lh,l,size,**kw) for i,l in enumerate(wrap(s,n)))
def token(cx,cy,kind,r=3.1):
    f,g=ING[kind]; ic=ING_ICON.get(kind,kind); s=r*1.36
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{f}" stroke="{INK}" stroke-width="0.25"/>'+icon(ic,cx-s/2,cy-s/2,s,g)
def art(deck,fn,x,y,w,h,tint,ph_icon,ph_color,rx=2.0,cid="a"):
    p=os.path.join(ROOT,"art",deck,fn or "")
    o=f'<clipPath id="{cid}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}"/></clipPath><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{tint}"/>'
    if fn and os.path.isfile(p):
        b=base64.b64encode(open(p,'rb').read()).decode(); mime="image/jpeg" if p.lower().endswith(("jpg","jpeg")) else "image/png"
        o+=f'<image href="data:{mime};base64,{b}" x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#{cid})"/>'
    else:
        s=min(w,h)*0.52
        o+=f'<g opacity="0.28">{icon(ph_icon,x+w/2-s/2,y+h/2-s/2,s,ph_color)}</g>'
    return o+f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="none" stroke="{ph_color}" stroke-width="0.3" opacity="0.55"/>'
def frame(body,w=W,h=H):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}mm" height="{h}mm"><rect width="{w}" height="{h}" fill="#fff"/>{body}</svg>'
def title(x,y,s,maxw,base=5.2,minsize=3.7,fill=INK):
    size=min(base,maxw/(0.66*max(len(s),1)))
    if size>=minsize: return text(x,y,s,round(size,2),700,fill,fam="Lora"),y
    ls=wrap(s,int(maxw/(0.62*minsize)))[:2]
    return "".join(text(x,y-1.2+i*(minsize*1.08),l,minsize,700,fill,fam="Lora") for i,l in enumerate(ls)),y-1.2+(len(ls)-1)*minsize*1.08

# ---------------------------------------------------------------- recipe
def recipe(d,powers):
    c,dk,tint=COURSE[d['course']]; o=""
    o+=f'<rect width="{W}" height="11" fill="{c}"/>'+icon(d['course'],3.6,2.3,6.4,"#fff")+text(11.6,7.6,d['course'].upper(),3.1,700,"#fff",ls=0.45)
    o+=f'<circle cx="53.6" cy="9.6" r="6.6" fill="#fff" stroke="{dk}" stroke-width="0.7"/>'+text(53.6,12.9,d['points'],9.2,700,dk,"middle","Lora")
    t,ty=title(3.6,18.6,d['name'],55,fill=dk); o+=t
    o+=text(3.6,ty+3.6,d['subtitle'],2.7,400,dk,style="italic")
    ay=ty+5.6; ah=55.0-ay
    o+=art("recipes",d.get('art'),3.5,ay,56,ah,tint,d['course'],dk,cid="a"+d['id'])
    pw=powers.get(d.get('power') or '')
    q=d.get('quote') or ''
    if pw:
        if q: o+=lines(W/2,58.6 if len(q)<=50 else 57.6,q,50,2.15,2.6,anchor="middle",fill=GREY,style="italic")
        o+=f'<rect x="3.5" y="61.4" width="56" height="11.8" rx="1.8" fill="{CREAM}" stroke="{LINE}" stroke-width="0.3"/>'
        o+=f'<circle cx="8.6" cy="67.3" r="3.5" fill="{dk}"/>'+icon(pw['timing'],8.6-2.3,67.3-2.3,4.6,"#fff")
        o+=text(13.4,65.2,pw['name'],2.75,700,RED)+text(13.4+len(pw['name'])*1.5+1.0,65.2,"· "+TIMING[pw['timing']],2.05,500,GREY)
        o+=lines(13.4,68.4,pw['text'].replace('{twin}',d.get('twin') or 'its twin'),41,2.3,2.75)
    elif q:
        o+=lines(W/2,63.5,q,46,2.9,3.6,anchor="middle",fill=GREY,style="italic",fam="Lora")
    # cost row
    o+=f'<rect x="0" y="74.8" width="{W}" height="7.8" fill="{tint}"/>'
    x=7.2
    for k in ['staple','dairy','meat','veg','fruit','spice','alcohol']:
        for _ in range(int(d[k] or 0)): o+=token(x,78.7,k); x+=6.9
    sw=22.5
    o+=f'<path d="M{W-sw-5.2} 78.7h2.6m-1.1-1.2l1.3 1.2-1.3 1.2" fill="none" stroke="{dk}" stroke-width="0.45" stroke-linecap="round" stroke-linejoin="round"/>'
    o+=f'<rect x="{W-sw}" y="74.8" width="{sw}" height="7.8" fill="{dk}"/>'+icon(d['station'],W-sw+2.2,76.3,4.8,"#fff")+text(W-sw+8.2,79.7,STATION[d['station']].upper(),2.45 if len(STATION[d['station']])<7 else 2.0,700,"#fff",ls=0.15)
    # footer: diet, cuisine, allergens
    diet=d['diet']; di={'vegan':'vegan','vegetarian':'vegetarian','pescatarian':'pescatarian'}.get(diet,'omnivore')
    o+=icon(di,3.4,83.5,3.4,GREY)+text(7.6,86.2,diet.capitalize()+" · "+d['cuisine'],2.1,500,GREY)
    al=[a for a in (d.get('allergens') or '').split(';') if a]
    x=W-3.6
    for a in reversed(al): x-=3.6; o+=icon(a,x,83.4,3.6,INK); x-=0.7
    return frame(o)

# ---------------------------------------------------------------- guest
def guest(d):
    o=f'<rect width="{W}" height="11" fill="{PLUM}"/>'
    t,_=title(3.6,7.7,d['name'],56,4.6,3.4,"#fff"); o+=t
    o+=art("guests",d.get('art'),3.5,13.4,56,29.6,"#F1EAF4","chef",PLUM,cid="g"+d['id'])
    has=bool(d.get('wont'))
    ly=45.2; lh=13.2 if has else 20
    o+=f'<rect x="3.5" y="{ly}" width="56" height="{lh}" rx="1.8" fill="#EAF3E8"/><circle cx="8.8" cy="{ly+lh/2}" r="3.7" fill="{GREEN}"/>'+icon('loves',8.8-2.4,ly+lh/2-2.4,4.8,"#fff")
    o+=text(14.4,ly+3.7,"LOVES",2.0,700,GREEN,ls=0.3)
    ll=wrap(d['loves'],30); fs=3.15 if len(ll)<=2 else 2.75
    o+=lines(14.4,ly+7.6 + (0 if has else 2),d['loves'],30 if fs>3 else 34,fs,fs*1.18,weight=600)
    if has:
        wy=59.6
        o+=f'<rect x="3.5" y="{wy}" width="56" height="12" rx="1.8" fill="#FBE9E7"/><circle cx="8.8" cy="{wy+6}" r="3.7" fill="{RED}"/>'+icon('wont',8.8-2.4,wy+6-2.4,4.8,"#fff")
        o+=text(14.4,wy+3.7,"WON'T HAVE",2.0,700,RED,ls=0.3)+lines(14.4,wy+7.6,d['wont'],32,3.0,3.5,weight=600)
    fy=73.2 if has else 67.4; fh=H-3.5-fy
    o+=f'<rect x="3.5" y="{fy}" width="56" height="{fh}" rx="1.8" fill="{CREAM}" stroke="{LINE}" stroke-width="0.35" stroke-dasharray="1.4 1"/>'+text(W/2,fy+fh/2+0.7,"FAVOR MARKERS",1.9,600,"#B9A88C","middle",ls=0.35)
    return frame(o)

# ---------------------------------------------------------------- chef
def chef(d):
    o=f'<rect width="{W}" height="11" fill="{MUST}"/>'+icon('chef',3.6,2.3,6.4,INK)
    t,_=title(11.6,7.7,d['name'],48,4.4,3.3,INK); o+=t
    o+=art("chefs",d.get('art'),3.5,13.4,56,36,"#FBF1DB","chef","#8A5E00",cid="c"+d['id'])
    o+=f'<rect x="3.5" y="51.6" width="56" height="19.6" rx="1.8" fill="{CREAM}" stroke="{LINE}" stroke-width="0.3"/>'+text(6.2,55.6,"ABILITY",2.0,700,"#8A5E00",ls=0.3)
    al=wrap(d['ability'],36); fs=3.0 if len(al)<=3 else 2.6
    o+=lines(6.2,59.8,d['ability'],36 if fs>2.9 else 42,fs,fs*1.2,weight=500)
    o+=text(3.6,76.3,"START WITH",2.0,700,GREY,ls=0.3)
    x=7.0
    for k in [s for s in d['start'].split(';') if s]: o+=token(x,81.3,k); x+=6.9
    return frame(o)

# ---------------------------------------------------------------- menu theme
def theme(d):
    o=f'<rect width="{W}" height="11" fill="{TEAL}"/>'+icon('theme',3.6,2.3,6.4,"#fff")+text(11.6,7.6,"MENU THEME",3.1,700,"#fff",ls=0.45)
    t,ty=title(3.6,19.6,d['name'],56,5.6,4.0,"#0F5A5A"); o+=t
    o+=art("themes",d.get('art'),3.5,ty+3.4,56,50.6-ty,"#E4F3F3","theme",TEAL,cid="t"+d['id'])
    o+=f'<rect x="3.5" y="56.5" width="56" height="28" rx="1.8" fill="{CREAM}" stroke="{LINE}" stroke-width="0.3"/>'
    p=str(d['points'])
    o+=f'<circle cx="13.6" cy="70.5" r="8" fill="{TEAL}"/>'+text(13.6,74.2 if len(p)<3 else 73.4,p,10.5 if len(p)<3 else 8,700,"#fff","middle","Lora")
    o+=text(25,62.8,"YOUR SERVED DISHES INCLUDE",1.9,700,TEAL,ls=0.2)+lines(25,68.6,d['condition'][0].upper()+d['condition'][1:],19,3.5,4.2,weight=600)
    return frame(o)

# ---------------------------------------------------------------- Dinner Party (trick-taking)
SUIT={'appetizer':('#E3A917','#7A5A00','#FDF5DC'),'side':COURSE['side'],'main':COURSE['main'],'dessert':COURSE['dessert']}
def trick(d):
    c,dk,tint=SUIT[d['suit']]; v=str(d['value']); needs=[]
    for k in ['grain','veg','meat','dairy','spice']: needs+= [k]*int(d[k] or 0)
    def index():
        s=f'<rect x="0" y="0" width="13.2" height="{H}" fill="{tint}"/>'
        s+=text(6.6,11.6,v,9.6 if len(v)<2 else 8.4,700,dk,"middle","Lora")+icon(d['suit'],6.6-2.9,13.6,5.8,dk)
        y=25.4
        for k in needs: s+=token(6.6,y,k,3.0); y+=6.9
        return s
    o=index()
    o+=f'<g transform="rotate(180 {W/2} {H/2})">{text(6.6,11.6,v,9.6 if len(v)<2 else 8.4,700,dk,"middle","Lora")}{icon(d["suit"],6.6-2.9,13.6,5.8,dk)}</g>'
    o+=f'<rect x="13.2" y="0" width="{W-13.2}" height="9.4" fill="{c}"/>'+text(16.2,6.5,d['suit'].upper(),2.9,700,"#fff",ls=0.45)
    o+=art("dinner_party",d.get('art'),16.2,12.4,43.3,44,tint,d['suit'],dk,cid="d"+d['suit']+v)
    o+=text(16.2,62.4,"NEEDS IN THE POT",1.9,700,GREY,ls=0.3)
    x=19.4
    for k in needs: o+=token(x,67.2,k,3.1); x+=6.9
    o+=text(16.2,75.0,"WORTH WHEN COOKED",1.9,700,GREY,ls=0.3)
    x=16.2
    for _ in range(int(d['stars'] or 0)): o+=icon('star',x,76.3,5.2,MUST); x+=5.6
    return frame(o)

# ---------------------------------------------------------------- output
def chrome():
    for n in ("google-chrome","chromium","chromium-browser","chrome"):
        if shutil.which(n): return n
    sys.exit("Chrome/Chromium not found")
def sheets(cards,name,cols=3,rows=3,page=(215.9,279.4),cw=W,ch=H):
    """Cards butted edge to edge with shared cut lines, crop ticks in the margin."""
    ox=(page[0]-cols*cw)/2; oy=(page[1]-rows*ch)/2; pages=[]
    for i in range(0,len(cards),cols*rows):
        b=""
        for j,c in enumerate(cards[i:i+cols*rows]):
            x=ox+(j%cols)*cw; y=oy+(j//cols)*ch
            b+=f'<div style="position:absolute;left:{x}mm;top:{y}mm;width:{cw}mm;height:{ch}mm">{c}</div>'
        marks=""
        for k in range(cols+1):
            x=ox+k*cw; marks+=f'<line x1="{x}" y1="0" x2="{x}" y2="{page[1]}"/>'
        for k in range(rows+1):
            y=oy+k*ch; marks+=f'<line x1="0" y1="{y}" x2="{page[0]}" y2="{y}"/>'
        b+=f'<svg style="position:absolute;left:0;top:0" width="{page[0]}mm" height="{page[1]}mm" viewBox="0 0 {page[0]} {page[1]}"><g stroke="#9a9a9a" stroke-width="0.12">{marks}</g></svg>'
        pages.append(f'<section style="position:relative;width:{page[0]}mm;height:{page[1]}mm;page-break-after:always;overflow:hidden">{b}</section>')
    doc=f'<!doctype html><meta charset="utf-8"><style>@page{{size:{page[0]}mm {page[1]}mm;margin:0}}html,body{{margin:0}}svg{{display:block}}*{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>'+"".join(pages)
    out=os.path.join(ROOT,"out"); os.makedirs(out,exist_ok=True)
    hp=os.path.join(out,name+".html"); open(hp,"w",encoding="utf-8").write(doc)
    subprocess.run([chrome(),"--headless=new","--no-sandbox","--disable-gpu","--no-pdf-header-footer",f"--print-to-pdf={os.path.join(out,name+'.pdf')}",hp],check=True,capture_output=True)
    os.remove(hp); print("wrote",name+".pdf",len(cards),"cards")
def build(which):
    powers={p['key']:p for p in read("powers.csv")}
    R=[recipe(d,powers) for d in read("recipes.csv")]; G=[guest(d) for d in read("guests.csv")]
    C=[chef(d) for d in read("chefs.csv")]; T=[theme(d) for d in read("themes.csv")]; D=[trick(d) for d in read("dinner_party.sample.csv")]
    if which in("recipes","all"): sheets(R,"print_recipes")
    if which in("guests","all"): sheets(G,"print_guests")
    if which in("chefs","all"): sheets(C+T,"print_chefs_and_themes")
    if which in("dinner_party","all"): sheets(D,"print_dinner_party_sample")
    if which in("samples","all"):
        rd=read("recipes.csv"); pick=lambda n:[recipe(d,powers) for d in rd if d['name']==n][0]
        s=[pick("Japanese Lager"),pick("Chicken Mole"),pick("Chicken Satay"),G[9],G[1],C[1],T[1],D[0],D[8]]
        sheets(s,"card_samples")
        sd=os.path.join(ROOT,"out","svg"); os.makedirs(sd,exist_ok=True)
        for n,c in zip(["recipe_drink","recipe_main_noeffect","recipe_main_power","guest_wont","guest_wont2","chef","theme","dinner_party_app15","dinner_party_main15"],s): open(os.path.join(sd,n+".svg"),"w").write(c)
if __name__=="__main__": build(sys.argv[1] if len(sys.argv)>1 else "all")
