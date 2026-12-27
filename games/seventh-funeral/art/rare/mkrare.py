import re, base64, io, json, colorsys
from PIL import Image, ImageDraw
s = open('seventh-funeral.html', encoding='utf-8').read()
def sheet(k):
    m = re.search(r"\n  %s: \{b64: '([^']*)', meta: \{w: (\d+), anims: (\{.*?\})\}, loop: (\{.*?\}), fw: (\d+)" % k, s)
    return Image.open(io.BytesIO(base64.b64decode(m.group(1)))).convert('RGBA'), json.loads(m.group(3)), json.loads(m.group(4)), int(m.group(5))
def hls(c): return colorsys.rgb_to_hls(*[v / 255 for v in c[:3]])
def ramp(cols, l):
    i = min(len(cols) - 1, int(l * len(cols))); return cols[i]
# --- 白無常: 孝女 recoloured to pure white, red tongue hanging to the chest
im, anims, loops, fw = sheet('xiaonv'); W, H = im.size; px = im.load()
WH = [(70, 68, 78), (150, 148, 156), (206, 204, 206), (236, 234, 230), (252, 251, 248)]
for x in range(W):
    for y in range(H):
        c = px[x, y]
        if not c[3]: continue
        h, l, sat = hls(c)
        if .05 < h < .17 and .08 < sat < .6 and l > .2: px[x, y] = ramp(WH, min(.999, (l - .2) / .55)) + (255,)
