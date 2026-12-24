# scripts/make_horn_masks.py: find the horn pixels of every frame of a Minotaur sheet, for the horn looks
# (docs/HORNFALL_MASTER.md (VERSUS_REWARDS_DESIGN), slice R4). Writes sprites/px/horns/<sheet>.js. Needs numpy, scipy, Pillow and node.
# CHECK=<folder> also writes a contact sheet to look at. Run it again after a Minotaur sheet is imported again. Frame 0 of each row by a static rule (horn coloured pieces that reach the
# top of the figure); each later frame only where horn colour lies within a few pixels of the frame before (so a weapon handle of the
# same colour is not taken up, and a falling figure keeps its horns).
import json, colorsys, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import os, subprocess, base64
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D=os.path.join(ROOT,'sprites','px')+os.sep
S=json.loads(subprocess.check_output(['node','-e',"require(process.argv[1]);console.log(JSON.stringify(PX_SHEETS))",os.path.join(D,'sheets.js')]))
KINDS=['minotaur','tactician','tactician_bomb','scout']   # the Bruiser (horns the colour of his shadows) and the Blind One (no horns) have none yet
def hsv(a):
    r,g,b=[a[...,i].astype(float)/255 for i in range(3)]; mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b); v=mx; s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    d=np.maximum(mx-mn,1e-6); h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6
    return h,s,v
def cand(kind,a):
    h,s,v=hsv(a); op=a[...,3]>200; r,g,b=[a[...,i].astype(int) for i in range(3)]
    if kind in('minotaur',): m=(h>.045)&(h<.17)&(v>.22)&(s<.68)
    elif kind.startswith('tactician'): m=(h>.06)&(h<.19)&(v>.40)&(s<.62)&(s>.12)
    elif kind=='scout': m=(s<.30)&(v>.17)&(v<.66)&(b<=np.maximum(r,g)+6)
    elif kind.startswith('bruiser'): m=(v>.12)&(v<.50)&(s<.50)&(r>=b)
    return m&op
ST=np.ones((3,3),bool); NEAR=13
def static(kind,a):
    op=a[...,3]>200
    if not op.any(): return np.zeros(op.shape,bool)
    ys=np.where(op.any(1))[0]; top,bot=ys[0],ys[-1]; H=bot-top+1
    lab,n=ndi.label(cand(kind,a),ST); out=np.zeros(op.shape,bool)
    for i in range(1,n+1):
        c=lab==i; sz=c.sum(); cy=np.where(c.any(1))[0]; cx=np.where(c.any(0))[0]
        if sz>=22 and cy[0]<=top+H*0.20 and cy[-1]<=top+H*0.42 and (cx[-1]-cx[0])<=46: out|=c
    return out
def masks(kind,R=6):
    L=S[kind]; w,h=L['cell']; im=np.array(Image.open(D+kind+'.png').convert('RGBA')); cols=im.shape[1]//w; rows=im.shape[0]//h
    M=np.zeros(im.shape[:2],bool)
    cell=lambda r,c: im[r*h:(r+1)*h,c*w:(c+1)*w]
    if 'rot' in L:
        for d,c in L['rot'].items(): M[0:h,c*w:(c+1)*w]=static(kind,cell(0,c))
    for an,dirs in L['anims'].items():
        for d,q in dirs.items():
            c0=q.get('c0',0); prev=None; base=0; dead=False
            for f in range(q['n']):
                a=cell(q['row'],c0+f); st=static(kind,a)
                if prev is None: m=st; base=max(1,m.sum())
                else:
                    m=cand(kind,a)&ndi.binary_dilation(prev,ST,iterations=R)
                    lab,n=ndi.label(m,ST)   # crumbs go
                    for i in range(1,n+1):
                        if (lab==i).sum()<6: m[lab==i]=False
                    if m.sum()<base*0.35 and st.sum()>=base*0.5: m=st
                    elif an=='death' and prev.any() and kind=='minotaur':   # the fall: whole horn coloured pieces that lie close to where the horns were a frame ago
                        dist=ndi.distance_transform_edt(~prev); lab2,n2=ndi.label(cand(kind,a),ST)
                        for i in range(1,n2+1):
                            c=lab2==i; sz=c.sum()
                            if 10<=sz<=base*0.62 and dist[c].min()<=NEAR:
                                yy,xx=np.nonzero(c)
                                if (xx.max()-xx.min())<27 and (yy.max()-yy.min())<27: m|=c
                    if m.sum()>base*1.35: m&=ndi.binary_dilation(prev,ST,iterations=2)
                if an=='death':
                    if f and (dead or m.sum()<base*0.5): dead=True; m=np.zeros_like(m)   # the horns were lost in the fall: the body keeps plain ones, whole, not half
                prev=m if not (an=='death' and dead) else prev; M[q['row']*h:(q['row']+1)*h,(c0+f)*w:(c0+f+1)*w]=m
    return im,M
