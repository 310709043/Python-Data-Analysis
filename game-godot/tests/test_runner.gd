extends Node
## 自動測試（在命令列執行，不需要開編輯器）：
##   邏輯測試：godot --headless --fixed-fps 60 --path . -- --run-tests
##   截圖：    xvfb-run godot --path . -- --shots
## 結果印在終端機，全部通過時結束代碼為 0。

var game: Node
var fails := 0
var passes := 0


func _ready() -> void:
	Save.reset_defaults()
	await get_tree().process_frame
	await get_tree().process_frame
	if OS.get_cmdline_user_args().has("--shots"):
		await shots()
	else:
		await logic_tests()
	print("\n==== 結果：%d 通過，%d 失敗 ====" % [passes, fails])
	get_tree().quit(1 if fails > 0 else 0)


func check(name: String, ok: bool, detail = "") -> void:
	if ok:
		passes += 1
		print("  PASS  ", name, "  ", detail)
	else:
		fails += 1
		print("  FAIL  ", name, "  ", detail)


func frames(n := 1) -> void:
	for i in n:
		await get_tree().process_frame


func wait_game(sec: float) -> void:
	var t0: float = game.world.time
	while game.world.time < t0 + sec:
		await get_tree().process_frame


func wait_state(s: String, limit := 20.0) -> bool:
	var t0: float = game.world.time
	while game.state != s and game.world.time < t0 + limit:
		await get_tree().process_frame
	return game.state == s


func clear_guards() -> void:
	for g in game.guards:
		g.pos = Vector3(-999, 0.5, -999)
		g.path.clear()
		g.wait = 999.0
		g.delay = 999.0
		g.mode = "idle"


func begin(i: int) -> void:
	game.start_level(i)
	game.end_intro()
	await frames(2)


func idx_of(name: String) -> int:
	for L in Data.levels:
		if L.name == name:
			return int(L.idx)
	return -1


func teleport(p: Vector3) -> void:
	game.player_pos = Vector3(p.x, 0.4, p.z)


func win_current_level() -> bool:
	clear_guards()
	for c in game.crystals:
		teleport(c.node.position)
		await frames(3)
	if game.frag:
		teleport(game.frag.node.position)
		if not await wait_state("read", 5.0):
			return false
		game.read_t = 0.0
		game.close_card()
		await frames(1)
	clear_guards()
	teleport(game.exit_node.position)
	return await wait_state("win", 5.0)


