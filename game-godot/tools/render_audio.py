"""
ECHO 回聲：把網頁版「即時合成」的音效與配樂，預先算成音檔給 Godot 使用。

用法（需要 numpy 與 ffmpeg）：
    python3 tools/render_audio.py

輸出到 audio/*.ogg。音高需要變化的聲音（音核嗡鳴、鐘聲、配樂）只算一個基準音，
在 Godot 裡用 pitch_scale 移調，所以檔案數量很少。
"""
import math
import os
import subprocess
import wave

import numpy as np

FS = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'audio')
GAIN = 2.0  # 整體增益（網頁版的音量偏小，這裡統一放大）
rng = np.random.default_rng(7)


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def buf(sec):
    return np.zeros(int(FS * sec) + 1)


def wave_of(kind, phase):
    frac = phase / (2 * np.pi) % 1.0
    if kind == 'sine':
        return np.sin(phase)
    if kind == 'square':
        return np.where(frac < 0.5, 1.0, -1.0)
    if kind == 'sawtooth':
        return 2 * frac - 1
    if kind == 'triangle':
        return 1 - 4 * np.abs(frac - 0.5)
    raise ValueError(kind)


def exp_env(n, dur, vol, attack=0.01):
    """跟 Web Audio 一樣：0.0001 → vol（attack 秒）→ 0.0001（到 dur）。"""
    t = np.arange(n) / FS
    a = np.minimum(t / attack, 1.0)
    rise = 0.0001 * (vol / 0.0001) ** a
    fall = vol * (0.0001 / vol) ** np.clip((t - attack) / max(dur - attack, 1e-3), 0, 1)
    return np.where(t < attack, rise, fall)


def tone(kind, f0, f1, dur, vol, at=0.0, out=None):
    n = int(FS * dur)
    t = np.arange(n) / FS
    f = f0 * (f1 / f0) ** (t / dur)
    phase = 2 * np.pi * np.cumsum(f) / FS
    sig = wave_of(kind, phase) * exp_env(n, dur, vol)
    return place(sig, at, out)


def place(sig, at, out):
    start = int(FS * at)
    if out is None:
        out = np.zeros(start + len(sig))
    if len(out) < start + len(sig):
        out = np.concatenate([out, np.zeros(start + len(sig) - len(out))])
    out[start:start + len(sig)] += sig
    return out


def biquad(x, kind, f, q):
    w0 = 2 * np.pi * f / FS
    alpha = math.sin(w0) / (2 * q)
    c = math.cos(w0)
    if kind == 'bandpass':
        b0, b1, b2 = alpha, 0.0, -alpha
    else:  # lowpass
        b0, b1, b2 = (1 - c) / 2, 1 - c, (1 - c) / 2
    a0, a1, a2 = 1 + alpha, -2 * c, 1 - alpha
    b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    for i in range(len(x)):
        xi = x[i]
        yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, xi, y1, yi
        y[i] = yi
    return y


def noise(dur, vol, freq, q=1.0, at=0.0, out=None):
    n = int(FS * dur)
    sig = biquad(rng.uniform(-1, 1, n), 'bandpass', freq, q)
    t = np.arange(n) / FS
    peak = dur * 0.3
    env = np.where(t < peak, 0.0001 * (vol / 0.0001) ** (t / peak),
                   vol * (0.0001 / vol) ** np.clip((t - peak) / (dur - peak), 0, 1))
    return place(sig * env, at, out)


def mix(*sigs):
    n = max(len(s) for s in sigs)
    out = np.zeros(n)
    for s in sigs:
        out[:len(s)] += s
    return out


def echo_taps(x, delay=0.32, fb=0.35, wet=0.4, taps=4):
    """回聲用的延遲效果（網頁版的 delay + feedback + lowpass）。"""
    d = int(FS * delay)
    out = np.concatenate([x, np.zeros(d * taps)])
    lp = biquad(x, 'lowpass', 2200, 0.7)
    for k in range(1, taps + 1):
        out[d * k:d * k + len(lp)] += lp * wet * fb ** (k - 1)
    return out


def loop_fold(x, cycle):
    """把超過一個循環長度的尾巴疊回開頭，讓音樂可以無縫循環。"""
    n = int(FS * cycle)
    out = x[:n].copy()
    tail = x[n:]
    while len(tail):
        m = min(len(tail), n)
        out[:m] += tail[:m]
        tail = tail[m:]
    return out


def crossfade_loop(x, fade):
    """長度多算 fade 秒，再把結尾淡入到開頭，避免接縫爆音。"""
    f = int(FS * fade)
    body = x[:-f].copy()
    w = np.linspace(0, 1, f)
    body[:f] = body[:f] * w + x[-f:] * (1 - w)
    return body


