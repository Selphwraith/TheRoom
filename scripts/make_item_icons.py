#!/usr/bin/env python3
"""Makes the weapon and device icons (sprites/icons/<type>.png, 40x40) from the Pixellab
player sheets. Run from the repo root after the sheets change:  python3 scripts/make_item_icons.py

How: each weapon sheet is on the same canvas as the unarmed player sheet, so the weapon is
whatever differs from the unarmed frame (hand pixels are filtered out). Club, torch, bow,
stun bow, xbow and stun xbow come from their sheets; dynamite from the dynamite set sheet.
The knife, mine and noisemaker are drawn here, and the Slayer is the stun xbow turned crimson.
Needs: node, Pillow, numpy, scipy."""
import json, subprocess, colorsys, os
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
S=json.loads(subprocess.check_output(['node','-e',"global.window=global;require('./sprites/px/sheets.js');console.log(JSON.stringify(PX_SHEETS))"]))
DIRS=['south','south-east','east','north-east','north','north-west','west','south-west']
def frame(name,row,col):
    d=S[name]; c=d['cell'][0]
    im=Image.open('sprites/px/%s.png'%name).convert('RGBA')
    return im.crop((col*c,row*c,col*c+c,row*c+c)), c
def rot(name,di): return frame(name,0,di)  # col = direction (rotations row)
def aligned(base,wc,w):
    # center the base's 72 cell on the weapon's cell
    out=Image.new('RGBA',(w,w),(0,0,0,0)); o=(w-base.width)//2; out.paste(base,(o,o)); return out
def diff(weap,di):
    b,bc=rot('player',di); w,wc=rot(weap,di)
    b=np.array(aligned(b,bc,wc)); w=np.array(w)
    da=np.abs(w[...,3].astype(int)-b[...,3].astype(int))
    dc=np.abs(w[...,:3].astype(int)-b[...,:3].astype(int)).sum(2)
    m=(w[...,3]>40)&((da>60)|(dc>90))
    return w,m

SKIN=[(155,130,110),(194,175,144),(126,111,88),(113,97,71)]
def extract(n,di,keep=0.12,skin=True,dil=2,box=None):
    w,m=diff(n,di)
    if skin:
        rgb=w[...,:3].astype(int)
        for s in SKIN: m&=~(np.abs(rgb-np.array(s)).sum(2)<40)
    if box: 
        bm=np.zeros_like(m); bm[box[1]:box[3],box[0]:box[2]]=True; m&=bm
    d=ndi.binary_dilation(m,iterations=dil); lab,k=ndi.label(d)
    sizes=ndi.sum(m,lab,range(1,k+1)); mx=sizes.max()
    mm=m&np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>=mx*keep])
    ys,xs=np.where(mm); img=np.zeros_like(w); img[mm]=w[mm]
    return Image.fromarray(img).crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
def dynamite():
    d=S['player_dynamite_set']; c=d['cell'][0]; im=Image.open('sprites/px/player_dynamite_set.png').convert('RGBA')
    f=np.array(im.crop((4*c,1*c,5*c,2*c)))   # south, a frame with no spark (col0 is the reference column)
    red=(f[...,3]>200)&(f[...,0]>f[...,1]+45)&(f[...,0]>f[...,2]+45)
    ys,xs=np.where(red); sel=ys>c*0.7
    y0,y1,x0,x1=ys[sel].min()-1,ys[sel].max()+2,xs[sel].min()-1,xs[sel].max()+2
    return Image.fromarray(f).crop((x0,y0,x1,y1))
PICK={'knife':('player_knife',6,.12),'club':('player_club',3,.12),'torch':('player_torch',4,.12),
      'bow':('player_bow',4,.7),'xbow':('player_xbow',6,.3),'stunbow':('player_stunbow',6,.7),'stunxbow':('player_stunxbow',6,.3)}
icons={k:extract(*v) for k,v in PICK.items()}
def knife():
    w,m=diff('player_knife',6); rgb=w[...,:3].astype(int)
    br=m&(rgb.min(2)>120); ys,xs=np.where(br)
    near=ndi.binary_dilation(br,iterations=3); k=m&near
    ys,xs=np.where(k); img=np.zeros_like(w); img[k]=w[k]
    return Image.fromarray(img).crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
icons['knife']=knife()
icons['xbow']=extract('player_xbow',6,.3,True,2,(0,0,38,90))
icons['stunxbow']=extract('player_stunxbow',6,.3,True,2,(0,0,38,90))
icons['bow']=extract('player_bow',4,.9,True,1)
icons['dynamite']=dynamite()

