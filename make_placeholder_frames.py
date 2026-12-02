# Interim hero frames: slow zoom/pan across the real photos with cross-fades.
# Replace with the Higgsfield video export (see README) once it exists.
import os, glob
from PIL import Image
N=96
SHOTS=['images/studio-detail.jpg','images/hero-group.jpg','images/tanami-traces.jpg','images/retrospective.jpg']
def crop(im,W,H,t):
    z=1.18-0.14*t                                   # slow push-out
    s=max(W/im.width,H/im.height)*z
    w,h=int(im.width*s),int(im.height*s); r=im.resize((w,h),Image.LANCZOS)
    x=int((w-W)*(0.35+0.3*t)); y=int((h-H)*0.5)
    return r.crop((x,y,x+W,y+H))
for name,(W,H) in {'desktop':(1920,1080),'mobile':(1080,1920)}.items():
    d=f'frames/{name}';os.makedirs(d,exist_ok=True)
    for f in glob.glob(d+'/*.webp'): os.remove(f)
    srcs=[Image.open(p).convert('RGB') for p in SHOTS]; seg=N/len(SHOTS); fade=seg*0.3
    for i in range(N):
        k=min(int(i/seg),len(SHOTS)-1); t=(i-k*seg)/seg
        fr=crop(srcs[k],W,H,t)
        if k+1<len(SHOTS) and i>(k+1)*seg-fade:
            a=(i-((k+1)*seg-fade))/fade; fr=Image.blend(fr,crop(srcs[k+1],W,H,0),a)
        fr.save(f'{d}/f_{i+1:04d}.webp',quality=72)
