"""第七次葬禮 開場「頭七」配樂與音效（程式合成，55 秒）。
輸出 public/opening.wav（44.1kHz 立體聲）。時間軸對齊 src/Opening.jsx 的鏡頭表。
"""
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
import wave, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import master, _edge

SR = 44100
DUR = 55.0
N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)

def t_(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi, order=2): return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)
def lp(x, f, order=2): return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)
def env(n, a, r, curve=4.0):
    e = np.ones(n); na = max(1, int(SR * a)); e[:na] = np.linspace(0, 1, na)
    e *= np.exp(-curve * np.arange(n) / max(1, int(SR * r))); return e
def add(sig, at, gain=1.0, pan=0.0):
    i = int(SR * at); j = min(N, i + len(sig)); s = _edge(sig[:j - i] * gain)
    L[i:j] += s * np.sqrt(0.5 * (1 - pan)); R[i:j] += s * np.sqrt(0.5 * (1 + pan))
def reverb(x, sec=2.6, decay=3.2, mix=0.45, seed=1):
    r = np.random.default_rng(seed); n = int(SR * sec)
    ir = r.standard_normal(n) * np.exp(-decay * np.arange(n) / n * 4); ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum())
    m = len(x) + n; wet = np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(ir, m), m)
    out = np.concatenate([x, np.zeros(n)]) * (1 - mix) + wet * mix
    return out

# ---------- 低頻底噪：兩個稍微走音的低音，產生緩慢的拍頻 ----------
t = np.arange(N) / SR
drone = (np.sin(2 * np.pi * 55 * t) + .6 * np.sin(2 * np.pi * 55.35 * t) + .3 * np.sin(2 * np.pi * 82.2 * t))
dr_env = np.clip(t / 4, 0, 1) * np.where(t < 37.8, 1, 0) + np.where((t > 40) & (t < 46), np.clip((t - 40) / 3, 0, 1) * .5, 0) + np.where(t >= 50, np.exp(-(t - 50) / 3) * .8, 0)
add(drone * dr_env * .05, 0)

# ---------- 風聲（0～23 秒）----------
wind = lp(rng.standard_normal(N), 500, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t + 1) * np.sin(2 * np.pi * 0.07 * t))
wind_env = np.clip(t / 3, 0, 1) * np.clip((24 - t) / 3, 0, 1)
w2 = lp(rng.standard_normal(N), 700, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t))
L += wind * wind_env * .12; R += w2 * wind_env * .12

# ---------- 嗩吶（遠處，1.5～22 秒）----------
def suona(notes, base_at):
    out = []
    cur = 0.0; f_prev = notes[0][0]
    for f, d in notes:
        n = int(SR * d); tt = np.arange(n) / SR
        glide = np.minimum(1, tt / .07); f_t = f_prev + (f - f_prev) * glide  # 滑音
        vib = 1 + .012 * np.sin(2 * np.pi * 5.6 * tt) * np.clip(tt / .35, 0, 1)
        ph = 2 * np.pi * np.cumsum(f_t * vib) / SR
        tone = sum((1 / k ** .75) * (1.3 if k % 2 else 1) * np.sin(k * ph) for k in range(1, 14))
        e = np.clip(tt / .04, 0, 1) * np.clip((d - tt) / .06, 0, 1)
        out.append(tone * e); f_prev = f
    s = np.concatenate(out)
    s = bp(s, 500, 3200) + .4 * bp(s, 1100, 1700, 2)  # 鼻音、刺耳的共鳴
    return s
D4, F4, G4, A4, C5, D5 = 293.66, 349.23, 392.0, 440.0, 523.25, 587.33
phrase1 = [(A4, 1.1), (G4, .45), (A4, .45), (C5, 1.2), (A4, .5), (G4, .5), (F4, 1.0), (D4, 1.8)]
phrase2 = [(D5, .9), (C5, .45), (A4, .45), (C5, .9), (A4, .6), (G4, .4), (A4, 1.2), (G4, .5), (F4, .5), (D4, 2.2)]
s1 = suona(phrase1, 1.5); s2 = suona(phrase2, 0)
for s, at, g in ((s1, 1.6, .11), (s2, 9.6, .09)):
    s = lp(s, 2600) ; s = reverb(s, 3.0, 2.6, .7, 3)
    add(s, at, g, -.2)

