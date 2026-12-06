# 把 i18n_data.js 換進遊戲：prototype/seventh-funeral.html 裡 window.I18N_DATA= 那一行
# 用法（在 i18n/ 資料夾裡）：python3 combine.py && python3 build.py && python3 apply.py
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
game = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'prototype', 'seventh-funeral.html')
data = open(os.path.join(here, 'i18n_data.js'), encoding='utf-8').read().strip()
lines = open(game, encoding='utf-8').read().split('\n')
hit = [i for i, l in enumerate(lines) if l.startswith('window.I18N_DATA=')]
if len(hit) != 1: sys.exit(f'找不到唯一一行 window.I18N_DATA=（找到 {len(hit)} 行）')
lines[hit[0]] = data
open(game, 'w', encoding='utf-8').write('\n'.join(lines))
print('ok', os.path.relpath(game), len(data) // 1024, 'KB')
