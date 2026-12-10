#!/usr/bin/env python3
"""Makes the Minotaur head icons (sprites/icons/head_<kind>.png, 32x32) from the Pixellab
sheets: the head of each kind's front facing idle frame, so the roster in the status bar, the
Hunter class cards and the replay show the same creature the maze does. Run from the repo root
after a sheet changes:  python3 scripts/make_head_icons.py     Needs: node, Pillow."""
import json, subprocess
from PIL import Image
S=json.loads(subprocess.check_output(['node','-e',"global.window=global;require('./sprites/px/sheets.js');console.log(JSON.stringify(PX_SHEETS))"]))
for n in ['minotaur','bruiser','scout','blind','tactician']:
    d=S[n]; c=d['cell'][0]; a=d['anims']['idle']['south']
    im=Image.open('sprites/px/%s.png'%n).convert('RGBA').crop((0,a['row']*c,c,(a['row']+1)*c))
    x0,y0,x1,y1=im.getbbox()
    # the head: the top of the figure (horns included). Centre it on the weight of the top third
    # (a weapon held out to one side must not drag the crop), then take a square of ~56% of the height.
    import numpy as np
    a_=np.array(im)[...,3]>40
    top=a_[y0:y0+max(4,int((y1-y0)*0.33))]
    xs=np.nonzero(top.any(0))[0]; wts=top.sum(0)
    cx=int((xs*wts[xs]).sum()/wts[xs].sum())
    side=int((y1-y0)*0.56)
    head=im.crop((cx-side//2,y0,cx-side//2+side,y0+side))
    hb=head.getbbox(); head=head.crop(hb)
    w,h=head.size; s=max(w,h)
    sq=Image.new('RGBA',(s,s),(0,0,0,0)); sq.paste(head,((s-w)//2,s-h))
    name='head_minotaur' if n=='minotaur' else 'head_'+n
    sq.resize((32,32),Image.NEAREST if s>=32 else Image.NEAREST).save('sprites/icons/%s.png'%name)
    print(name,(w,h))