OUT='sprites/icons'; os.makedirs(OUT,exist_ok=True)
def grid(rows,pal):
    h=len(rows); w=max(len(r) for r in rows); im=Image.new('RGBA',(w,h),(0,0,0,0)); px=im.load()
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch in pal: px[x,y]=pal[ch]+(255,)
    return im
K=(28,22,20)
# KNIFE: a short steel blade, brass guard, leather grip (blade points up and right)
knife=grid([
"..........KK",
".........KWWK",
"........KWWsK",
".......KWWsK.",
"......KWWsK..",
".....KWWsK...",
"....KWWsK....",
"...KWWsK.....",
"..KGgWsK.....",
".KGGgKK......",
"KGGgK........",
".KgKHK.......",
"..KKHhK......",
"....KhhK.....",
".....KKK.....",
],{'K':K,'W':(224,229,238),'s':(140,150,168),'G':(214,170,70),'g':(150,112,40),'H':(136,84,58),'h':(80,50,30)})
# MINE: a round plate, studs, a red light
def mine():
    n=15; im=Image.new('RGBA',(n,n),(0,0,0,0)); px=im.load(); c=(n-1)/2
    for y in range(n):
        for x in range(n):
            d=((x-c)**2+(y-c)**2)**.5
            if d<=7.2:
                col=K if d>6.0 else (86,88,96)
                if d<=6.0:
                    if (x-c)+(y-c)<-3: col=(120,124,134)       # top left glint
                    if d<=3.6: col=(52,54,62)                  # inner ring
                    if d<=2.4: col=(176,28,28)
                    if d<=1.2: col=(255,120,110)
                px[x,y]=col+(255,)
    for (x,y) in [(2,7),(12,7),(7,2),(7,12)]: px[x,y]=(190,194,204,255)
    return im
# NOISEMAKER: a brass bell with a ring and a clapper
noisemaker=grid([
"......KKKK......",
".....K.KK.K.....",
".....K....K.....",
"......KKKK......",
"......KYYK......",
".....KYYyyK.....",
"....KYYYyyyK....",
"....KYYYyyyK....",
"...KYYYYyyyyK...",
"...KYYYYyyyyK...",
"..KYYYYYyyyyyK..",
"..KYYYYYyyyyyK..",
".KOOOOOOOOOOOOK.",
".KKKKKKKKKKKKKK.",
"....KKKKKKKK....",
".....KDDDDK.....",
".....KDDDDK.....",
"......KKKK......",
],{'K':K,'Y':(250,206,70),'y':(190,130,24),'O':(140,92,18),'D':(120,86,30)})
def hue_shift(im,deg):
    a=np.array(im).astype(float)/255; out=a.copy()
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if a[y,x,3]>0:
                h,s,v=colorsys.rgb_to_hsv(*a[y,x,:3])
                if s>0.25: h=(h+deg/360)%1; s=min(1,s*1.1)
                out[y,x,:3]=colorsys.hsv_to_rgb(h,s,v)
    return Image.fromarray((out*255).astype('uint8'))
icons['knife']=knife; icons['mine']=mine(); icons['noisemaker']=noisemaker
icons['slayer']=hue_shift(icons['stunxbow'],-190)   # the stun xbow's blue becomes crimson
def strung(im):
    a=np.array(im); ys,xs=np.where(a[...,3]>40)
    t=(xs[ys.argmin()],ys.min()); b=(xs[ys.argmax()],ys.max()); n=max(b[1]-t[1],1)
    for i in range(n+1):
        x=round(t[0]+(b[0]-t[0])*i/n); y=t[1]+i
        if a[y,x,3]==0: a[y,x]=(222,210,176,255)
    return Image.fromarray(a)
icons['bow']=strung(icons['bow'])
def rim(im):
    a=np.array(im); m=a[...,3]>40; d=ndi.binary_dilation(m,structure=np.ones((3,3)))&~m
    r=np.zeros_like(a); r[d]=(236,226,204,64); r[m]=a[m]
    return Image.fromarray(r)
def fit(im,size=40):
    s=max(1,min(3,size//max(im.size)))
    im=im.resize((im.width*s,im.height*s),Image.NEAREST); im=rim(Image.fromarray(np.pad(np.array(im),((1,1),(1,1),(0,0)))))
    # keep the rim inside the canvas
    out=Image.new('RGBA',(size,size),(0,0,0,0)); out.alpha_composite(im,((size-im.width)//2,(size-im.height)//2)); return out

ORDER=['knife','club','torch','bow','xbow','stunbow','stunxbow','slayer','mine','noisemaker','dynamite']
if __name__=='__main__':
    for k in ORDER: fit(icons[k]).save('%s/%s.png'%(OUT,k))
    print('wrote',len(ORDER),'icons to',OUT)
