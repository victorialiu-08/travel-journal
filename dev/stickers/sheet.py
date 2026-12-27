import sys,glob
from PIL import Image,ImageDraw
ccs=sys.argv[2].split();im=Image.new('RGB',(8*170,len(ccs)*172),'#fffdf9');d=ImageDraw.Draw(im)
for r,c in enumerate(ccs):
  for i,f in enumerate(sorted(glob.glob(f'png/{c}-*.png'))):
    a=Image.open(f).resize((168,154));im.paste(a,(i%8*170,r*172),a);d.text((i%8*170+4,r*172+156),f[4:-4],fill='#333')
im.save(sys.argv[1])