# ---------- 紙錢翻動（6～12 秒）----------
for k in range(26):
    at = 6 + rng.uniform(0, 6); n = int(SR * rng.uniform(.05, .12))
    flick = hp(rng.standard_normal(n), 2500) * env(n, .004, .05, 3)
    add(flick, at, .05, rng.uniform(-.8, .8))

# ---------- 木魚（12～17 秒）----------
def woodblock(f=760):
    tt = t_(.12); s = np.sin(2 * np.pi * f * tt) * np.exp(-tt * 45) + .3 * np.sin(2 * np.pi * f * 2.7 * tt) * np.exp(-tt * 70)
    return reverb(s, 1.2, 4, .35, 5)
for i in range(7):
    add(woodblock(760 if i % 4 else 820), 12.2 + i * .72, .42, .15)

# ---------- 驚嚇剪接（22.45 秒）----------
tt = t_(1.6)
sting = sum(np.sin(2 * np.pi * f * tt) for f in (233.1, 246.9, 261.6, 277.2)) * np.exp(-tt * 2.2)
sting += hp(rng.standard_normal(len(tt)), 1500) * np.exp(-tt * 9) * 1.2
add(reverb(sting, 2, 3, .5, 8), 22.45, .16)

# ---------- 啜泣（23～29 秒，對齊娘的動畫：2.01 秒一輪，0.70 / 0.88 秒抽一下）----------
for loop in range(3):
    base = 23 + loop * 2.01
    for off, g in ((.70, 1), (.88, .8), (1.06, .5)):
        n = int(SR * .2); sob = bp(rng.standard_normal(n), 900, 2400) * env(n, .015, .13, 3)
        tt = np.arange(n) / SR; sob *= (0.6 + 0.4 * np.sin(2 * np.pi * 7 * tt))
        add(reverb(sob, 1.5, 3, .5, 11), base + off, .08 * g, -.3)
    n = int(SR * .9); breath = bp(rng.standard_normal(n), 300, 1200) * env(n, .3, .7, 2)
    add(breath, base + 1.25, .03, -.3)

# ---------- 帝鐘（29～34 秒）----------
def bell(f=1180):
    tt = t_(2.2); ratios = (1, 2.32, 4.25, 5.41, 6.8); s = sum(np.sin(2 * np.pi * f * r * tt) * np.exp(-tt * (2.2 + 1.4 * i)) / (1 + i) for i, r in enumerate(ratios))
    s *= np.clip(tt / .002, 0, 1)
    return reverb(s, 2.5, 2.5, .45, 13)
for at in (29.3, 30.2, 31.1):  # 舉鈴輕搖
    add(bell(1180), at, .07, .25)
for i, off in enumerate((0, .11, .20, .29, .38)):  # 高舉搖鈴，對齊 ring 動畫
    add(bell(1180 + (i % 2) * 25), 31.8 + off, .1, .25)

# ---------- 敲釘三下（35.0 / 36.4 / 37.8），第三下之後全部安靜 ----------
def hammer(big=False):
    tt = t_(1.2)
    thump = np.sin(2 * np.pi * (58 + 30 * np.exp(-tt * 30)) * tt) * np.exp(-tt * (5 if big else 7))
    wood = np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 16) * .6 + np.sin(2 * np.pi * 410 * tt) * np.exp(-tt * 28) * .3
    click = hp(rng.standard_normal(len(tt)), 2000) * np.exp(-tt * 60) * .5
    return reverb(thump + wood + click, 2.4 if big else 1.6, 2.2, .4, 17)