func logic_tests() -> void:
	print("== 資料")
	check("26 關、26 段殘響、6 種結局", Data.levels.size() == 26 and Data.story.size() == 26 and Data.ending_order.size() == 6)
	var bad := 0
	for L in Data.levels:
		var m := PackedStringArray(L.map)
		var s := "".join(m)
		if s.count("P") != 1 or s.count("E") != 1 or s.count("F") != 1:
			bad += 1
	check("每張地圖都有起點、出口、殘響", bad == 0, "異常 %d 張" % bad)

	print("== 深淵地圖生成（3 組種子 × 40 層）")
	var gen_fail := 0
	var gen_total := 0
	var max_ms := 0
	for seed in [1, 777, 424242]:
		game.run = {"floor": 1, "seed": seed, "muts": [], "lives": 0, "prev_best": 0}
		for d in range(1, 41):
			var L: Dictionary = game.abyss_level(d)
			var t0 := Time.get_ticks_msec()
			var m := MapGen.generate(L.gen)
			max_ms = maxi(max_ms, Time.get_ticks_msec() - t0)
			gen_total += 1
			if m.is_empty() or not "".join(m).contains("E"):
				gen_fail += 1
	game.run = null
	check("深淵地圖全部生成成功", gen_fail == 0, "%d/%d，最慢 %d ms" % [gen_total - gen_fail, gen_total, max_ms])

	print("== 主線 26 關 + 抉擇 + 結局")
	var plan := ["mercy", "sing", "free", "hold"]
	var all_marks := true
	for i in 26:
		await begin(i)
		if not await win_current_level():
			check("第 %d 關通關" % (i + 1), false, "state=%s" % game.state)
			return
		var mk: Dictionary = Save.p.marks.get(str(i), {})
		all_marks = all_marks and mk.get("f", false) and mk.get("s", false) and mk.get("u", false)
		var L: Dictionary = Data.levels[i]
		if int(L.j) == Data.chapter_size(int(L.ch)) - 1:
			await frames(2)
			game.end_click()
			check("第 %d 章結尾出現抉擇" % (int(L.ch) + 1), game.state == "choice")
			game.read_t = 0.0
			if int(L.ch) < 4:
				var want: String = plan[int(L.ch)]
				var pick := -1
				for k in game.choice_opts.size():
					if game.choice_opts[k].key == want:
						pick = k
				game.pick_choice(pick)
				game.read_t = 0.0
				game.close_card()          # 抉擇結果
				game.read_t = 0.0
				game.close_card()          # 下一章開場
				check("進入第 %d 章" % (int(L.ch) + 2), game.state == "play" and int(game.cur.ch) == int(L.ch) + 1)
			else:
				var keys: Array = game.choice_opts.map(func(o): return o.key)
				check("最終抉擇選項（拆線＋唱歌 → 有「回答」）", keys.has("answer") and not keys.has("devour"), str(keys))
				game.pick_choice(0)   # 唱歌
				check("結局：搖籃曲", Save.p.endings.has("lullaby") and game.dawn == "gold")
				game.read_t = 0.0
				game.close_card()
				check("結局後回到主選單", game.state == "title")
	check("26 關的徽記全部取得", all_marks, "徽記 %d / 78" % Save.count_marks())

	print("== 六種結局的條件")
	var cases := [
		[{"4": "silence"}, 10, "sutured"], [{"4": "silence"}, 26, "echo"], [{"2": "hoard", "4": "devour"}, 5, "devour"],
		[{"2": "hoard", "3": "hold", "4": "sing"}, 26, "song"], [{"2": "free", "3": "hold", "4": "sing"}, 19, "song"],
		[{"2": "free", "3": "hold", "4": "sing"}, 20, "lullaby"], [{"0": "mercy", "1": "sing", "4": "answer"}, 0, "answer"]]
	var saved_c: Dictionary = Save.p.choices.duplicate()
	var saved_f: Dictionary = Save.p.frags.duplicate()
	var ok := true
	var got: Array = []
	for cs in cases:
		Save.p.choices = cs[0].duplicate()
		Save.p.frags = {}
		for k in cs[1]:
			Save.p.frags[str(k)] = true
		var e: String = game.compute_ending()
		got.append(e)
		ok = ok and e == cs[2]
	Save.p.choices = saved_c
	Save.p.frags = saved_f
	check("結局判定", ok, str(got))

	print("== 守衛與機制")
	# 盲聽者聽見遠處的回聲
	await begin(2)
	game.sim = {"echo": true}
	await frames(2)
	game.sim = {}
	check("盲聽者聽見回聲", game.guards[0].mode == "hunt")
	# 潛行踩碎玻璃仍會被聽見
	await begin(2)
	game.guards[0].mode = "idle"
	teleport(Vector3(2 * 3, 0, 2 * 1))
	game.sim = {"sneak": true, "move_right": true}
	await wait_game(1.6)
	game.sim = {}
	check("潛行踩碎玻璃 → 盲聽者聽見", game.guards[0].mode == "hunt")
	# 哨兵掃描：靜止不會被發現，移動會
	for move in [false, true]:
		await begin(3)
		var t: Object = game.guards[0]
		game.guards[1].pos = Vector3(-999, 0.5, -999)
		game.guards[1].sweep_t = 99.0
		t.path.clear()
		t.wait = 99.0
		t.mode = "idle"
		t.pos = Vector3(2 * 11, 0.5, 2 * 3)
		t.sweep_t = 0.0
		teleport(Vector3(2 * 15, 0, 2 * 1))
		game.sim = {"sneak": true, "move_down": true, "move_left": true} if move else {}
		await wait_game(2.2)
		game.sim = {}
		check("哨兵掃描（移動=%s）" % move, (t.mode == "hunt") == move, t.mode)
	# 空殼完全無聲
	await begin(idx_of("空殼"))
	teleport(Vector3(-50, 0, -50))
	await wait_game(4.0)
	var red := 0
	for q in game.world.pulses:
		red += int(int(q.type) == 2)
	check("空殼沒有腳步波紋", red == 0, "紅色波紋 %d" % red)
	# 蟲群只在回聲響著時移動
	await begin(idx_of("白色的塔"))
	var w: Object = null
	for g in game.guards:
		if g.type == "W":
			w = g
		else:
			g.pos = Vector3(-999, 0.5, -999)
			g.wait = 999.0
	var w0: Vector3 = w.pos
	await wait_game(2.0)
	check("蟲群沒有回聲時不動", w.pos.distance_to(w0) < 0.01)
	var wc: Vector2i = game.cell_of(w.pos)
	var target := Vector2i(-1, -1)
	for cell in game.world.open_cells():
		var n: int = game.path_to(wc, cell).size() - 1
		if n >= 5 and n <= 6:
			target = cell
			break
	teleport(Vector3(target.x * 2, 0, target.y * 2))
	game.sim = {"echo": true}
	await frames(2)
	game.sim = {}
	await wait_game(0.4)
	check("蟲群在回聲中追擊", w.mode == "hunt" and w.pos.distance_to(w0) > 0.5)
	teleport(Vector3(-60, 0, -60))
	await wait_game(3.2)
	var w1: Vector3 = w.pos
	await wait_game(1.5)
	check("回聲結束後蟲群停住", w.pos.distance_to(w1) < 0.01)
	# 擬聲者：藍光照出紅色原形，碰到就死
	await begin(idx_of("搖籃"))
	var mm: Object = null
	for g in game.guards:
		if g.type == "M" and mm == null:
			mm = g
		elif g.type != "M":
			g.pos = Vector3(-999, 0.5, -999)
			g.wait = 999.0
	teleport(mm.pos + Vector3(3, 0, 0))
	game.sim = {"echo": true}
	await frames(2)
	game.sim = {}
	await wait_game(0.8)
	check("擬聲者被回聲照出原形", mm.exposed_t > 0.0)
	teleport(mm.pos)
	await wait_state("lose", 5.0)
	check("碰到擬聲者 → 死亡驚嚇 → 失敗", game.state == "lose" and game.death_msg == "那不是音核。", game.death_msg)
	# 尖嘯：震暈附近、吸引遠處；暈眩中不會抓人
	await begin(1)
	clear_guards()
	var g0: Object = game.guards[0]
	var g1: Object = game.guards[1]
	g0.pos = game.player_pos + Vector3(3, 0.1, 0)
	g1.pos = game.player_pos + Vector3(14, 0.1, 0)
	game.scream()
	await frames(2)
	check("尖嘯震暈附近守衛", g0.stun_t > 0.0 and game.screams_left == 0)
	check("尖嘯吸引遠處守衛", g1.mode == "hunt")
	g1.pos = Vector3(-999, 0.5, -999)
	g1.path.clear()
	g1.mode = "idle"
	teleport(g0.pos)
	await wait_game(0.5)
	check("碰到暈眩中的守衛不會死", game.state == "play")
	# 尖嘯震碎蟲群與擬聲者、震退幽影
	await begin(idx_of("地下室"))
	clear_guards()
	var off := 2.0
	var shade: Object = null
	for g in game.guards:
		if g.type in ["W", "M", "S"]:
			g.pos = game.player_pos + Vector3(off, 0.1, 1.0)
			g.delay = 0.0
			off += 1.0
			if g.type == "S":
				shade = g
	var sd0: float = game.flat(shade.pos, game.player_pos)
	game.scream()
	await frames(2)
	var dead := ""
	for g in game.guards:
		if g.dead:
			dead += g.type
	check("尖嘯震碎蟲群與擬聲者、震退幽影", dead.contains("W") and dead.contains("M") and game.flat(shade.pos, game.player_pos) > sd0 + 5.0, "dead=%s" % dead)
	# 恐懼：被追時上升、靜止靠近金光時下降、滿了會失控尖叫
	await begin(1)
	clear_guards()
	g0 = game.guards[0]
	g0.pos = game.player_pos + Vector3(5, 0.1, 0)
	g0.mode = "hunt"
	g0.wait = 999.0
	var f0: float = game.fear
	await wait_game(1.5)
	check("被追時恐懼上升", game.fear > f0 + 10.0, "%.0f → %.0f" % [f0, game.fear])
	clear_guards()
	teleport(game.crystals[0].node.position + Vector3(2, 0, 0))
	game.fear = 60.0
	await wait_game(1.5)
	check("靜止靠近金光時恐懼下降", game.fear < 50.0, "%.0f" % game.fear)
	game.fear = 105.0   # 推過上限（靜止在金光旁時恐懼會一直下降）
	await frames(2)
	check("恐懼滿了會失控尖叫", game.fear <= 60.0 and game.echoes >= 1)
	# 被抓：死亡驚嚇
	await begin(1)
	clear_guards()
	game.guards[0].pos = game.player_pos + Vector3(0.3, 0.1, 0)
	await frames(3)
	check("被抓 → 死亡驚嚇", game.state == "dying" and game.killer != null)
	check("死亡驚嚇後進入結算", await wait_state("lose", 3.0))

	print("== 深淵模式")
	Save.p.unlocked = 6
	game.start_abyss()
	game.end_intro()
	await frames(2)
	check("深淵第 1 層沒有殘響", game.frag == null and game.cur.get("abyss", false))
	for fl in [1, 2]:
		game.end_intro()
		await frames(1)
		await win_current_level()
		await frames(2)
		game.end_click()
	check("第 2 層之後出現異變選擇", game.state == "choice" and game.choice_opts.size() == 3)
	game.read_t = 0.0
	game.pick_choice(0)
	check("選擇異變後進入第 3 層", game.state == "play" and int(game.run.floor) == 3 and game.run.muts.size() == 1)
	game.end_intro()
	game.run.lives = 1
	clear_guards()
	game.guards[0].delay = 0.0
	game.guards[0].pos = game.player_pos + Vector3(0.2, 0.1, 0)
	await frames(3)
	check("第二層皮：復活而不是死亡", game.state == "play" and int(game.run.lives) == 0)
	clear_guards()
	game.guards[0].delay = 0.0
	game.guards[0].pos = game.player_pos + Vector3(0.2, 0.1, 0)
	await wait_state("lose", 4.0)
	check("深淵死亡後記錄最深層數", game.state == "lose" and int(Save.p.abyss_best) >= 3, "最深 %d" % int(Save.p.abyss_best))

	print("== 難度")
	Save.p.diff = "nightmare"
	await begin(1)
	check("惡夢難度數值", is_equal_approx(float(game.C.guardSpeedMul), 1.25) and is_equal_approx(float(game.C.echoCooldown), 1.5))
	Save.p.diff = "fear"