def save(name, sig, loop=False):
    os.makedirs(OUT, exist_ok=True)
    sig = np.clip(sig * GAIN, -0.99, 0.99)
    if not loop:  # 結尾補一點靜音，避免截斷
        sig = np.concatenate([sig, np.zeros(int(FS * 0.05))])
    wav = os.path.join(OUT, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(FS)
        w.writeframes((sig * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libvorbis', '-q:a', '4',
                    os.path.join(OUT, name + '.ogg')], check=True)
    os.remove(wav)
    print(f'{name:16s} {len(sig) / FS:6.2f}s')


# ---------------- 音效 ----------------
def sfx():
    save('ping', echo_taps(mix(tone('sine', 1400, 700, 0.9, 0.3), tone('sine', 2100, 1050, 0.6, 0.08))))
    save('step', tone('triangle', 180, 90, 0.08, 0.05))
    save('glass', mix(tone('square', 3200, 500, 0.18, 0.05), tone('sawtooth', 2600, 900, 0.28, 0.05), noise(0.3, 0.12, 4500, 2)))
    save('clack', tone('triangle', 760, 300, 0.1, 0.09, at=0.09, out=tone('triangle', 1000, 320, 0.12, 0.16)))
    save('throw', mix(tone('sine', 500, 900, 0.15, 0.05), noise(0.2, 0.03, 1200, 1)))
    save('chime', tone('sine', 1320, 1320, 0.9, 0.2, at=0.12, out=tone('sine', 880, 880, 0.7, 0.2)))
    save('alert', mix(tone('sawtooth', 110, 55, 0.5, 0.1), noise(0.5, 0.05, 300, 2)))
    save('lose', mix(tone('sawtooth', 220, 40, 1.4, 0.22), noise(1.4, 0.08, 200, 1)))
    out = None
    for i, f in enumerate([523, 659, 784, 1047]):
        out = tone('sine', f, f, 1.3, 0.16, at=i * 0.13, out=out)
    save('win', out)
    out = None
    for i, n in enumerate([0, 7, 12, 15, 19, 24]):
        out = tone('sine', midi(74 + n), midi(74 + n), 2.2, 0.06, at=i * 0.16, out=out)
    save('memory', out)
    out = None
    for i, n in enumerate([0, 4, 7, 11, 14, 19, 24]):
        out = tone('sine', midi(62 + n), midi(62 + n), 7, 0.05, at=i * 0.4, out=out)
    save('dawn', out)
    out = None
    for i, n in enumerate([0, 1, 6, 7]):
        out = tone('sawtooth', midi(38 + n), midi(31 + n), 6, 0.05, at=i * 0.5, out=out)
    save('dread', out)
    save('choice', mix(tone('sine', 660, 660, 1.2, 0.08), tone('sine', 990, 990, 1.4, 0.04)))
    save('sting', mix(*[tone('sawtooth', midi(70 + n), midi(58 + n), 0.9, 0.06) for n in [0, 1, 6]],
                      noise(0.6, 0.12, 900, 0.8), tone('sine', 55, 30, 0.8, 0.35)))
    save('scream', mix(tone('sawtooth', 900, 180, 1.1, 0.14), tone('square', 1350, 260, 0.9, 0.06),
                       noise(1.0, 0.25, 1500, 0.7), tone('sine', 70, 30, 1.0, 0.4)))
    save('panic', mix(tone('sawtooth', 620, 380, 0.8, 0.1), noise(0.8, 0.12, 2200, 2)))
    save('pant', noise(0.5, 0.05, 900, 1.2))
    save('jumpscare', mix(noise(1.1, 0.5, 1800, 0.5), *[tone('sawtooth', midi(76 + n), midi(40 + n), 1.1, 0.07) for n in [0, 1, 5, 6, 11]],
                          tone('sine', 50, 25, 1.2, 0.5)))
    out = noise(0.4, 0.1, 5000, 1.5)
    for i in range(6):
        out = tone('triangle', 2000 + rng.uniform() * 3000, 600, 0.25, 0.08, at=i * 0.03, out=out)
    save('shatter', out)
    save('stun_hit', tone('square', 300, 90, 0.2, 0.15))
    save('ghost', mix(noise(0.5, 0.15, 3000, 6), tone('sine', 1900, 1500, 0.4, 0.03)))
    # 有位置的聲音（音量與左右聲道由 Godot 的 3D 音效處理）
    save('guard_step', tone('triangle', 120, 65, 0.12, 0.2))
    save('breath', noise(1.2, 0.07, 650, 1.4))
    save('sweep', mix(tone('sine', 240, 200, 0.9, 0.12), noise(0.9, 0.04, 1800, 3)))
    save('hum', mix(tone('sine', 440, 440, 1.7, 0.07), tone('sine', 880 * 1.005, 880, 1.0, 0.015)))  # 基準音 A4
    out = None
    for i in range(3):
        out = tone('square', 2400 + rng.uniform() * 1600, 1700, 0.03, 0.025, at=i * 0.045, out=out)
    save('chitter', out)
    save('heartbeat', tone('sine', 55, 36, 0.18, 0.18, at=0.2, out=tone('sine', 62, 38, 0.22, 0.3)))
    save('bell', mix(tone('sine', midi(72), midi(72), 3.2, 0.03), tone('sine', midi(72) * 3, midi(72) * 3, 1.2, 0.005)))  # 基準音 C5
    for i, f in enumerate([1800, 2400, 3100]):
        save(f'drip_{i}', tone('sine', f, f * 0.4, 0.1, 0.1))
    for child in (True, False):
        save('wail_child' if child else 'wail_adult', wail(child))


def wail(child):
    """遠處的哭聲 / 哼唱：帶顫音的鋸齒波，再用兩個共振峰濾波。"""
    base = 560 if child else 200
    dur = 3.3
    n = int(FS * dur)
    t = np.arange(n) / FS
    f = base + (base * 0.75 - base) * np.clip(t / 3, 0, 1) + np.sin(2 * np.pi * 5.5 * t) * base * 0.02
    phase = 2 * np.pi * np.cumsum(f) / FS
    src = wave_of('triangle' if child else 'sawtooth', phase)
    sig = biquad(src, 'bandpass', 1100 if child else 700, 5) + biquad(src, 'bandpass', 2500 if child else 1150, 5)
    env = np.where(t < 1, 0.0001 * (0.14 / 0.0001) ** t, 0.14 * (0.0001 / 0.14) ** np.clip((t - 1) / 2.2, 0, 1))
    return sig * env * 3


# ---------------- 配樂與環境音 ----------------
MOODS = {
    'calm':  dict(chords=[[0, 3, 7, 14], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 12]], len=8, cutoff=900),
    'tense': dict(chords=[[0, 3, 7, 12], [1, 5, 8, 13], [-2, 1, 5, 10], [0, 3, 6, 10]], len=7, cutoff=750),
    'dark':  dict(chords=[[0, 3, 7, 10], [-5, -2, 2, 7], [1, 4, 8, 13], [-1, 3, 6, 11]], len=9, cutoff=600),
    'dread': dict(chords=[[0, 1, 7, 13], [-1, 3, 6, 10], [0, 6, 7, 13], [-2, 1, 5, 6]], len=10, cutoff=520),
}
ROOT = 48  # 配樂基準主音（C3），其他調用 pitch_scale 移調


