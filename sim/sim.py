import openpyxl,sys,random,warnings,collections,statistics as st
warnings.filterwarnings("ignore")
ING=['staple','dairy','meat','veg','fruit','spice','alcohol']
def load(p):
    wb=openpyxl.load_workbook(p,data_only=True); ws=wb['recipes']
    rows=list(ws.iter_rows(values_only=True)); h=[str(x).strip() if x else x for x in rows[0]]
    out=[]
    for r in rows[1:]:
        if not r[1]: continue
        d=dict(zip(h,r))
        cu=str(d['cuisine'] or '')+'|'+str(d['cuisine2'] or '')
        out.append(dict(name=d['recipe'],pts=int(d['points']),station=d['station'],course=d['course'],diet=d['diet'],
            cost={i:int(d[i] or 0) for i in ING},asia='asia' in cu,fusion='fusion' in cu,sub=d['subtitle'],
            al={a for a in ['tree nuts','milk','peanut','soy','wheat','egg','shellfish','fish'] if d[a] is True}))
    return out
ams=lambda r:r['course'] in('appetizer','main','side')
vv=lambda r:r['diet'] in('vegan','vegetarian')
food=lambda r:r['course']!='drink'
N=lambda r:False
GUESTS={
 'Lolly':(lambda r:r['course']=='dessert',N),
 'Wilfred':(lambda r:r['course']=='side' or (r['course']=='appetizer' and vv(r)),lambda r:r['course']=='dessert'),
 'Rico':(lambda r:r['course']=='appetizer',N),
 'Max':(lambda r:r['sub']=='cocktail',N),
 'Kimiko':(lambda r:r['asia'] and not r['fusion'],N),
 'Sofia':(lambda r:r['fusion'],N),
 'Lazer':(lambda r:r['course']=='main' and r['cost']['meat']>0,lambda r:ams(r) and r['diet']=='vegan'),
 'Herb':(lambda r:ams(r) and vv(r),lambda r:r['cost']['meat']>0),
 'Blaise':(lambda r:ams(r) and r['cost']['spice']>0,N),
 'Shelly':(lambda r:food(r) and r['pts']>=4,lambda r:'peanut' in r['al']),
 'Alexandra':(lambda r:r['diet']=='pescatarian' or 'fish' in r['al'],lambda r:'shellfish' in r['al']),
 'Hazel':(lambda r:food(r) and r['cost']['fruit']>0,lambda r:'tree nuts' in r['al']),
}
def react(r,g):
    lo,no=GUESTS[g]
    if no(r): return -1
    return 1 if lo(r) else 0
# station: (gain, cooks, spots small, spots 4+)
ST={'pantry':({'staple':2},None,1,2),'fridge':('meatdairy',None,3,5),'bar':({'alcohol':1},'bar',1,2),
    'spice':({'spice':1},None,1,2),'fruit':({'fruit':1},None,2,2),'chop':({'veg':1},'prep',2,3),
    'computer':({'wild':1},None,1,1),'stove':({},'stove',2,2),'oven':({},'oven',2,2),'fryer':({},'fryer',1,1),'icecream':({},'ice cream maker',1,1)}
def window(course,rounds):
    R=rounds
    if R==7: w={'appetizer':(3,4),'main':(5,6),'side':(5,6),'dessert':(7,7),'drink':(3,7)}
    else: w={'appetizer':(4,6),'main':(7,9),'side':(7,9),'dessert':(10,10),'drink':(4,10)}
    return w[course]
def missing(cost,inv):
    m=sum(max(0,cost[i]-inv.get(i,0)) for i in ING)
    return max(0,m-inv.get('wild',0))
def pay(cost,inv):
    for i in ING:
        s=cost[i]-inv.get(i,0)
        if s>0: inv['wild']-=s; inv[i]=0
        else: inv[i]=inv.get(i,0)-cost[i]
class P:
    def __init__(s,kind,i): s.kind=kind; s.i=i; s.inv=collections.Counter(); s.hand=[]; s.prep=[]; s.served=[]; s.pts=0
