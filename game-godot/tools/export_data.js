// 從網頁版匯出 Godot 用的遊戲資料（地圖、故事、數值）
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**', r => r.fulfill({ path: path.join(__dirname, 'node_modules/three', r.request().url().split('three@0.170.0/')[1]), contentType: 'application/javascript' }));
  await p.goto('file:///home/user/Python-Data-Analysis/game-demo/echo-3d.html'); await p.waitForFunction(() => window.ECHO);
  const d = await p.evaluate(() => {
    const strip = s => s.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '');
    const C = { ...ECHO.C };
    return {
      config: { moveSpeed: 4.2, sneakSpeed: 2.0, echoSpeed: 9, echoLife: 2.8, echoCooldown: 1.2, stoneRange: 7, screamRadius: 4.5, stunTime: 4.5 },
      chapters: ECHO.CHAPTERS.map(c => ({ name: c.name, story: c.story, tint: c.tint, breath: c.breath, horror: c.horror })),
      levels: ECHO.LEVELS.map(L => ({ name: L.name, ch: L.ch, j: L.j, stones: L.stones, par: L.par, desc: strip(L.desc), music: L.music, map: L.map || ECHO.generateMap(L.gen) })),
      story: ECHO.STORY,
      choices: ECHO.CHOICES.map(c => ({ prompt: c.prompt, options: c.options.map(o => ({ key: o.key, label: o.label, result: o.result || '', note: o.note || '' })) })),
      endings: ECHO.ENDINGS,
      diffs: ECHO.DIFFS,
      mutations: ECHO.MUTATIONS.map(m => ({ name: m.name, desc: m.desc })),
    };
  });
  // 選項的解鎖條件（原本是函式，這裡改寫成資料）
  d.choices[4].options.find(o => o.key === 'devour').requires = { '2': 'hoard' };
  d.choices[4].options.find(o => o.key === 'answer').requires = { '0': 'mercy', '1': 'sing' };
  d.ending_order = ['sutured', 'echo', 'devour', 'song', 'lullaby', 'answer'];
  // 異變效果（原本是函式，這裡改寫成資料）
  const eff = [{ stat: 'echoCooldown', mul: 0.8 }, { stat: 'echoLife', mul: 1.25 }, { stat: 'sneakSpeed', mul: 1.3 }, { stat: 'extraStones', add: 2 },
    { stat: 'hearMul', mul: 0.85 }, { stat: 'humEvery', mul: 0.7, min: 1.2 }, { stat: 'exitPulse', set: true }, { stat: 'moveSpeed', mul: 1.12 },
    { life: true }, { stat: 'screams', add: 1 }, { stat: 'fearMul', mul: 0.7 }];
  d.mutations.forEach((m, i) => Object.assign(m, eff[i]));
  d.guard_types = {
    G: { name: '巡守者', speed: 2.0, hunt: 3.5, chase_near: 2.8, color: [2.4, 0.35, 0.45], hear: { echo: 13, step: 4, glass: 9, stone: 10 } },
    L: { name: '盲聽者', speed: 2.0, hunt: 4.3, chase_near: 0, color: [2.4, 0.75, 0.25], hear: { echo: 24, step: 7.5, glass: 15, stone: 15 } },
    T: { name: '哨兵', speed: 1.5, hunt: 3.6, chase_near: 0, color: [2.4, 0.25, 1.0], hear: { echo: 13, step: 4, glass: 9, stone: 10 }, sweep: { every: 3.4, speed: 5.5, life: 2.4, range: 12 } },
    S: { name: '幽影', speed: 0.85, delay: 3, color: [1.3, 0.7, 2.4], hear: {} },
    H: { name: '空殼', speed: 1.4, hunt: 3.0, chase_near: 2.0, silent: true, color: [2.0, 1.65, 1.4], hear: { echo: 11, step: 4.5, glass: 9, stone: 10 } },
    W: { name: '蟲群', speed: 0, hunt: 5.2, chase_near: 0, swarm: true, color: [1.4, 2.2, 0.45], hear: { echo: 18 } },
    M: { name: '擬聲者', mimic: true, color: [2.2, 1.5, 0.5], hear: {} },
  };
  d.abyss_lines = ['牆在呼吸。', '有人在你身後數數。', '這裡的回聲，比你的聲音晚了一秒。', '地上有很多鞋子。都是小孩的尺寸。',
    '你聽見了自己的名字。你沒有名字。', '更深的地方，有人在哼你唱過的歌。', '線頭從天花板垂下來，還在輕輕擺動。', '牠們知道你來了。',
    '這一層的牆上，刻滿了「安靜」。', '有一扇門從裡面被縫起來了。'];
  fs.writeFileSync('/home/user/Python-Data-Analysis/game-godot/data/game_data.json', JSON.stringify(d, null, 1));
  console.log('levels', d.levels.length, 'story', d.story.length, 'endings', Object.keys(d.endings).length, 'muts', d.mutations.length);
  await b.close();
})();
