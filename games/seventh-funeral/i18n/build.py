# 把 tr/<lang>.json 組成遊戲讀的 i18n_data.js
# tr/<lang>.json = {"d": {原文: 譯文}, "p": {樣板原文: 樣板譯文}}
import json, sys, os, glob
pseudo = '--pseudo' in sys.argv
out = {}
if pseudo:
    cat = json.load(open('cat.json', encoding='utf-8'))
    out['en'] = {'d': {x['k']: '⟪' + x['k'] + '⟫' for x in cat['plain']}, 'p': [[x['k'], '⟪' + x['k'] + '⟫'] for x in cat['pats']]}
else:
    for f in sorted(glob.glob('tr/*.json')):
        lang = os.path.basename(f)[:-5]
        t = json.load(open(f, encoding='utf-8'))
        out[lang] = {'d': {k: v for k, v in t.get('d', {}).items() if v}, 'p': [[k, v] for k, v in t.get('p', {}).items() if v]}
films = json.load(open('film_langs.json')) if os.path.exists('film_langs.json') else []
js = 'window.I18N_DATA=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';window.FILM_LANGS36=' + json.dumps(films) + ';'
open('i18n_data.js', 'w', encoding='utf-8').write(js)
print({k: (len(v['d']), len(v['p'])) for k, v in out.items()}, len(js) // 1024, 'KB')
