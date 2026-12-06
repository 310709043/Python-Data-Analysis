# tr/b*.txt（i|en|ja|ko）＋ tr/extra.txt（原文|en|ja|ko，可含 {0}）→ tr/<lang>.json；简中用 OpenCC
import json, glob, re, sys, opencc
src = json.load(open('src.json', encoding='utf-8'))
LANGS = ['en', 'ja', 'ko']
out = {l: {'d': {}, 'p': {}} for l in LANGS + ['zh-CN']}
done, errs = set(), []
PH = re.compile(r'\{(\d+)(?::\w+)?\}')
def put(k, vals, where):
    is_p = bool(re.search(r'\{\d+\}', k))
    srcs = k.split('\n')
    for l, v in zip(LANGS, vals):
        v = v.replace('\\n', '\n')
        if not v.strip(): continue
        dsts = v.split('\n')
        if len(dsts) != len(srcs): errs.append(f'{where} {l}: line count {len(srcs)} vs {len(dsts)}'); continue
        for s, d in zip(srcs, dsts):
            s = s.strip(); d = d.strip()
            if not s: continue
            if sorted(set(PH.findall(s))) != sorted(set(PH.findall(d))) and is_p: errs.append(f'{where} {l}: placeholders {s[:30]} | {d[:30]}')
            out[l]['p' if re.search(r'\{\d+\}', s) else 'd'][s] = d
for f in sorted(glob.glob('tr/b*.txt')):
    for n, line in enumerate(open(f, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line.strip(): continue
        parts = line.split('|')
        if len(parts) != 4: errs.append(f'{f}:{n} fields {len(parts)}'); continue
        i = int(parts[0]); k = src[i]['k']; done.add(i)
        put(k, parts[1:], f'{f}:{n}')
for line in open('tr/extra.txt', encoding='utf-8') if glob.glob('tr/extra.txt') else []:
    line = line.rstrip('\n')
    if not line.strip() or line.startswith('#'): continue
    parts = line.split('|')
    if len(parts) != 4: errs.append(f'extra fields {line[:40]}'); continue
    put(parts[0], parts[1:], 'extra')
cc = opencc.OpenCC('tw2sp')
for x in src:
    for s in x['k'].split('\n'):
        s = s.strip()
        if s: out['zh-CN']['p' if re.search(r'\{\d+\}', s) else 'd'][s] = cc.convert(s)
for k, v in out['en']['p'].items(): out['zh-CN']['p'][k] = cc.convert(k)
for l, v in out.items(): json.dump(v, open(f'tr/{l}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('translated', len(done), '/', len(src), {l: (len(v['d']), len(v['p'])) for l, v in out.items()})
print('\n'.join(errs[:30]) or 'no errors')
