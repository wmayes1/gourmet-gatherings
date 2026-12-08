import sys,random,collections,statistics as st
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import sim2
from sim2 import *
R=load2(sys.argv[1]); rng=random.Random(7); G=3000
def run(kinds,label,**kw):
    tk=collections.defaultdict(list); wins=collections.Counter(); share=[]; S=collections.Counter(); marg=[]
    for _ in range(G):
        k=kinds[:]; rng.shuffle(k)
        ps,gp,mk,guests=game(R,k,rng,stats=S,**kw)
        tot=[p.pts+gp[p.i] for p in ps]; mx=max(tot); ws=[p for p in ps if tot[p.i]==mx]
        for p in ws: wins[p.kind]+=1/len(ws)
        for p in ps: tk[p.kind].append(tot[p.i])
        share.append(sum(gp)/sum(tot)); s=sorted(tot); marg.append(s[-1]-s[-2])
    print(f"{label:40s} share {st.mean(share):.0%} margin {st.mean(marg):.1f} | "+" ".join(f"{k}:{st.mean(v):.1f}/{wins[k]/G:.0%}" for k,v in tk.items()))
    print('   ',{k:round(v/G,2) for k,v in sorted(S.items())})
run(['aware']*4,'no powers',powers=False)
run(['aware']*4,'powers')
run(['aware','aware','nopow','nopow'],'2 use powers v 2 ignore')
run(['aware','aware','greedy','greedy'],'2 full v 2 points-only')
CH=['diva','renegade','weaver','alchemist','sorceress','sous']
def chefrun(label,tw,n=4,G=5000):
    sim2.TW.clear(); sim2.TW.update(tw)
    w=collections.Counter(); c=collections.Counter(); tot_=collections.defaultdict(list)
    for _ in range(G):
        ch=rng.sample(CH,n)
        ps,gp,mk,guests=game(R,['aware']*n,rng,chefs=ch)
        tot=[p.pts+gp[p.i] for p in ps]; mx=max(tot); ws=[p for p in ps if tot[p.i]==mx]
        for p in ps: c[p.chef]+=1; tot_[p.chef].append(tot[p.i])
        for p in ws: w[p.chef]+=1/len(ws)
    print(f"{label:30s}"+"  ".join(f"{k} {w[k]/c[k]:.0%}/{st.mean(tot_[k]):.1f}" for k in CH))
chefrun('as written 4p',[])
B=['ren_sub_only','diva2','alch_meat2','sorc3','sous_gather','ren_start3']
chefrun('revised 4p',B); chefrun('revised 3p',B,n=3); chefrun('revised 5p',B,n=5); chefrun('revised 2p',B,n=2)
