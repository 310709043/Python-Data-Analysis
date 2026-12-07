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

# ---- 防爆音 ----
# 每段聲音頭尾各淡入淡出 3 毫秒：不會因為突然開始／切斷而「啪」一聲
def _edge(s, ms=3):
    n = min(len(s) // 2, int(SR * ms / 1000))
    if n > 1:
        s = np.array(s, dtype=float); r = np.linspace(0, 1, n); s[:n] *= r; s[-n:] *= r[::-1]
    return s

def _smooth_gain(g, att, rel, hop=32):
    """g：每個樣本的目標增益（<=1）。往下（壓）快、往上（放）慢。在每 hop 個樣本取一次，最後內插回來。"""
    c = g[::hop].copy(); a = np.exp(-hop / (SR * att)); r = np.exp(-hop / (SR * rel)); y = 1.0
    for n in range(len(c)):
        x = c[n]; y = a * y + (1 - a) * x if x < y else r * y + (1 - r) * x; c[n] = y
    return np.interp(np.arange(len(g)), np.arange(len(c)) * hop, c)

def master(L, R, ceil=0.5, thr_db=-14.0, ratio=3.0, target_db=-21.0):
    """壓縮＋預看限幅：大聲的地方壓下來、峰值固定在 -6 dBFS，留空間給 AAC／Opus 編碼。"""
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    L = hp(L, 30); R = hp(R, 30)
    pk = max(np.abs(L).max(), np.abs(R).max()) or 1; L = L / pk; R = R / pk
    m = np.maximum(np.abs(L), np.abs(R))
    env = np.sqrt(uniform_filter1d(m * m, int(SR * .03)) + 1e-12)
    thr = 10 ** (thr_db / 20)
    g = np.where(env > thr, (env / thr) ** (1 / ratio - 1), 1.0)
    g = _smooth_gain(g, .006, .18)
    L *= g; R *= g
    # 用「大聲段落」的音量對齊（每支影片聽起來一樣大聲），而不是用最高的那一下
    w4 = int(SR * .4); n4 = len(L) // w4
    rms = np.sqrt(((L[:n4 * w4] ** 2 + R[:n4 * w4] ** 2) / 2).reshape(n4, w4).mean(1)) + 1e-12
    loud = np.percentile(rms[rms > 1e-4], 90) if (rms > 1e-4).any() else rms.max()
    k = 10 ** (target_db / 20) / loud; L = L * k; R = R * k
    # 預看限幅：5 毫秒內有超過 ceil 的峰值，提早把增益降下來
    m = np.maximum(np.abs(L), np.abs(R)); need = np.minimum(1, ceil / np.maximum(m, 1e-9))
    w = int(SR * .005); need = minimum_filter1d(need, w * 2 + 1)
    need = uniform_filter1d(need, w)
    L *= need; R *= need
    return np.clip(L, -ceil, ceil), np.clip(R, -ceil, ceil)

class Mix:
    def __init__(self, dur):
        self.N = int(SR * dur); self.L = np.zeros(self.N); self.R = np.zeros(self.N)
    def add(self, sig, at, gain=1.0, pan=0.0):
        i = int(SR * at); j = min(self.N, i + len(sig))
        if j <= i: return
        s = _edge(sig[:j - i] * gain)
        self.L[i:j] += s * np.sqrt(0.5 * (1 - pan)); self.R[i:j] += s * np.sqrt(0.5 * (1 + pan))
    def silence(self, a, b, fade=.4):
        i, j = int(SR * a), int(SR * b); k = np.exp(-np.arange(j - i) / (SR * fade))
        self.L[i:j] *= k; self.R[i:j] *= k
    def write(self, path, fade_out=1.5):
        fo = int(SR * fade_out); fl = np.ones(self.N); fl[-fo:] = np.linspace(1, 0, fo)
        L, R = master(self.L * fl, self.R * fl)
        pcm = (np.clip(np.stack([L, R], 1), -1, 1) * 32767).astype('<i2')
        with wave.open(path, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
        pk = max(np.abs(L).max(), np.abs(R).max())
        print('wrote', path, f'peak {20 * np.log10(pk + 1e-9):.1f} dBFS')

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