def pad_loop(m):
    L = m['len']
    cycle = L * len(m['chords'])
    out = buf(cycle + L + 3)
    t = np.arange(len(out)) / FS
    for k, notes in enumerate(m['chords']):
        t0 = k * L
        env = np.interp(t, [t0, t0 + 2.5, t0 + L - 0.5, t0 + L + 2.5], [0, 1, 1, 0], left=0, right=0)
        for n in notes:
            f = midi(ROOT + n)
            for kind, det, vol in (('sine', 1, 0.03), ('triangle', 1.004, 0.014), ('sine', 0.5, 0.012)):
                out += wave_of(kind, 2 * np.pi * f * det * t) * env * vol
    pad = biquad(out, 'lowpass', m['cutoff'], 0.5)
    drone = biquad(np.sin(2 * np.pi * midi(ROOT - 12) * t) + wave_of('sawtooth', 2 * np.pi * midi(ROOT - 12) * 1.005 * t), 'lowpass', 240, 0.7) * 0.05
    return loop_fold(pad + drone, cycle)


def music():
    for name, m in MOODS.items():
        save('music_' + name, pad_loop(m), loop=True)
    # 緊張層：小二度顫音（危險時淡入）
    t = np.arange(int(FS * 8.5)) / FS
    trem = 0.5 + 0.5 * np.sin(2 * np.pi * 6.5 * t)
    sig = (np.sin(2 * np.pi * midi(ROOT + 25) * t) + np.sin(2 * np.pi * midi(ROOT + 26) * t)) * trem * 0.06
    save('tension', crossfade_loop(sig, 0.5), loop=True)
    # 地下空間的空氣聲
    t = np.arange(int(FS * 20.5)) / FS
    wind = biquad(rng.uniform(-1, 1, len(t)), 'bandpass', 380, 0.6) * (0.1 + 0.05 * np.sin(2 * np.pi * 0.05 * t))
    save('wind', crossfade_loop(wind, 0.5), loop=True)
    # 幽影的低語
    t = np.arange(int(FS * 4.5)) / FS
    wh = biquad(rng.uniform(-1, 1, len(t)), 'bandpass', 2600, 4) * (0.5 + 0.5 * np.sin(2 * np.pi * 11 * t)) * 0.5
    save('whisper', crossfade_loop(wh, 0.5), loop=True)


if __name__ == '__main__':
    sfx()
    music()
