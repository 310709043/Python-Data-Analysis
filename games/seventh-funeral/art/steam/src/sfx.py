import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000
def gong(dur=6.0, f0=98, v=.8):
    t=np.arange(int(SR*dur))/SR; y=np.zeros_like(t)
    for i,r in enumerate([1,1.47,2.09,2.76,3.52,4.9]):
        f=f0*r; dec=3.2-i*.35; fr=f*(1-0.015*(1-np.exp(-t/dec)))
        y+= v*.9/(i+1)*np.sin(2*np.pi*np.cumsum(fr)/SR)*np.exp(-t*(4.0/dec))*np.minimum(1,t/0.004)
    n=np.random.default_rng(1).standard_normal(len(t)); sos=butter(2,[900,1600],'bandpass',fs=SR,output='sos')
    return y+.35*v*sosfilt(sos,n)*np.exp(-t/0.05)
def reverb(y, secs=2.5, wet=.35):
    rng=np.random.default_rng(2); n=int(SR*secs); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*2.6)
    w=fftconvolve(y, ir); w/=np.max(np.abs(w))+1e-9; out=np.zeros(len(w)); out[:len(y)]+=y; return out*(1-wet)+w*wet*np.max(np.abs(y))
def save(name,y):
    y=y/(np.max(np.abs(y))+1e-9)*.9; wavfile.write(f'audio/{name}.wav',SR,(np.stack([y,y],1)*32767).astype(np.int16))
save('gong', reverb(gong())); save('gong_low', reverb(gong(f0=73, dur=7)))
t=np.arange(int(SR*2.6))/SR; rng=np.random.default_rng(3); hit=np.zeros_like(t)
for f in [311,330,466,494,740]: hit+=np.sin(2*np.pi*f*t+rng.random()*6)*np.exp(-t*2.2)
sub=np.sin(2*np.pi*np.cumsum(60*np.exp(-t*1.4)+28)/SR)*np.exp(-t*1.3)
nz=sosfilt(butter(2,[2000,9000],'bandpass',fs=SR,output='sos'),rng.standard_normal(len(t)))*np.exp(-t*5)
y=(.5*hit+.9*sub+.6*nz)*np.minimum(1,t/0.006); save('sting', reverb(y,2.0,.3)); print('ok')
