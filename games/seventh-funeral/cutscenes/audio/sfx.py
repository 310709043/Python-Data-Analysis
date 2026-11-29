"""劇情動畫共用的程式合成音效。"""
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
import wave

SR = 44100
rng = np.random.default_rng(11)

def t_(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)
def env(n, a, r, curve=4.0):
    e = np.ones(n); na = max(1, int(SR * a)); e[:na] = np.linspace(0, 1, na)
    e *= np.exp(-curve * np.arange(n) / max(1, int(SR * r))); return e

def reverb(x, sec=2.6, decay=3.2, mix=0.45, seed=1):
    r = np.random.default_rng(seed); n = int(SR * sec)
    ir = r.standard_normal(n) * np.exp(-decay * np.arange(n) / n * 4); ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n; wet = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)
    return np.concatenate([x, np.zeros(n)]) * (1 - mix) + wet * mix

class Mix:
    def __init__(self, dur):
        self.N = int(SR * dur); self.L = np.zeros(self.N); self.R = np.zeros(self.N)
    def add(self, sig, at, gain=1.0, pan=0.0):
        i = int(SR * at); j = min(self.N, i + len(sig))
        if j <= i: return
        s = sig[:j - i] * gain
        self.L[i:j] += s * np.sqrt(0.5 * (1 - pan)); self.R[i:j] += s * np.sqrt(0.5 * (1 + pan))
    def silence(self, a, b, fade=.4):
        i, j = int(SR * a), int(SR * b); k = np.exp(-np.arange(j - i) / (SR * fade))
        self.L[i:j] *= k; self.R[i:j] *= k
    def write(self, path, fade_out=1.5):
        mx = max(np.abs(self.L).max(), np.abs(self.R).max()) or 1; g = .89 / mx
        fo = int(SR * fade_out); fl = np.ones(self.N); fl[-fo:] = np.linspace(1, 0, fo)
        pcm = (np.clip(np.stack([self.L * g * fl, self.R * g * fl], 1), -1, 1) * 32767).astype('<i2')
        with wave.open(path, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        print('wrote', path)

D4, E4, F4, G4, A4, B4, C5, D5, E5 = 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25

def suona(notes, bright=False):
    out = []; f_prev = notes[0][0]
    for f, d in notes:
        n = int(SR * d); tt = np.arange(n) / SR
        glide = np.minimum(1, tt / .07); f_t = f_prev + (f - f_prev) * glide
        vib = 1 + .012 * np.sin(2 * np.pi * 5.6 * tt) * np.clip(tt / .35, 0, 1)
        ph = 2 * np.pi * np.cumsum(f_t * vib) / SR
        tone = sum((1 / k ** .75) * (1.3 if k % 2 else 1) * np.sin(k * ph) for k in range(1, 14))
        out.append(tone * np.clip(tt / .04, 0, 1) * np.clip((d - tt) / .06, 0, 1)); f_prev = f
    s = np.concatenate(out)
    return bp(s, 500, 4200 if bright else 3200) + .4 * bp(s, 1100, 1700, 2)

def drone(dur, f=55.0, beat=.35):
    t = t_(dur); return np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * (f + beat) * t) + .3 * np.sin(2 * np.pi * f * 1.495 * t)

def crackle(dur):
    n = int(SR * dur); x = np.zeros(n)
    for _ in range(int(dur * 28)):
        i = rng.integers(0, n - 2000); m = int(SR * rng.uniform(.002, .02)); x[i:i + m] += hp(rng.standard_normal(m), 1500) * rng.uniform(.2, 1)
    return x + lp(rng.standard_normal(n), 300) * .3

def tink(f=3400):
    tt = t_(.8); return (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 2.7 * tt)) * np.exp(-tt * 9)

def hammer(big=False):
    tt = t_(1.2)
    thump = np.sin(2 * np.pi * (58 + 30 * np.exp(-tt * 30)) * tt) * np.exp(-tt * (5 if big else 7))
    wood = np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 16) * .6 + np.sin(2 * np.pi * 410 * tt) * np.exp(-tt * 28) * .3
    click = hp(rng.standard_normal(len(tt)), 2000) * np.exp(-tt * 60) * .5
    return reverb(thump + wood + click, 2.4 if big else 1.6, 2.2, .4, 17)