for i, at in enumerate((35.0, 36.4, 37.8)):
    add(hammer(i == 2), at, .55 if i < 2 else .75)
cut = int(SR * 38.05)  # 第三下之後硬切：只留這一下的殘響
tail = int(SR * 38.05)
fade = np.exp(-np.arange(N - cut) / (SR * .5)); L[cut:] *= fade; R[cut:] *= fade

# ---------- 棺材裡：心跳（40～46 秒）----------
def beat():
    tt = t_(.35); return np.sin(2 * np.pi * 48 * tt) * np.exp(-tt * 14)
for k in range(5):
    at = 40.6 + k * 1.05
    add(lp(beat(), 200), at, .35); add(lp(beat(), 200), at + .24, .22)

# ---------- 喊魂「阿生……」（43.4 秒，遠處，娘的聲音）----------
def formant_voice():
    def glottal(f0_path):
        ph = np.cumsum(f0_path) / SR; frac = ph % 1.0
        return (frac < .45) * np.sin(np.pi * frac / .45) ** 2 - .2
    def resonate(x, f, bw):
        r = np.exp(-np.pi * bw / SR); th = 2 * np.pi * f / SR
        return lfilter([1 - r], [1, -2 * r * np.cos(th), r * r], x)
    def vowel(dur, f0a, f0b, forms, breath=.25):
        n = int(SR * dur); tt = np.arange(n) / SR
        f0 = np.linspace(f0a, f0b, n) * (1 + .015 * np.sin(2 * np.pi * 5 * tt))
        src = glottal(f0) + breath * rng.standard_normal(n) * .3
        y = sum(g * resonate(src, f, bw) for f, bw, g in forms)
        return y * np.clip(tt / .06, 0, 1) * np.clip((dur - tt) / (dur * .5), 0, 1)
    a = vowel(.55, 300, 285, [(800, 90, 1), (1250, 110, .7), (2700, 150, .25)])
    n = int(SR * .16); sh = bp(rng.standard_normal(n), 2600, 6500) * env(n, .03, .14, 2) * 1.6
    eng = vowel(1.25, 280, 230, [(480, 80, 1), (1850, 120, .5), (2600, 160, .2), (260, 60, .6)], .35)
    v = np.concatenate([a, np.zeros(int(SR * .05)), sh, eng])
    v = v / (np.abs(v).max() + 1e-9)
    v = lp(v, 3200)
    return reverb(v, 3.5, 2.0, .75, 21)
add(formant_voice(), 43.4, .22, .35)

# ---------- 標題：鑼（50 秒）----------
tt = t_(5.0)
gong = sum(np.sin(2 * np.pi * f * (1 - .015 * (1 - np.exp(-tt * 2))) * tt) * np.exp(-tt * d) / (1 + i * .6)
           for i, (f, d) in enumerate(((98, .7), (147.5, .9), (221, 1.1), (296, 1.4), (431, 1.8), (612, 2.4))))
gong *= np.clip(tt / .004, 0, 1)
add(reverb(gong, 3.5, 1.8, .5, 31), 50.0, .32)
# 片尾嗩吶長音
s3 = suona([(A4, .5), (D5, 2.6)], 0); s3 = reverb(lp(s3, 2400), 3, 2.4, .7, 4)
add(s3 * np.concatenate([np.ones(len(s3) - int(SR * 1.5)), np.linspace(1, 0, int(SR * 1.5))]), 51.2, .09)

# ---------- 輸出 ----------
fo = int(SR * 1.5); fl = np.ones(N); fl[-fo:] = np.linspace(1, 0, fo)
Lm, Rm = master(L * fl, R * fl)
st = np.stack([Lm, Rm], 1)
pcm = (np.clip(st, -1, 1) * 32767).astype('<i2')
out = os.path.join(os.path.dirname(__file__), '..', 'public', 'opening.wav')
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote', os.path.abspath(out), f'{DUR}s')
