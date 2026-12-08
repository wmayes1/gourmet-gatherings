import sys,csv,re,openpyxl,warnings
warnings.filterwarnings("ignore")
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from sim2 import load2
import sim
SRC=sys.argv[1]; OUT=sys.argv[2]
R=load2(SRC)
wb=openpyxl.load_workbook(SRC,data_only=True); ws=wb['recipes']
rows=list(ws.iter_rows(values_only=True)); h=[str(x).strip() if x else x for x in rows[0]]
Q={r[1]:dict(zip(h,r)) for r in rows[1:] if r[1]}
SMALL={'and','of','with','on','in','a','the','au','de','la','al','e','for','to'}
def tc(s):
    s=str(s).strip(); out=[]
    for i,w in enumerate(s.split()):
        out.append(w if (w.lower() in SMALL and i) else (w[0].upper()+w[1:] if w.islower() or w[0].islower() else w))
    return " ".join(out)
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
ST={'ice cream maker':'icecream'}
with open(OUT+'/recipes.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['id','name','subtitle','course','points','station','staple','dairy','meat','veg','fruit','spice','alcohol','diet','cuisine','fusion','allergens','power','twin','quote','ingredients','art'])
    for i,r in enumerate(R,1):
        d=Q[r['name']]; cu=str(d['cuisine'] or '').replace('_fusion','').strip()
        cu2=str(d['cuisine2'] or '').replace('_fusion','').strip()
        pw=r['pw'] or ''; twin=''
        if r['old']=='Twin': pw='twin'; twin=tc(d.get('matchRecipe') or '')
        q=str(d['quote'] or '').strip(); q='' if q=='None' else q
        w.writerow([f"R{i:03d}",tc(r['name']),str(r['sub'] or '').strip(),r['course'],r['pts'],ST.get(r['station'],r['station'])]+[r['cost'][k] for k in ['staple','dairy','meat','veg','fruit','spice','alcohol']]+[r['diet'],tc(cu)+(' / '+tc(cu2) if cu2 and cu2!=cu else ''),'yes' if r['fusion'] else '',';'.join(sorted(a.replace('tree nuts','treenut') for a in r['al'])),pw,twin,q,str(d.get('ingredients') or '').strip(),slug(r['name'])+'.png'])
G=[('G01','Lolly Cooper','Desserts','','course=dessert',''),
('G02','Wilfred Bitterman','Any side, and vegetarian or vegan appetizers','Desserts','course=side OR (course=appetizer AND diet in vegan|vegetarian)','course=dessert'),
('G03','Rico Tapas','Appetizers','','course=appetizer',''),
('G04','Max Merriweather','Cocktails','','subtitle=cocktail',''),
('G05','Kimiko Nakamura','Asian dishes, not fusions','','cuisine has Asia AND fusion=no',''),
('G06','Sofia Rodriguez','Fusion dishes','','fusion=yes',''),
('G07','Lazer Buffington','Mains with meat','Vegan appetizers, mains and sides','course=main AND meat>0','course in appetizer|main|side AND diet=vegan'),
('G08','Herb Zelenchukova','Vegetarian or vegan appetizers, mains and sides','Any dish with meat','course in appetizer|main|side AND diet in vegan|vegetarian','meat>0'),
('G09','Blaise Delgado','Appetizers, mains and sides with spice','','course in appetizer|main|side AND spice>0',''),
('G10','Shelly Carver','Food worth 4 or 5 points','Peanuts','course!=drink AND points>=4','allergens has peanut'),
('G11','Alexandra Cameron','Pescatarian dishes and anything with fish','Shellfish','diet=pescatarian OR allergens has fish','allergens has shellfish'),
('G12','Hazel Baum','Food with fruit','Tree nuts','course!=drink AND fruit>0','allergens has treenut')]
with open(OUT+'/guests.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['id','name','loves','wont','loves_rule','wont_rule','art'])
    for g in G: w.writerow(list(g)+[slug(g[1])+'.png'])
CH=[('C01','Dessert Diva','Your desserts cost 1 less staple and 1 less dairy.','staple;staple;staple;dairy;dairy'),
('C02','Flavor Renegade','You may spend spice in place of meat or vegetables.','staple;veg;meat;spice;spice;spice;spice'),
('C03','Spirit Weaver','Take 1 extra alcohol at the Bar. After any of your chefs acts, you may also prepare 1 drink.','fruit;fruit;spice;alcohol'),
('C04','Protein Alchemist','When you take meat at the Refrigerator, take 2.','staple;meat;meat;spice'),
('C05','Ice Cream Sorceress','+3 points for each Ice Cream Maker recipe you serve.','staple;fruit;dairy;dairy'),
('C06','Skinny Sous','Once per round, you may place a chef on a full Pantry, Refrigerator, Fruit Bowl or Spice Rack.','staple;dairy;veg')]
with open(OUT+'/chefs.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['id','name','ability','start','art'])
    for c in CH: w.writerow(list(c)+[slug(c[1])+'.png'])
ws=wb['themes']; tr=list(ws.iter_rows(values_only=True))
with open(OUT+'/themes.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['id','name','condition','points','art']); k=0
    for r in tr[1:]:
        if r[0] and r[1] and r[3] is not None and k<20:
            k+=1; p=r[3]; p=int(p) if isinstance(p,(int,float)) and float(p).is_integer() else p
            w.writerow([f"T{k:02d}",str(r[0]).strip(),str(r[1]).strip(),p,slug(str(r[0]))+'.png'])
PW=[('spare','Spare Ingredients','prepared','Take 1 ingredient of your choice.'),('quick','Quick','prepared','You may prepare another recipe at this station.'),
('search','Shaken','served','Search for a recipe.'),('pairing','Pairing','served','Add 1 marker to a guest who loved another dish you served this round.'),
('ice','Icebreaker','served','Place 1 marker on a guest where you have none.'),('second','Second Helping','served','One guest who loves this takes 2 markers, not 1.'),
('crowd','Crowd-Pleaser','served','If 2 or more guests love this, +2 points.'),('hot','Hot from the Oven','served','+2 points if you prepared this dish this round.'),
('twin','Twins','endnight','+2 points if you also served {twin}.')]
with open(OUT+'/powers.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['key','name','timing','text']); w.writerows(PW)
DP=[('appetizer',15,2,0,0,0,1,3,'from the design history'),('appetizer',7,1,1,0,1,0,2,'from the design history'),
('appetizer',3,1,0,0,0,0,1,'PLACEHOLDER'),('side',4,0,1,0,0,1,1,'PLACEHOLDER'),('side',11,0,2,0,1,0,3,'PLACEHOLDER'),('side',14,1,1,0,0,1,3,'PLACEHOLDER'),
('main',2,0,0,1,0,0,1,'PLACEHOLDER'),('main',9,1,0,1,0,1,3,'PLACEHOLDER'),('main',15,0,1,2,0,0,4,'PLACEHOLDER'),
('dessert',5,1,0,0,1,0,2,'PLACEHOLDER'),('dessert',10,1,0,0,2,0,3,'PLACEHOLDER'),('dessert',13,2,0,0,1,1,4,'PLACEHOLDER')]
with open(OUT+'/dinner_party.sample.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['suit','value','grain','veg','meat','dairy','spice','stars','note']); w.writerows(DP)
print(open(OUT+'/themes.csv').read()[:900]); print(open(OUT+'/recipes.csv').read()[:700])
import collections
print(collections.Counter(l.split(',')[-4] for l in open(OUT+'/recipes.csv').read().splitlines()[1:] ))
