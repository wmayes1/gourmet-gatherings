import sys,random,collections,statistics as st
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import sim
from sim import *
R=load(sys.argv[1]); rng=random.Random(2); G=3000
def run(kinds,label,shuffle=True,**kw):
    tot_k=collections.defaultdict(list); wins=collections.Counter(); share=[]; seat=collections.Counter(); S=collections.Counter(); gps=[]; marg=[]
    for _ in range(G):
        k=kinds[:]
        if shuffle: rng.shuffle(k)
        ps,gp,mk,guests=game(R,k,rng,stats=S,**kw)
        tot=[p.pts+gp[p.i] for p in ps]; mx=max(tot); ws=[p for p in ps if tot[p.i]==mx]
        for p in ws: wins[p.kind]+=1/len(ws); seat[p.i]+=1/len(ws)
        for p in ps: tot_k[p.kind].append(tot[p.i]); gps.append(gp[p.i])
        share.append(sum(gp)/sum(tot)); s=sorted(tot); marg.append(s[-1]-s[-2])
    out=f"{label:42s} share {st.mean(share):.0%} | guest pts sd {st.pstdev(gps):.1f} | win margin {st.mean(marg):.1f} | cap hits/game {S['cap']/G:.1f} | removals/game {S['rem']/G:.1f} | "
    out+=" ".join(f"{k}:{st.mean(v):.1f}/{wins[k]/G:.0%}" for k,v in tot_k.items())
    print(out); return seat
s=run(['aware']*4,'baseline 7/3 cap12',shuffle=False); print('   wins by starting seat',{k:f"{v/G:.0%}" for k,v in sorted(s.items())})
run(['aware']*4,'no marker cap',cap=99)
run(['aware']*4,'5/2',first=5,second=2,cap=99)
run(['aware']*4,'6/3',first=6,second=3,cap=99)
run(['aware','aware','greedy','greedy'],'5/2, 2 aware v 2 points-only',first=5,second=2,cap=99)
run(['aware5','aware','aware','aware'],'1 guest-obsessed vs 3 normal (7/3)',cap=99)
run(['aware1','aware','aware','aware'],'1 guest-light vs 3 normal (7/3)',cap=99)
run(['aware5','aware','aware','aware'],'1 guest-obsessed vs 3 normal (5/2)',first=5,second=2,cap=99)
# narrowed guest sheet
sim.GUESTS['Kimiko']=(lambda r:r['asia'] and not r['fusion'],N)
sim.GUESTS['Wilfred']=(lambda r:r['course']=='side' or (r['course']=='appetizer' and vv(r)),lambda r:r['course']=='dessert')
sim.GUESTS['Alexandra']=(lambda r:r['diet']=='pescatarian' or 'fish' in r['al'],lambda r:'shellfish' in r['al'])
c=lambda f:sum(1 for r in R if f(r))
for g in ['Kimiko','Wilfred','Alexandra']: print(g,'loves',c(sim.GUESTS[g][0]),'net of can\'t',c(lambda r:sim.GUESTS[g][0](r) and not sim.GUESTS[g][1](r)))
run(['aware']*4,'revised guests, 6/3, no cap',first=6,second=3,cap=99)
run(['aware','aware','greedy','greedy'],'revised guests 6/3, 2 aware v 2 pts-only',first=6,second=3,cap=99)
gs=collections.defaultdict(lambda:[0,0,0])
for _ in range(G):
    ps,gp,mk,guests=game(R,['aware']*4,rng,first=6,second=3,cap=99)
    for g in guests: a=gs[g]; a[0]+=1; a[1]+=sum(mk[g]); a[2]+=sum(mk[g])==0
for g,a in sorted(gs.items(),key=lambda x:-x[1][1]/x[1][0]): print(f"   {g:10s} {a[1]/a[0]:4.1f} markers | none {a[2]/a[0]:4.0%}")
