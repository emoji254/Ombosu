# Draws regions.json over source/front.png and source/back.png (both halves) to check the tracing by eye.
# Run from this folder: python3 check-regions.py  -> front-ov.png, back-ov.png (do not commit those).
import json,sys
from PIL import Image,ImageDraw
R=json.load(open('regions.json'))
cols={}
import colorsys
for side in ['front','back']:
  im=Image.open('source/'+side+'.png').convert('RGB'); d=ImageDraw.Draw(im,'RGBA')
  for i,(k,p) in enumerate(R[side].items()):
    c=tuple(int(v*255) for v in colorsys.hsv_to_rgb(i/12,1,1))
    for pts in (p,[[1024-x,y] for x,y in p]):
      d.polygon([tuple(q) for q in pts],fill=c+(70,),outline=c+(255,))
    x=sum(q[0] for q in p)/len(p);y=sum(q[1] for q in p)/len(p);d.text((x-15,y),k[:6],fill=(0,0,0))
  im.save(side+'-ov.png')