def game(recipes,kinds,rng,rounds=7,nguests=None,first=7,second=3,w=2.5,log=None,cap=12,third=0,stats=None):
    n=len(kinds); deck=recipes[:]; rng.shuffle(deck)
    ps=[P(k,i) for i,k in enumerate(kinds)]
    for p in ps: p.hand=[deck.pop() for _ in range(3)]
    market=[deck.pop() for _ in range(5)]
    guests=rng.sample(list(GUESTS),nguests or n+2)
    mk={g:[0]*n for g in guests}
    def val(p,r):
        v=r['pts']
        if p.kind.startswith('aware'):
            w_=float(p.kind[5:] or w)
            for g in guests:
                x=react(r,g)
                if x>0: v+=w_
                elif x<0 and mk[g][p.i]>0: v-=w_
        return v
    def cands(p,rnd,use_market=True):
        c=[(r,'h') for r in p.hand]+([(r,'m') for r in market] if use_market else [])
        return [(r,src) for r,src in c if window(r['course'],rounds)[1]>=max(rnd,1)]
    def act(p,rnd,free,morning=False):
        cs=cands(p,rnd,not morning)
        best=None
        # targets
        tg=sorted(cs,key=lambda x:-(val(p,x[0])/(missing(x[0]['cost'],p.inv)+1)))[:2]
        for s,(gain,cooks,_,_) in ST.items():
            if free[s]<=0: continue
            opts=[gain] if gain!='meatdairy' else [{'meat':1},{'dairy':1}]
            for g in opts:
                inv2=p.inv+collections.Counter(g)
                u=0; ck=None
                if cooks:
                    ok=[(val(p,r),k) for k,(r,src) in enumerate(cs) if r['station']==cooks and missing(r['cost'],inv2)==0]
                    if ok:
                        v,k=max(ok); u=100+v; ck=cs[k]
                if not ck:
                    for wt,(r,src) in zip((10,3),tg):
                        u+=wt*(missing(r['cost'],p.inv)-missing(r['cost'],inv2))
                    if s=='computer': u+=1
                u+=rng.random()*0.1
                if best is None or u>best[0]: best=(u,s,g,ck)
        if best is None: return
        u,s,g,ck=best; free[s]-=1; p.inv+=collections.Counter(g)
        if ck:
            r,src=ck; pay(r['cost'],p.inv); p.prep.append(r)
            if src=='h':
                p.hand.remove(r)
                if deck: p.hand.append(deck.pop())
            else:
                market.remove(r)
                if deck: market.append(deck.pop())
        if s=='computer' and len(deck)>=3:
            d=[deck.pop() for _ in range(3)]; b=max(d,key=lambda r:val(p,r))
            if p.hand:
                wst=min(p.hand,key=lambda r:val(p,r) if window(r['course'],rounds)[1]>=rnd else -9)
                if val(p,b)>val(p,wst) or window(wst['course'],rounds)[1]<rnd: p.hand.remove(wst); p.hand.append(b)
    big=n>=4
    # morning
    inf={s:99 for s in ST}; inf['computer']=0
    for p in ps:
        for _ in range(4): act(p,0,inf,True)
    fp=0
    for rnd in range(1,rounds+1):
        free={s:(v[3] if big else v[2]) for s,v in ST.items()}
        order=[ps[(fp+k)%n] for k in range(n)]
        for _ in range(4):
            for p in order: act(p,rnd,free)
        for p in order:
            for r in p.prep[:]:
                a,b=window(r['course'],rounds)
                if a<=rnd<=b:
                    p.prep.remove(r); p.served.append(r); p.pts+=r['pts']
                    for g in guests:
                        x=react(r,g)
                        if x>0:
                            if sum(mk[gg][p.i] for gg in guests)<cap: mk[g][p.i]+=1
                            elif stats is not None: stats['cap']+=1
                        elif x<0 and mk[g][p.i]>0:
                            mk[g][p.i]-=1
                            if stats is not None: stats['rem']+=1
        fp=(fp+1)%n
    gp=[0]*n
    for g in guests:
        m=mk[g]; top=max(m)
        if top==0: continue
        tops=[i for i in range(n) if m[i]==top]
        if len(tops)>1:
            for i in tops: gp[i]+=(first+second)//2
        else:
            gp[tops[0]]+=first
            rest=[x for i,x in enumerate(m) if i!=tops[0]]; s2=max(rest)
            if s2>0:
                sec=[i for i in range(n) if m[i]==s2 and i!=tops[0]]
                for i in sec: gp[i]+=second if len(sec)==1 else 1
    return ps,gp,mk,guests
if __name__=='__main__':
    pass
