#!/usr/bin/env python3
"""Ingredient token sheets: 240 tokens, 18 mm, 30 of each kind, on two US Letter pages.
Print on card stock, or on label paper stuck to 18-20 mm wooden discs. Writes ../out/print_tokens.pdf."""
import os,subprocess
from render import token,chrome,ROOT
KINDS=['staple','dairy','meat','veg','fruit','spice','alcohol','wild']
PW,PH=215.9,279.4; D=18; G=1.5; COLS=10
def page(kinds):
    ox=(PW-(COLS*D+(COLS-1)*G))/2; oy=12; o=""
    for ki,k in enumerate(kinds):
        for i in range(30):
            r=ki*3+i//COLS; c=i%COLS
            o+=token(ox+D/2+c*(D+G),oy+D/2+r*(D+G),k,D/2)
    return f'<section style="width:{PW}mm;height:{PH}mm;page-break-after:always"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {PW} {PH}" width="{PW}mm" height="{PH}mm">{o}</svg></section>'
if __name__=="__main__":
    out=os.path.join(ROOT,"out"); hp=os.path.join(out,"print_tokens.html")
    doc=f'<!doctype html><meta charset="utf-8"><style>@page{{size:{PW}mm {PH}mm;margin:0}}html,body{{margin:0}}svg{{display:block}}*{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>'+page(KINDS[:4])+page(KINDS[4:])
    open(hp,"w").write(doc)
    subprocess.run([chrome(),"--headless=new","--no-sandbox","--disable-gpu","--no-pdf-header-footer",f"--print-to-pdf={os.path.join(out,'print_tokens.pdf')}",hp],check=True,capture_output=True)
    os.remove(hp); print("wrote print_tokens.pdf")