for f in range(W // fw):
    reds = [(x, y) for x in range(f * fw, f * fw + fw) for y in range(fw) if px[x, y][3] and px[x, y][0] > 150 and px[x, y][1] < 80 and px[x, y][2] < 80]
    if not reds: continue
    mx = sorted(x for x, y in reds)[len(reds) // 2]; my = max(y for x, y in reds)
    for dy in range(1, 13):
        w = 2 if dy < 11 else 1
        for dx in range(w): px[mx + dx, my + dy] = (196, 24, 40, 255) if dx == 0 else (140, 10, 24, 255)
    px[mx - 1, my + 6] = (60, 6, 12, 255)
im.save('dl/baiwu.png'); bw = (im, anims, loops, fw)
# --- 金紙紮: 紙紮人 with gold robe, red trousers
im, anims2, loops2, fw2 = sheet('effigy'); W, H = im.size; px = im.load()
GOLD = [(90, 56, 14), (160, 108, 26), (214, 160, 48), (244, 206, 96), (255, 240, 170)]
RED = [(70, 10, 14), (130, 20, 26), (180, 40, 40), (220, 80, 70)]
for x in range(W):
    for y in range(H):
        c = px[x, y]
        if not c[3]: continue
        h, l, sat = hls(c)
        if .5 < h < .75 and sat > .2: px[x, y] = ramp(GOLD, min(.999, l * 1.5)) + (255,)
        elif .2 < h < .45 and sat > .2: px[x, y] = ramp(RED, min(.999, l * 1.6)) + (255,)
im.save('dl/jinzha.png'); jz = (im, anims2, loops2, fw2)
# --- 黑貓: drawn from scratch, 48px frames
FW = 48; frames = []; O = (8, 6, 12, 255); B = (28, 24, 34, 255); B2 = (48, 42, 58, 255); EY = (230, 36, 40, 255); PU = (255, 150, 120, 255); TE = (236, 232, 220, 255); BL = (150, 14, 24, 255)
def cat(body_y=0, legs=(0, 0, 0, 0), tail=0, stretch=0, arch=0, tilt=0, eyes=True, lie=False):
    c = Image.new('RGBA', (FW, FW)); d = ImageDraw.Draw(c)
    gy = 44
    if lie:
        d.ellipse([12, 36, 36, 44], fill=B); d.ellipse([30, 33, 42, 43], fill=B); d.polygon([(32, 35), (33, 30), (36, 34)], fill=B); d.polygon([(38, 34), (41, 30), (42, 35)], fill=B)
        d.line([(12, 40), (4, 42)], fill=B, width=2); d.point([(37, 38)], fill=(120, 100, 40, 255))
    else:
        by = 31 + body_y - arch
        d.ellipse([13 - stretch, by, 33 + stretch, by + 10 + arch], fill=B)
        d.ellipse([16 - stretch, by + 1, 30 + stretch, by + 4], fill=B2)
        for i, (lx, off) in enumerate(zip([16 - stretch, 19 - stretch, 28 + stretch, 31 + stretch], legs)):
            d.line([(lx, by + 7 + arch), (lx + off, gy)], fill=B, width=2)
        hx, hy = 33 + stretch, by - 4 + tilt
        d.ellipse([hx - 1, hy, hx + 10, hy + 9], fill=B)
        d.polygon([(hx, hy + 2), (hx + 1, hy - 4), (hx + 4, hy + 1)], fill=B); d.polygon([(hx + 6, hy + 1), (hx + 9, hy - 4), (hx + 10, hy + 3)], fill=B)
        if eyes: d.rectangle([hx + 5, hy + 3, hx + 6, hy + 4], fill=EY); d.point([(hx + 6, hy + 3)], fill=PU); d.rectangle([hx + 8, hy + 3, hx + 9, hy + 4], fill=EY); d.point([(hx + 9, hy + 3)], fill=PU)
        if eyes:
            d.line([(hx + 4, hy + 7), (hx + 10, hy + 7)], fill=O); d.point([(hx + 5, hy + 6), (hx + 7, hy + 6), (hx + 9, hy + 6)], fill=TE); d.point([(hx + 6, hy + 8), (hx + 6, hy + 9)], fill=BL)
        tx, ty = 13 - stretch, by + 3
        pts = [(tx, ty), (tx - 4, ty - 3 - tail), (tx - 5, ty - 9 - tail), (tx - 3 + tail, ty - 13)]
        d.line(pts, fill=B, width=2)
    # outline
    a = c.load(); o = c.copy(); op = o.load()
    for x in range(FW):
        for y in range(FW):
            if a[x, y][3]: continue
            if any(0 <= x + dx < FW and 0 <= y + dy < FW and a[x + dx, y + dy][3] and a[x + dx, y + dy] != O for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): op[x, y] = O
    return o
seq = {
 'idle': [(cat(tail=0), 260), (cat(tail=2, tilt=1), 260), (cat(tail=3, eyes=False), 90), (cat(tail=2), 260)],
 'run': [(cat(legs=(-3, 3, 3, -3), stretch=2, body_y=1), 70), (cat(legs=(0, 0, 0, 0), stretch=0, tail=2), 70), (cat(legs=(3, -3, -3, 3), stretch=2, body_y=1), 70), (cat(legs=(1, 1, -1, -1), stretch=1, body_y=-1, tail=1), 70)],
 'leap': [(cat(legs=(-4, -4, 4, 4), stretch=4, body_y=-4, tail=4, tilt=-2), 120), (cat(legs=(-6, -6, 6, 6), stretch=5, body_y=-6, tail=5, tilt=-3), 400)],
 'hurt': [(cat(arch=4, tail=5, legs=(-1, 1, -1, 1)), 90), (cat(arch=3, tail=4), 120)],
 'death': [(cat(arch=4, tail=5), 120), (cat(lie=True), 160), (cat(lie=True, eyes=False), 900)]}
strip = []; anims3 = {}
for name, frs in seq.items():
    anims3[name] = []
    for img, ms in frs: anims3[name].append([len(strip) * FW, ms]); strip.append(img)
out = Image.new('RGBA', (len(strip) * FW, FW))
for i, f in enumerate(strip): out.paste(f, (i * FW, 0))
out.save('dl/heimao.png'); hm = (out, anims3, {'idle': True, 'run': True}, FW)
def entry(key, t, size, pad, idle):
    im, an, lp, fw = t; b = io.BytesIO(); im.save(b, 'PNG'); b64 = base64.b64encode(b.getvalue()).decode()
    return f"  {key}: {{b64: '{b64}', meta: {{w: {im.size[0]}, anims: {json.dumps(an, separators=(',', ':'))}}}, loop: {json.dumps(lp)}, fw: {fw}, size: {size}, pad: {pad}, idle: '{idle}'}},\n"
open('rare_entries.js', 'w').write(entry('baiwu', bw, 2.8, '1 / 64 * 2.8', 'idle') + entry('jinzha', jz, 1.8, '1 / 48 * 1.8', 'hop') + entry('heimao', hm, 1.5, '4 / 48 * 1.5', 'idle'))
prev = []
for im, an, lp, fw in (bw, jz, hm): prev.append(im.crop((0, 0, min(im.size[0], fw * 10), fw)).resize((min(im.size[0], fw * 10) * 3, fw * 3), Image.NEAREST))
P = Image.new('RGBA', (max(p.size[0] for p in prev), sum(p.size[1] for p in prev)), (60, 60, 60, 255)); y = 0
for p in prev: P.paste(p, (0, y), p); y += p.size[1]
P.save('rare_prev.png'); print('ok')
