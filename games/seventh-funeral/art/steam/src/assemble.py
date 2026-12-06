# Compose trailer frames (1920x1080@30) from recorded clips + cards, then write out/frames/%05d.jpg and a timeline json for audio.
import os, json, sys
from PIL import Image, ImageEnhance
FPS=30; BG=(10,8,7)
SEG=[ # kind, name, src_start, length, extra
 ('card','c1',0,75,{}),
 ('card','c2',0,105,{}),
 ('clip','wake',20,170,{'over':'c3','over_from':70}),
 ('clip','hub',0,90,{}),
 ('clip','road',25,60,{}),('clip','shop',25,60,{}),('clip','graves',25,60,{}),('clip','wedding',25,60,{}),
 ('clip','procession',25,60,{}),('clip','ferry',25,60,{}),('clip','kitchen',25,60,{}),
 ('card','c4',0,105,{}),
 ('clip','scare',8,55,{}),
 ('card','c5',0,60,{}),
 ('clip','yin',40,105,{}),('clip','boss0',20,120,{}),('clip','boss5',15,120,{}),('clip','boss6',10,140,{}),
 ('end','end',0,210,{}),
]
os.makedirs('out/frames',exist_ok=True)
cache={}
def shade():
    if 'shade' not in cache:
        import numpy as np
        y=np.linspace(0,1,1080)[:,None]; x=np.linspace(-1,1,1920)[None,:]
        a=np.clip((y-0.45)/0.25,0,1)*0.78*np.clip(1.25-np.abs(x)*0.6,0,1)
        arr=np.zeros((1080,1920,4),np.uint8); arr[...,3]=(a*255).astype(np.uint8); arr[...,:3]=8
        cache['shade']=Image.fromarray(arr,'RGBA')
    return cache['shade']
def card(n):
    if n not in cache: cache[n]=Image.open(f'cards/{n}.png').convert('RGBA')
    return cache[n]
def fade(i,L,fi,fo):
    a=1.0
    if fi and i<fi: a=min(a,(i+1)/fi)
    if fo and i>=L-fo: a=min(a,(L-i)/fo)
    return a
idx=0; tl=[]
for k,(kind,name,s0,L,ex) in enumerate(SEG):
    prev=SEG[k-1][0] if k else None; nxt=SEG[k+1][0] if k+1<len(SEG) else None
    tl.append({'name':name,'kind':kind,'t0':idx/FPS,'t1':(idx+L)/FPS})
    for i in range(L):
        if kind=='clip':
            fi = 10 if prev!='clip' else 0; fo = 10 if nxt!='clip' else 0
            if name=='scare': fi=0
            im=Image.open(f'trailer/{name}/{s0+i:05d}.jpg').convert('RGBA')
            if 'over' in ex and i>=ex['over_from']:
                o=card(ex['over']).copy(); a=min(1,(i-ex['over_from'])/12); a=min(a,(L-i)/10)
                sh=shade().copy(); sh.putalpha(sh.getchannel('A').point(lambda v:int(v*a))); im.alpha_composite(sh)
                o.putalpha(o.getchannel('A').point(lambda v:int(v*a))); im.alpha_composite(o)
            a=fade(i,L,fi,fo)
            if a<1: im=Image.blend(Image.new('RGBA',im.size,BG+(255,)),im,a)
        else:
            im=Image.new('RGBA',(1920,1080),BG+(255,)); o=card(name).copy()
            a=fade(i,L,14 if kind=='card' else 24, 14 if kind=='card' else 30)
            o.putalpha(o.getchannel('A').point(lambda v:int(v*a))); im.alpha_composite(o)
        im.convert('RGB').save(f'out/frames/{idx:05d}.jpg',quality=94); idx+=1
json.dump({'frames':idx,'segs':tl},open('out/timeline.json','w'),indent=1)
print('frames',idx, idx/FPS,'s')