RAMP=[(50,4,0),(170,30,0),(255,120,10),(255,235,130)]
def paint(im,M,ramp=RAMP):
    o=im.copy(); lum=(im[...,0]*.3+im[...,1]*.59+im[...,2]*.11)/255; t=np.clip((lum-.12)/.6,0,.999)*(len(ramp)-1); i=t.astype(int); f=(t-i)[...,None]
    R=np.array(ramp,float); col=R[i]*(1-f)+R[np.minimum(i+1,len(ramp)-1)]*f; o[M,:3]=col[M].astype(np.uint8); return o
def sheet(kind,picks,scale=1.0,out=None):
    im,M=masks(kind); p=paint(im,M); L=S[kind]; w,h=L['cell']; rowsimg=[]
    for an,d,step in picks:
        q=L['anims'][an][d]; fr=list(range(0,q['n'],step)); strip=Image.new('RGBA',(len(fr)*w,h),(70,66,60,255))
        for i,f in enumerate(fr): strip.alpha_composite(Image.fromarray(p[q['row']*h:(q['row']+1)*h,(q.get('c0',0)+f)*w:(q.get('c0',0)+f+1)*w]),(i*w,0))
        rowsimg.append(strip)
    W=max(r.width for r in rowsimg); o=Image.new('RGBA',(W,sum(r.height for r in rowsimg)),(70,66,60,255)); y=0
    for r in rowsimg: o.alpha_composite(r,(0,y)); y+=r.height
    if scale!=1: o=o.resize((int(o.width*scale),int(o.height*scale)),0)
    o.convert('RGB').save(out or kind+'_chk.png'); return im,M
def encode(kind):
    im,M=masks(kind); w,h=S[kind]['cell']; cols=im.shape[1]//w; rows=im.shape[0]//h; out=bytearray(); px=0
    for r in range(rows):
        for c in range(cols):
            m=M[r*h:(r+1)*h,c*w:(c+1)*w]; runs=[]
            for y in np.nonzero(m.any(1))[0]:
                xs=np.nonzero(m[y])[0]; st=xs[0]; pv=xs[0]
                for x in xs[1:]:
                    if x!=pv+1: runs.append((y,st,pv-st+1)); st=x
                    pv=x
                runs.append((y,st,pv-st+1))
            out+=bytes([len(runs)>>8,len(runs)&255])
            for y,x,n in runs: out+=bytes([y,x,n]); px+=n
    return cols,rows,bytes(out),px
if __name__=='__main__':
    os.makedirs(os.path.join(D,'horns'),exist_ok=True)
    for k in (sys.argv[1:] or KINDS):
        cols,rows,b,px=encode(k)
        open(os.path.join(D,'horns',k+'.js'),'w').write("// made by scripts/make_horn_masks.py: do not edit by hand\n(window.PX_HORNS=window.PX_HORNS||{})['%s']={cols:%d,rows:%d,d:'%s'};\n"%(k,cols,rows,base64.b64encode(b).decode()))
        print(k,cols,'x',rows,'cells,',px,'horn pixels,',len(b)//1024,'KB')
        if os.environ.get('CHECK'):   # a contact sheet to look at: every row, every other frame, horns in ember
            L=S[k]; sheet(k,[(a,d,2) for a in L['anims'] for d in L['anims'][a]],1.0,os.path.join(os.environ['CHECK'],k+'_horns.png'))
