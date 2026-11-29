"""表結局＋倒帶（64 秒）、真結局（68 秒）的音軌。時間軸對齊 src/Endings.jsx。"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from sfx import *

OUT = os.path.join(os.path.dirname(__file__), '..', 'public')

# ==================== 表結局＋倒帶 ====================
m = Mix(64)
# B1 廚房：火聲、低音（0～11）
m.add(crackle(11) * np.concatenate([np.linspace(0, 1, SR * 2), np.ones(SR * 9)])[:int(SR * 11)], 0, .25, .3)
m.add(lp(drone(29, 49), 300), 0, .05)
# B2 針掉下來（8.5）
m.add(reverb(tink(), 2, 3, .5, 3), 8.5, .1, -.2)
# B3 道士：沒有腳步聲，只有很低的嗡鳴和一聲吸氣（11～17）
m.add(bp(rng.standard_normal(SR * 1), 300, 1500) * env(SR * 1, .4, .6, 2), 13.0, .05)
# B4 釘子落進手心（19.6）
m.add(reverb(tink(1900), 1.5, 3, .3, 5), 19.6, .12)
# B5 敲一下（25.5），遠處喊「阿生——」（26.3）
m.add(hammer(True), 25.5, .7)
m.add(call_asheng(320), 26.3, .12, .4)
m.silence(29.0, 33.0, .5)  # B6 全黑：靜音
# B7 隔天早上：遠處明亮的嗩吶（像在辦喜事），很諷刺（33～41）
happy = [(D5, .4), (E5, .4), (D5, .3), (B4, .3), (A4, .6), (B4, .3), (D5, .3), (E5, .8), (D5, .4), (B4, .4), (A4, .5), (G4, 1.2)]
m.add(reverb(lp(suona(happy, True), 3000), 2.5, 2.6, .55, 7), 33.4, .07, .2)
m.add(wind(8, 900), 33, .05)
# B8 壽衣：一個走音的長音，48.8 突然切斷
tt = t_(8); long = suona([(A4, 7.8)]); long = long * np.linspace(.2, 1, len(long))
m.add(lp(long, 2200)[:int(SR * 7.8)], 41, .08)
m.add(lp(drone(8, 46.2, .6), 300), 41, .07)
m.silence(48.8, 49.0, .02)
# C1 倒帶：把 0～48.8 秒倒著、加速 12 倍
seg = (m.L[:int(SR * 48.8)] + m.R[:int(SR * 48.8)]) * .5
rev = lp(seg[::-1][::12], 6000)
m.add(rev / (np.abs(rev).max() + 1e-9), 49.0, .35)
m.add(hp(rng.standard_normal(SR * 4), 3000) * .3, 49.0, .1)
# C2 棺材裡：心跳（53～58）
for k in range(4):
    m.add(beat(), 53.6 + k * 1.05, .35); m.add(beat(), 53.84 + k * 1.05, .22)
# C3 第八次葬禮：鑼＋頭七的嗩吶調子（58～64）
m.add(gong(98), 58.2, .3)
phrase1 = [(A4, 1.1), (G4, .45), (A4, .45), (C5, 1.2), (A4, .5), (G4, .5), (F4, 1.0)]
m.add(reverb(lp(suona(phrase1), 2600), 3, 2.6, .7, 3), 59.2, .08, -.2)
m.write(os.path.join(OUT, 'surface.wav'))

# ==================== 真結局 ====================
m = Mix(68)
# D1～D2 綠色燭火的靈堂：嗡鳴（0～12）
hum = drone(17, 61.7, .9) + .4 * np.sin(2 * np.pi * 123.4 * t_(17))
m.add(lp(hum, 400) * np.clip(t_(17) / 3, 0, 1), 0, .08)
for i in range(5):  # 娘喘氣
    n = int(SR * .5); m.add(bp(rng.standard_normal(n), 400, 1600) * env(n, .1, .35, 2), 6.6 + i * 1.1, .05, -.2)
# D3 發抖的手：心跳越來越快（12～17）
for k, at in enumerate(np.cumsum([12.2] + [1.0 - i * .07 for i in range(8)])):
    if at < 20.2: m.add(beat(), at, .4); m.add(beat(), at + .2, .25)
# D4 槌子落下：只有在黑畫面上的一聲（20.6），然後安靜
m.add(hammer(True), 20.6, .8)
m.silence(21.6, 27, 1.2)
# D5 天亮出殯：明亮的嗩吶，這次是正著吹（27～40）
bright = [(D5, .9), (E5, .45), (D5, .45), (B4, .9), (A4, .6), (B4, .4), (D5, 1.4), (E5, .5), (D5, .5), (B4, .6), (A4, .6), (G4, 1.6), (A4, .5), (B4, .5), (D5, 2.2)]
m.add(reverb(suona(bright, True), 2.8, 2.4, .5, 9), 27.4, .1, -.1)
m.add(wind(13, 700), 27, .04)
# D6 阿玉的哭聲（34.5～40）：很大聲、很好聽
wl = [(A4, .9), (G4, .5), (A4, .5), (C5, 1.1), (A4, .6), (G4, .6), (E4, 1.4)]
m.add(wail(wl, 1.0), 34.6, .16, .3)
# D7～D9 渡口：水聲（40～60）
m.add(water(20) * np.concatenate([np.linspace(0, 1, SR * 2), np.ones(SR * 18)]), 40, .1)
m.add(lp(drone(20, 55, .25), 250), 40, .05)
# D8 喊「娘——」（49.6）
m.add(call_niang(150), 49.6, .3, -.25)
# D9 嗩吶低聲、慢慢遠去（53～60）
m.add(reverb(lp(suona([(D5, 1.5), (B4, 1), (A4, 1), (G4, 3.0)]), 2000), 3.5, 2.0, .75, 13) * .8, 53.5, .06, .3)
# D10 她守住了：鑼＋最後一句正著吹的嗩吶（60～68）
m.add(gong(110), 60.4, .25)
m.add(reverb(suona([(G4, .6), (A4, .6), (D5, 3.0)], True), 3, 2.2, .6, 15), 65.0, .08)
m.write(os.path.join(OUT, 'true.wav'))
