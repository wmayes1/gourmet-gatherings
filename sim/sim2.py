import openpyxl,random,warnings,collections
TW=set()
warnings.filterwarnings("ignore")
from sim import ING,GUESTS,react,ST,window,ams,vv,food
C=collections.Counter
def load2(p):
    wb=openpyxl.load_workbook(p,data_only=True); ws=wb['recipes']
    rows=list(ws.iter_rows(values_only=True)); h=[str(x).strip() if x else x for x in rows[0]]
    out=[]
    for r in rows[1:]:
        if not r[1]: continue
        d=dict(zip(h,r)); cu=str(d['cuisine'] or '')+'|'+str(d['cuisine2'] or '')
        out.append(dict(name=d['recipe'],pts=int(d['points']),station=d['station'],course=d['course'],diet=d['diet'],
            cost={i:int(d[i] or 0) for i in ING},asia='asia' in cu,fusion='fusion' in cu,sub=d['subtitle'],old=d['effect_name'],
            diff=float(d['point_differential'] or 0),pw=None,
            al={a for a in ['tree nuts','milk','peanut','soy','wheat','egg','shellfish','fish'] if d[a] is True}))
    # assign powers
    for r in out:
        if r['old']=='Spare Ingredients': r['pw']='spare'
        elif r['old']=='Quick': r['pw']='quick'
        elif r['old']=='Pensive': r['pw']='search'
        elif r['course']=='drink' and r['sub']!='cocktail': r['pw']='pairing'
    def give(pw,f,n):
        k=0
        for r in out:
            if k>=n: break
            if r['pw'] is None and r['old'] in (None,) and f(r): r['pw']=pw; k+=1
    give('second',lambda r:r['course'] in('main','dessert') and r['diff']<0,8)
    give('hot',lambda r:r['station']=='oven' and r['course'] in('main','dessert'),12)
    give('crowd',lambda r:r['course']=='side',10)
    give('ice',lambda r:r['course']=='appetizer',10)
    return out
def gpts(m,i,first=7,second=3):
    top=max(m)
    if top==0 or m[i]==0: return 0
    tops=[j for j in range(len(m)) if m[j]==top]
    if m[i]==top: return first if len(tops)==1 else (first+second)//2
    if len(tops)>1: return 0
    rest=sorted((x for j,x in enumerate(m) if j!=tops[0]),reverse=True)
    if m[i]==rest[0]: return second if rest.count(rest[0])==1 else 1
    return 0
class P:
    def __init__(s,kind,i,chef=None): s.kind=kind; s.i=i; s.chef=chef; s.inv=C(); s.hand=[]; s.prep=[]; s.served=[]; s.pts=0; s.sous=False; s.usepow=(kind!='nopow'); s.aware=kind!='greedy'
def early(p,r,rnd,rounds,powers):
    return powers and p.usepow and r['pw']=='hot' and rnd<window(r['course'],rounds)[0]
def cost_for(p,r):
    c=dict(r['cost'])
    if p.chef=='diva' and r['course']=='dessert':
        if 'diva2' in TW:
            for k in ('staple','dairy'):
                if c[k]>0: c[k]-=1
        else:
            k='staple' if c['staple']>p.inv['staple'] or c['dairy']==0 else 'dairy'
            if c[k]>0: c[k]-=1
            elif c['staple']>0: c['staple']-=1
    return c
def missing(p,c,inv):
    sh={i:max(0,c[i]-inv.get(i,0)) for i in ING}
    if p.chef=='renegade':
        sur=max(0,inv.get('spice',0)-c['spice']); mv=sh['meat']+sh['veg']; use=min(sur,mv); m=sum(sh.values())-use
    else: m=sum(sh.values())
    return max(0,m-inv.get('wild',0))
def pay(p,c,inv):
    for i in ING:
        if i=='spice': continue
        s=c[i]-inv[i]
        if s>0:
            inv[i]=0
            if p.chef=='renegade' and i in('meat','veg'):
                u=min(s,max(0,inv['spice']-c['spice'])); inv['spice']-=u; s-=u
            inv['wild']-=s
        else: inv[i]-=c[i]
    s=c['spice']-inv['spice']
    if s>0: inv['spice']=0; inv['wild']-=s
    else: inv['spice']-=c['spice']
    assert inv['wild']>=0
