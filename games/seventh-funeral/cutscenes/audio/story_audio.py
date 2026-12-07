"""壞結局「留下來」「應了」、神秘關卡「判」、二七～尾七章節開場的音軌。時間軸對齊 src/Story.jsx。
防爆音：每段聲音頭尾有淡入淡出、整條音軌過壓縮與限幅（sfx.master），峰值 -6 dBFS。
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from sfx import *

OUT = os.path.join(os.path.dirname(__file__), '..', 'public')
U_F = [(320, 70, 1), (800, 90, .4), (2300, 160, .15)]
I_F = [(280, 60, 1), (2250, 140, .5), (3000, 200, .2)]
E_F = [(480, 80, 1), (1850, 120, .55), (2600, 160, .2)]

def guai(f0=104):
    """老人的聲音說「乖。」：很近、很輕、有氣音"""
    n = int(SR * .07); g = bp(rng.standard_normal(n), 300, 1800) * env(n, .005, .06, 2) * .6
    v = np.concatenate([g, vowel(.12, f0 * 1.05, f0, U_F, .45, .03), vowel(.45, f0, f0 * .9, A_F, .45, .03), vowel(.35, f0 * .9, f0 * .82, I_F, .5, .03)])
    v /= np.abs(v).max() + 1e-9
    return reverb(lp(v, 3000), 1.2, 3.5, .25, 41)

def eh(f0=150):
    """「欸。」：年輕男生應了一聲"""
    v = vowel(.32, f0, f0 * .86, E_F, .2, .01); v /= np.abs(v).max() + 1e-9
    return reverb(lp(v, 3500), 1.0, 3.0, .2, 43)

def scrape(dur):
    """木頭棺材蓋滑動"""
    t = t_(dur); x = bp(rng.standard_normal(len(t)), 120, 700) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t) ** 2)
    return x * np.clip(t / .2, 0, 1) * np.clip((dur - t) / .3, 0, 1)

def step():
    tt = t_(.4); return lp(rng.standard_normal(len(tt)), 400) * np.exp(-tt * 25) + np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 30) * .5

def bell(f=1180):
    tt = t_(1.6)
    return reverb(sum(np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (3 + k * 2)) / k for k in (1, 2.76, 5.4)), 2, 2.4, .4, 7)

def ring(dur, every=.45, f=1180):
    x = np.zeros(int(SR * dur)); b = bell(f)
    for k in np.arange(0, dur - .2, every):
        i = int(SR * k); j = min(len(x), i + len(b)); x[i:j] += b[:j - i] * (.7 if int(k / every) % 2 else 1)
    return x

def rain(dur):
    t = t_(dur); x = hp(rng.standard_normal(len(t)), 1800) * .5 + bp(rng.standard_normal(len(t)), 300, 1200) * .3
    for _ in range(int(dur * 40)):
        i = int(SR * rng.uniform(0, dur - .05)); n = int(SR * .02); x[i:i + n] += hp(rng.standard_normal(n), 3000) * env(n, .001, .015, 2) * 1.5
    return x

def rustle(dur):
    """紙人被風吹得沙沙響"""
    t = t_(dur); x = bp(rng.standard_normal(len(t)), 2000, 7000) * (0.3 + 0.7 * np.clip(np.sin(2 * np.pi * .4 * t), 0, 1) ** 2)
    return x

def brush(dur):
    """毛筆在紙上寫"""
    x = np.zeros(int(SR * dur))
    for k in np.arange(0, dur - .4, .32):
        n = int(SR * rng.uniform(.12, .3)); i = int(SR * (k + rng.uniform(0, .08)))
        x[i:i + n] += bp(rng.standard_normal(n), 1500, 5000) * env(n, .02, .1, 2)
    return x

def fire(dur):
    return crackle(dur) * .8 + lp(rng.standard_normal(int(SR * dur)), 180) * .6

# ==================== 留下來（42 秒） ====================
m = Mix(42)
m.add(lp(drone(30, 49), 260), 0, .05)
m.add(crackle(6) * .4, 0, .06, .3)                       # 靈堂的燭火
m.add(wind(14, 400), 0, .04)
m.add(call_asheng(330), 10.4, .12, -.3)                  # 娘：「阿生，你不要睡。」
m.add(scrape(5.2), 8.4, .12, .2)                         # 棺材蓋推過來
m.add(hammer(False), 13.4, .18)                          # 蓋上（悶）
m.silence(13.9, 14.3, .1)
for k in range(4):                                       # 黑：只有心跳
    m.add(beat(), 14.6 + k * 1.0, .28); m.add(beat(), 14.83 + k * 1.0, .18)
m.add(scrape(2.2), 19.0, .1, .5)                         # 又被推開
m.add(lp(drone(8, 61.7, .7), 300), 18, .06)
m.add(wind(7, 900), 18.5, .05, .4)
m.add(bp(rng.standard_normal(SR), 200, 900) * env(SR, .3, .6, 2), 24.6, .08)  # 有人躺進來（布料）
m.silence(25.9, 26.4, .1)
m.add(guai(), 26.5, .3)                                  # 「乖。」
happy = [(D5, .4), (E5, .4), (D5, .3), (B4, .3), (A4, .6), (B4, .3), (D5, .3), (E5, .8), (D5, .4), (B4, .4), (A4, .5), (G4, 1.2)]
m.add(reverb(lp(suona(happy, True), 3000), 2.5, 2.6, .55, 7), 30.2, .05, .2)  # 隔天早上，遠處辦喜事一樣的嗩吶
m.add(fire(4), 33.5, .12, .3)                            # 灶火
m.add(gong(98), 37.3, .22)
m.write(os.path.join(OUT, 'stay.wav'))

# ==================== 應了（42 秒） ====================
m = Mix(42)
m.add(wind(17, 600), 0, .06)
m.add(lp(drone(17, 55, .5), 280), 0, .05)
m.add(call_asheng(300), 1.2, .14, -.5)                   # 「阿生……」
m.add(eh(), 4.6, .22, .1)                                # 「欸。」
for k, at in enumerate((8.0, 11.0, 14.0)):               # 三步，一次比一次近
    m.add(step(), at, .12 + k * .08, -.6 + k * .25)
    m.add(call_asheng(300 - k * 40), at - 1.0, .06 + k * .03, -.4 + k * .2)
m.add(lp(rng.standard_normal(int(SR * .5)), 900) * env(int(SR * .5), .05, .4, 2), 11.1, .07)  # 手搭上來
m.add(tink(2200), 14.75, .08)                            # 回頭
m.silence(17.0, 17.3, .08)
m.add(lp(drone(4, 46.2, .9), 260), 17.2, .07)
m.silence(20.8, 21.1, .06)
m.add(guai(116), 21.3, .3)                               # 用你的聲音說「乖。」
funeral = [(A4, 1.1), (G4, .45), (A4, .45), (C5, 1.2), (A4, .5), (G4, .5), (F4, 1.0), (G4, .5), (A4, 1.6)]
m.add(reverb(lp(suona(funeral), 2600), 3, 2.6, .6, 3), 24.4, .07, .2)  # 出殯的嗩吶
m.add(ring(9.4, .6, 1250), 24.3, .03, .4)                # 道士的鈴
for k in range(4):                                       # 娘在最後面一直喊
    m.add(call_asheng(320), 25.8 + k * 2.2, .05 + .01 * (k % 2), -.7)
m.add(wind(10, 500), 24, .04)
m.silence(34.0, 34.3, .1)
m.add(lp(drone(4, 49, .3), 220), 34.2, .05)
m.add(gong(92), 38.3, .22)
m.write(os.path.join(OUT, 'answer.wav'))

# ==================== 判（28 秒） ====================
m = Mix(28)
m.add(lp(drone(28, 41.2, .4), 220), 0, .06)
m.add(crackle(8) * .35, 0, .05, .5)                       # 燭火
m.add(brush(7), 1.0, .1, -.1)                             # 寫符
m.add(lp(drone(7, 82.4, .6), 500), 8, .04)
m.add(hammer(True), 12.5, .3)                             # 蓋章
m.add(tink(1500), 12.52, .04)
m.add(bp(rng.standard_normal(int(SR * 1.2)), 800, 3000) * env(int(SR * 1.2), .2, .5, 2), 16.0, .05)  # 摺紙
m.add(bp(rng.standard_normal(int(SR * .5)), 500, 2500) * env(int(SR * .5), .05, .3, 2), 18.9, .06)   # 塞進去
m.add(gong(73), 19.8, .16)
m.add(fire(6), 22.2, .16, .1)                             # 燒起來
m.add(wind(6, 1500), 22.2, .05)
m.write(os.path.join(OUT, 'yanluo.wav'))

# ==================== 章節開場（各 15 秒） ====================
MOTIF = {
    1: [(A4, .9), (G4, .45), (E4, 1.4)],
    2: [(G4, .9), (F4, .45), (D4, 1.6)],
    3: [(D5, .4), (E5, .4), (D5, .4), (B4, .9)],
    4: [(A4, 1.2), (C5, .5), (A4, 1.4)],
    5: [(E4, 1.0), (D4, 1.8)],
    6: [(A4, .7), (G4, .7), (F4, .7), (E4, 1.6)],
}
for ci in range(1, 7):
    m = Mix(15)
    m.add(lp(drone(15, [0, 49, 46.2, 55, 51.9, 41.2, 43.7][ci], .4), 260), 0, .06)
    if ci == 1: m.add(rustle(11), 0, .05, -.2); m.add(wind(11, 700), 0, .04)
    if ci == 2: m.add(rain(11), 0, .07)
    if ci == 3: m.add(reverb(lp(suona(happy[:6], True), 2800), 2.5, 2.6, .6, 9), .8, .04, .4); m.add(crackle(11) * .3, 0, .04)
    if ci == 4: m.add(wail([(A4, 1.0), (G4, .8), (E4, 1.6)], .62), 1.2, .08, -.3); m.add(gong(98), 6.2, .16)
    if ci == 5: m.add(water(11), 0, .08); m.add(call_asheng(280), 8.6, .06, -.8)
    if ci == 6: m.add(fire(11), 0, .1, .3); m.add(tink(2600), 8.0, .03)
    if ci == 4: m.add(call_asheng(330), 8.4, .05, .6)
    m.silence(10.9, 11.2, .12)
    m.add(gong(98 if ci != 3 else 110), 11.1, .2)
    m.add(reverb(lp(suona(MOTIF[ci], ci == 3), 2600), 3, 2.6, .65, 5), 11.6, .06)
    m.write(os.path.join(OUT, f'ch{ci}.wav'))