## 截圖（需要畫面）：主選單、第一章回聲、第五章、高恐懼、尖嘯、抉擇、結局卡片、死亡驚嚇
func shots() -> void:
	var dir := "res://tests/shots/"
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(dir))
	await wait_game(2.5)
	_save(dir + "1_title.png")
	await begin(1)
	await wait_game(3.0)
	game.sim = {"echo": true}
	await frames(2)
	game.sim = {}
	await wait_game(0.6)
	_save(dir + "2_ch1_echo.png")
	await begin(idx_of("擬聲者"))
	await wait_game(3.0)
	game.sim = {"echo": true}
	await frames(2)
	game.sim = {}
	await wait_game(0.6)
	_save(dir + "3_ch4_mimic.png")
	await begin(idx_of("牙"))
	await wait_game(3.0)
	game.sim = {"echo": true}
	await frames(2)
	game.sim = {}
	await wait_game(0.6)
	_save(dir + "4_ch5_flesh.png")
	await begin(0)
	await wait_game(1.0)
	game.fear = 88.0
	await wait_game(0.8)
	_save(dir + "5_high_fear.png")
	await begin(idx_of("封蠟的門"))
	await wait_game(2.5)
	game.scream()
	await wait_game(0.35)
	_save(dir + "6_scream.png")
	await begin(1)
	clear_guards()
	game.guards[0].pos = game.player_pos + Vector3(0.3, 0.1, 0)
	await wait_state("dying", 3.0)
	await wait_game(0.45)
	_save(dir + "7_jumpscare.png")
	await wait_state("lose", 3.0)
	await wait_game(1.0)
	_save(dir + "8_lose.png")
	Save.p.choices = {"0": "mercy", "1": "sing", "2": "hoard", "3": "leave"}
	await begin(25)
	await win_current_level()
	await frames(2)
	game.end_click()
	await wait_game(0.8)
	_save(dir + "9_final_choice.png")
	game.read_t = 0.0
	game.pick_choice(3)
	await wait_game(1.5)
	_save(dir + "10_ending.png")
	game.read_t = 0.0
	game.close_card()
	await wait_game(1.0)
	game.ui.open_archive()
	await wait_game(0.8)
	_save(dir + "11_archive.png")


func _save(path: String) -> void:
	var img := get_viewport().get_texture().get_image()
	img.save_png(ProjectSettings.globalize_path(path))
	print("  shot ", path)
