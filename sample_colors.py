# Prints the dominant glaze colours per image + 12 swatches overall.
# Only saturated, reasonably bright pixels count, so grey studio backdrops and shadows are ignored.
import glob, colorsys
from PIL import Image
from collections import Counter
def dom(p,k=1):
    im=Image.open(p).convert('RGB').resize((160,160));c=Counter()
    for r,g,b in im.tobytes() and zip(*[iter(im.tobytes())]*3):
        h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
        if s<.38 or v<.35: continue
        c[(r//20*20+10,g//20*20+10,b//20*20+10)]+=1
    return ['#%02x%02x%02x'%x for x,_ in c.most_common(k)]
allc=Counter()
for p in sorted(glob.glob('images/*.jpg')+glob.glob('images/*.png')):
    print(p,dom(p,3))
    for h in dom(p,3): allc[h]+=1
print('swatches:',[h for h,_ in allc.most_common(12)])