def game(recipes,kinds,rng,chefs=None,rounds=7,first=7,second=3,w=2.5,powers=True,force_guests=(),stats=None):
    n=len(kinds); deck=recipes[:]; rng.shuffle(deck)
    ps=[P(k,i,chefs[i] if chefs else None) for i,k in enumerate(kinds)]
    for p in ps:
        p.hand=[deck.pop() for _ in range(3)]
        if p.chef=='renegade':
            for t in TW:
                if t.startswith('ren_start'): p.inv['spice']+=int(t[9:])
    market=[deck.pop() for _ in range(5)]
    pool=[g for g in GUESTS if g not in force_guests]
    guests=list(force_guests)+rng.sample(pool,n+2-len(force_guests))
    mk={g:[0]*n for g in guests}
    def PW(r): return r['pw'] if powers else None
    def val(p,r,rnd):
        v=r['pts']
        if p.chef=='sorceress' and r['station']=='ice cream maker': v+=(3 if 'sorc3' in TW else 2)
        lovers=0
        if p.aware:
            for g in guests:
                x=react(r,g)
                if x>0: v+=w; lovers+=1
                elif x<0 and mk[g][p.i]>0: v-=w
        if p.usepow and PW(r):
            pw=r['pw']
            if pw=='spare': v+=1
            elif pw=='quick': v+=1.5
            elif pw=='search': v+=0.5
            elif pw=='pairing': v+=0.8*w
            elif pw=='hot': v+=2
            elif pw=='crowd' and lovers>=2: v+=2
            elif pw=='ice': v+=w
            elif pw=='second' and lovers>=1: v+=w
        return v
    def cands(p,rnd,use_market=True):
        c=[(r,'h') for r in p.hand]+([(r,'m') for r in market] if use_market else [])
        return [(r,s) for r,s in c if window(r['course'],rounds)[1]>=max(rnd,1)]
    def cook(p,r,src,rnd):
        pay(p,cost_for(p,r),p.inv); p.prep.append((r,rnd))
        if src=='h':
            p.hand.remove(r)
            if deck: p.hand.append(deck.pop())
        else:
            market.remove(r)
            if deck: market.append(deck.pop())
        if PW(r)=='spare': p.inv['wild']+=1
    def best_cook(p,rnd,station,morning,f=lambda r:True):
        ok=[(val(p,r,rnd),k) for k,(r,s) in enumerate(cands(p,rnd,not morning)) if (station is None or r['station']==station) and f(r) and not early(p,r,rnd,rounds,powers) and missing(p,cost_for(p,r),p.inv)==0]
        if not ok: return None
        return cands(p,rnd,not morning)[max(ok)[1]]
    def act(p,rnd,free,morning=False):
        cs=cands(p,rnd,not morning); best=None
        tg=sorted(cs,key=lambda x:-(val(p,x[0],rnd)/(missing(p,cost_for(p,x[0]),p.inv)+1)))[:2]
        for s,(gain,cooks,_,_) in ST.items():
            full=free[s]<=0
            if full and not (p.chef=='sous' and not p.sous and not morning and not ('sous_gather' in TW and cooks in('stove','oven','fryer','ice cream maker'))): continue
            if gain=='meatdairy': opts=[{'meat':2 if (p.chef=='alchemist' and 'alch_meat2' in TW) else 1},{'dairy':1}]
            else:
                g=dict(gain)
                if p.chef=='weaver' and s=='bar': g['alcohol']=2
                if p.chef=='renegade' and s=='spice' and 'ren_sub_only' not in TW: g['spice']=2
                opts=[g]
            for g in opts:
                inv2=p.inv+C(g); u=0; ck=None
                if cooks:
                    ok=[(val(p,r,rnd),k) for k,(r,src) in enumerate(cs) if r['station']==cooks and not early(p,r,rnd,rounds,powers) and missing(p,cost_for(p,r),inv2)==0]
                    if ok: v,k=max(ok); u=100+v; ck=cs[k]
                if not ck:
                    for wt,(r,src) in zip((10,3),tg): u+=wt*(missing(p,cost_for(p,r),p.inv)-missing(p,cost_for(p,r),inv2))
                    if s=='computer': u+=1
                u+=rng.random()*0.1-(0.5 if full else 0)
                if best is None or u>best[0]: best=(u,s,g,ck,full)
        if best is None: return
        u,s,g,ck,full=best
        if full: p.sous=True
        else: free[s]-=1
        p.inv+=C(g)
        if ck:
            r,src=ck; cook(p,r,src,rnd); st_=r['station']
            if PW(r)=='quick':
                x=best_cook(p,rnd,st_,morning)
                if x: cook(p,x[0],x[1],rnd)
            if p.chef=='alchemist':
                while True:
                    x=best_cook(p,rnd,st_,morning,lambda r:r['cost']['meat']>0)
                    if not x: break
                    cook(p,x[0],x[1],rnd)
                    if stats is not None: stats['alch_extra']+=1
        if p.chef=='weaver':
            x=best_cook(p,rnd,None,morning,lambda r:r['course']=='drink')
            if x:
                cook(p,x[0],x[1],rnd)
                if stats is not None: stats['weaver_extra']+=1
        if s=='computer': search(p,rnd)
    def search(p,rnd):
        if len(deck)<3 or not p.hand: return
        d=[deck.pop() for _ in range(3)]; b=max(d,key=lambda r:val(p,r,rnd))
        wst=min(p.hand,key=lambda r:val(p,r,rnd) if window(r['course'],rounds)[1]>=rnd else -9)
        if val(p,b,rnd)>val(p,wst,rnd) or window(wst['course'],rounds)[1]<rnd: p.hand.remove(wst); p.hand.append(b)
    def pick(p,cs):
        if not cs: return None
        def sc(g):
            m=mk[g][:]; b=gpts(m,p.i,first,second); m[p.i]+=1; a=gpts(m,p.i,first,second)
            return (a-b)*10-abs(m[p.i]-max(x for j,x in enumerate(m) if j!=p.i))
        return max(cs,key=sc)
    def add(p,g,src):
        mk[g][p.i]+=1
        if stats is not None: stats['mk_'+src]+=1
    big=n>=4; inf={s:99 for s in ST}; inf['computer']=0
    for p in ps:
        for _ in range(4): act(p,0,inf,True)
    fp=0
    for rnd in range(1,rounds+1):
        free={s:(v[3] if big else v[2]) for s,v in ST.items()}
        for p in ps: p.sous=False
        order=[ps[(fp+k)%n] for k in range(n)]
        for _ in range(4):
            for p in order: act(p,rnd,free)
        for p in order:
            loved=set()
            el=[x for x in p.prep if window(x[0]['course'],rounds)[0]<=rnd<=window(x[0]['course'],rounds)[1]]
            el.sort(key=lambda x:x[0]['course']=='drink')
            for x in el:
                r,pr=x; pw=PW(r)
                p.prep.remove(x); p.served.append(r); p.pts+=r['pts']
                if p.chef=='sorceress' and r['station']=='ice cream maker': p.pts+=(3 if 'sorc3' in TW else 2)
                lv=[]
                for g in guests:
                    k=react(r,g)
                    if k>0: add(p,g,'love'); lv.append(g); loved.add(g)
                    elif k<0 and mk[g][p.i]>0: mk[g][p.i]-=1
                if pw and stats is not None: stats['served_'+pw]+=1
                if pw=='hot' and pr==rnd:
                    p.pts+=2
                    if stats is not None: stats['pts_hot']+=2
                elif pw=='crowd' and len(lv)>=2:
                    p.pts+=2
                    if stats is not None: stats['pts_crowd']+=2
                elif pw=='ice':
                    g=pick(p,[g for g in guests if mk[g][p.i]==0])
                    if g: add(p,g,'ice')
                elif pw=='second':
                    g=pick(p,lv)
                    if g: add(p,g,'second')
                elif pw=='pairing':
                    g=pick(p,list(loved))
                    if g: add(p,g,'pairing')
                elif pw=='search': search(p,rnd)
        fp=(fp+1)%n
    gp=[sum(gpts(mk[g],i,first,second) for g in guests) for i in range(n)]
    return ps,gp,mk,guests