def beat():
    tt = t_(.35); return lp(np.sin(2 * np.pi * 48 * tt) * np.exp(-tt * 14), 200)

def gong(base=98):
    tt = t_(5.0)
    g = sum(np.sin(2 * np.pi * f * (1 - .015 * (1 - np.exp(-tt * 2))) * tt) * np.exp(-tt * d) / (1 + i * .6)
            for i, (f, d) in enumerate(((base, .7), (base * 1.505, .9), (base * 2.255, 1.1), (base * 3.02, 1.4), (base * 4.4, 1.8))))
    return reverb(g * np.clip(tt / .004, 0, 1), 3.5, 1.8, .5, 31)

def wind(dur, cutoff=500):
    t = t_(dur); return lp(rng.standard_normal(len(t)), cutoff) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t + 1))

def water(dur):
    t = t_(dur); x = bp(rng.standard_normal(len(t)), 200, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * .35 * t) ** 2)
    for _ in range(int(dur * 1.2)):
        at = rng.uniform(0, dur - .5); n = int(SR * .25); i = int(SR * at)
        x[i:i + n] += bp(rng.standard_normal(n), 400, 1400) * env(n, .03, .2, 3) * 1.5
    return x

def _resonate(x, f, bw):
    r = np.exp(-np.pi * bw / SR); th = 2 * np.pi * f / SR
    return lfilter([1 - r], [1, -2 * r * np.cos(th), r * r], x)

def vowel(dur, f0a, f0b, forms, breath=.25, vib=.015):
    n = int(SR * dur); tt = np.arange(n) / SR
    f0 = np.linspace(f0a, f0b, n) * (1 + vib * np.sin(2 * np.pi * 5 * tt))
    ph = np.cumsum(f0) / SR; frac = ph % 1.0
    src = (frac < .45) * np.sin(np.pi * frac / .45) ** 2 - .2 + breath * rng.standard_normal(n) * .3
    y = sum(g * _resonate(src, f, bw) for f, bw, g in forms)
    return y * np.clip(tt / .06, 0, 1) * np.clip((dur - tt) / (dur * .4), 0, 1)

A_F = [(800, 90, 1), (1250, 110, .7), (2700, 150, .25)]
O_F = [(500, 80, 1), (850, 100, .7), (2500, 150, .2)]

def call_asheng(f0=300):
    a = vowel(.55, f0, f0 * .95, A_F)
    n = int(SR * .16); sh = bp(rng.standard_normal(n), 2600, 6500) * env(n, .03, .14, 2) * 1.6
    eng = vowel(1.25, f0 * .93, f0 * .77, [(480, 80, 1), (1850, 120, .5), (2600, 160, .2), (260, 60, .6)], .35)
    v = np.concatenate([a, np.zeros(int(SR * .05)), sh, eng]); v /= np.abs(v).max() + 1e-9
    return reverb(lp(v, 3200), 3.5, 2.0, .75, 21)

def call_niang(f0=150):
    """男聲喊「娘——」：n 鼻音 → i → a 拉長 → ng 收尾"""
    nn = vowel(.18, f0, f0, [(250, 60, 1), (2200, 200, .15)], .05)
    ia = vowel(.25, f0 * 1.05, f0 * 1.1, [(300, 70, 1), (2300, 150, .5), (3000, 200, .2)], .1)
    aa = vowel(1.4, f0 * 1.1, f0 * .92, A_F, .15, .02)
    ng = vowel(.5, f0 * .92, f0 * .85, [(260, 60, 1), (1100, 150, .2)], .05)
    v = np.concatenate([nn, ia, aa, ng]); v /= np.abs(v).max() + 1e-9
    return reverb(lp(v, 3500), 3.0, 2.2, .55, 23)

def wail(notes, f_scale=1.0):
    """女聲哭喪調：母音 a / o 交替，旋律下行帶顫音"""
    parts = []
    for i, (f, d) in enumerate(notes):
        parts.append(vowel(d, f * f_scale, f * f_scale * .97, A_F if i % 2 == 0 else O_F, .3, .035))
    v = np.concatenate(parts); v /= np.abs(v).max() + 1e-9
    return reverb(lp(v, 4000), 3.2, 2.0, .6, 29)
