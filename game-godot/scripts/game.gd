extends Node3D
## ECHO 回聲 — 主遊戲控制器
## 負責：遊戲狀態、玩家、七種守衛的 AI、恐懼與尖嘯、章節與抉擇、六種結局、深淵模式。
## 新手修改建議：數值在 data/game_data.json；這裡是遊戲邏輯。

const S := 2.0


## 一個守衛（或擬聲者、幽影等）
class Guard:
	var type := ""
	var cfg: Dictionary
	var node: Node3D
	var mat: ShaderMaterial
	var pos := Vector3.ZERO
	var home := Vector2i.ZERO
	var path: Array[Vector2i] = []
	var mode := "idle"
	var wait := 0.0
	var step_t := 0.0
	var flash := 0.0
	var repath := 0.0
	var delay := 0.0
	var sweep_t := 0.0
	var sweep := {}
	var route: Array[Vector2i] = []
	var route_idx := 0
	var note := 1.0
	var stun_t := 0.0
	var hunt_t := 0.0
	var exposed_t := 0.0
	var dead := false


var world: World
var ui: GameUI
var camera: Camera3D
var listener: AudioListener3D
var fx: ShaderMaterial
var env: Environment
var astar := AStarGrid2D.new()
var flat_shader: Shader = preload("res://shaders/flat.gdshader")
var flat_add_shader: Shader = preload("res://shaders/flat_add.gdshader")

var state := "title"   # title | play | read | choice | win | lose | dying
var cur: Dictionary
var level := 0
var run = null         # 深淵模式的這一趟：{floor, seed, muts, lives, prev_best}
var C := {}
var dyn: Node3D
var player: MeshInstance3D
var player_pos := Vector3.ZERO
var crystals: Array = []
var guards: Array[Guard] = []
var frag = null
var exit_node: MeshInstance3D
var exit_mat: ShaderMaterial
var exit_open := false
var apparition: MeshInstance3D
var apparition_mat: ShaderMaterial
var apparition_t := 0.0
var stones: Array = []
var collected := 0
var echoes := 0
var cd := 0.0
var step_t := 0.0
var glass_t := 0.0
var play_time := 0.0
var stones_left := 0
var intro_t := 0.0
var read_t := 0.0
var spotted := false
var last_echo_t := -99.0
var death_msg := ""
var dawn := ""
var dawn_t := 0.0
var exit_pulse_t := 0.0
var fear := 0.0
var fear_fx := 0.0
var screams_left := 0
var shake := 0.0
var hit_flash := 0.0
var dying_t := 0.0
var killer: Guard = null
var hallu_t := 3.0
var pant_t := 0.0
var last_cell := Vector2i(-1, -1)
var player_moving := false
var last_dir := Vector3(0, 0, -1)
var focus := Vector3.ZERO
var title_pulse_t := 0.0
var card_cb := Callable()
var choice_cb := Callable()
var choice_opts: Array = []
var sim := {}          # 自動測試用：模擬按住的按鍵


func _ready() -> void:
	var we := WorldEnvironment.new()
	env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color.BLACK
	env.glow_enabled = true
	env.glow_intensity = 0.9
	env.glow_strength = 1.1
	env.glow_bloom = 0.05
	env.glow_hdr_threshold = 0.9
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	for i in 7:
		env.set_glow_level(i, 1.0 if i >= 1 and i <= 5 else 0.0)
	we.environment = env
	add_child(we)
	camera = Camera3D.new()
	camera.fov = 42.0
	camera.far = 300.0
	add_child(camera)
	camera.make_current()
	listener = AudioListener3D.new()
	add_child(listener)
	listener.make_current()
	world = World.new()
	add_child(world)
	var fx_layer := CanvasLayer.new()
	fx_layer.layer = 1
	add_child(fx_layer)
	var rect := ColorRect.new()
	rect.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fx = ShaderMaterial.new()
	fx.shader = preload("res://shaders/horror_fx.gdshader")
	rect.material = fx
	fx_layer.add_child(rect)
	ui = GameUI.new()
	ui.game = self
	add_child(ui)
	cur = Data.levels[mini(Save.unlocked(), Data.levels.size() - 1)]
	level = int(cur.idx)
	apply_mods()
	load_map(cur)
	reset_level()
	ui.sel_ch = int(cur.ch)
	ui.show_title()
	Audio.set_mood("calm", 50, 0.0)
	if OS.get_cmdline_user_args().has("--run-tests") or OS.get_cmdline_user_args().has("--shots"):
		var t: Node = load("res://tests/test_runner.gd").new()
		t.game = self
		add_child(t)


# ---------------- 小工具 ----------------
func flat(a: Vector3, b: Vector3) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


func cell_of(p: Vector3) -> Vector2i:
	return world.cell_of(p)


func is_wall(c: int, r: int) -> bool:
	return world.is_wall(c, r)


func pressed(action: String) -> bool:
	return Input.is_action_pressed(action) or sim.get(action, false)


func midi(n: float) -> float:
	return 440.0 * pow(2.0, (n - 69.0) / 12.0)


func level_horror(L: Dictionary) -> float:
	return float(Data.chapters[int(L.ch)].horror) if int(L.ch) >= 0 else float(L.horror)


func level_label(L: Dictionary) -> String:
	if L.get("abyss", false):
		return "深淵 · " + str(L.name)
	return "%s · %02d %s" % [Data.CH_LABEL[int(L.ch)], int(L.j) + 1, L.name]


func _flat(color: Vector3, add := false) -> ShaderMaterial:
	var m := ShaderMaterial.new()
	m.shader = flat_add_shader if add else flat_shader
	m.set_shader_parameter("color", color)
	return m


func _mi(mesh: Mesh, mat: Material, parent: Node3D = null) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	(parent if parent else dyn).add_child(mi)
	return mi


func _sphere(r: float, seg := 24, rings := 12) -> SphereMesh:
	var m := SphereMesh.new()
	m.radius = r
	m.height = r * 2.0
	m.radial_segments = seg
	m.rings = rings
	return m


func _poly(verts: Array, faces: Array) -> ArrayMesh:
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for f in faces:
		for i in f:
			st.add_vertex(verts[i])
	return st.commit()


func _octa(r: float) -> ArrayMesh:
	var v := [Vector3(r, 0, 0), Vector3(-r, 0, 0), Vector3(0, r, 0), Vector3(0, -r, 0), Vector3(0, 0, r), Vector3(0, 0, -r)]
	return _poly(v, [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]])


func _tetra(r: float) -> ArrayMesh:
	var v := [Vector3(r, r, r), Vector3(-r, -r, r), Vector3(-r, r, -r), Vector3(r, -r, -r)]
	return _poly(v, [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]])


# ---------------- 關卡載入 ----------------
func get_map(L: Dictionary) -> PackedStringArray:
	if L.has("map"):
		return PackedStringArray(L.map)
	if not L.has("_map"):
		L["_map"] = MapGen.generate(L.gen)
	return L._map


func load_map(L: Dictionary) -> void:
	var look: Dictionary = Data.chapters[int(L.ch)] if int(L.ch) >= 0 else L
	world.build(get_map(L), {"tint": look.tint, "breath": look.breath})
	astar = AStarGrid2D.new()
	astar.region = Rect2i(0, 0, world.cols, world.rows)
	astar.cell_size = Vector2(1, 1)
	astar.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_NEVER
	astar.default_compute_heuristic = AStarGrid2D.HEURISTIC_MANHATTAN
	astar.update()
	for r in world.rows:
		for c in world.cols:
			if world.is_wall(c, r):
				astar.set_point_solid(Vector2i(c, r), true)


## 路徑（包含起點）；走不到就只回傳起點
func path_to(a: Vector2i, b: Vector2i) -> Array[Vector2i]:
	if not astar.is_in_boundsv(b) or astar.is_point_solid(b) or not astar.is_in_boundsv(a):
		return [a]
	var p := astar.get_id_path(a, b)
	if p.is_empty():
		return [a]
	return p


## 哨兵的巡邏路線：所在位置最長的一條直走廊
func corridor_ends(c: int, r: int) -> Array[Vector2i]:
	var best: Array[Vector2i] = []
	var best_len := -1
	for d in [Vector2i(1, 0), Vector2i(0, 1)]:
		var a := Vector2i(c, r)
		var b := Vector2i(c, r)
		while not is_wall(a.x - d.x, a.y - d.y):
			a -= d
		while not is_wall(b.x + d.x, b.y + d.y):
			b += d
		var length := absi(b.x - a.x) + absi(b.y - a.y)
		if length > best_len:
			best_len = length
			best = [a, b]
	return best


func reset_level() -> void:
	if dyn:
		dyn.queue_free()
	dyn = Node3D.new()
	add_child(dyn)
	world.pulses.clear()
	stones = []
	var p0: Vector2i = world.find_all("P")[0]
	player = _mi(_sphere(0.28, 32, 16), _flat(Vector3(1.5, 2.0, 2.2)))
	player_pos = Vector3(p0.x * S, 0.4, p0.y * S)
	player.position = player_pos
	var root_note: int = int(cur.music[1])
	crystals = []
	var i := 0
	for c in world.find_all("C"):
		var mat := _flat(Vector3(2.2, 1.5, 0.5))
		var mi := _mi(_octa(0.35), mat)
		mi.position = Vector3(c.x * S, 0.9, c.y * S)
		crystals.append({"node": mi, "hum": i * 0.9, "note": midi(root_note + 24 + [0, 7, 3, 10, 5][i % 5]), "taken": false})
		i += 1
	frag = null
	var fc := world.find_all("F")
	if fc.size():
		var mat := _flat(Vector3.ZERO)
		var mi := _mi(_tetra(0.24), mat)
		mi.position = Vector3(fc[0].x * S, 0.7, fc[0].y * S)
		frag = {"node": mi, "mat": mat, "taken": false}
	guards.clear()
	for type in Data.guard_types:
		for cell in world.find_all(type):
			guards.append(_make_guard(type, cell, root_note))
	var e: Vector2i = world.find_all("E")[0]
	exit_mat = _flat(Vector3(0.12, 0.14, 0.16))
	var torus := TorusMesh.new()
	torus.inner_radius = 0.65
	torus.outer_radius = 0.75
	exit_node = _mi(torus, exit_mat)
	exit_node.position = Vector3(e.x * S, 1.0, e.y * S)
	exit_node.rotation.x = PI / 2.0
	exit_open = false
	apparition_mat = _flat(Vector3.ZERO)
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.2
	cyl.bottom_radius = 0.28
	cyl.height = 1.0
	apparition = _mi(cyl, apparition_mat)
	apparition.visible = false
	apparition_t = 0.0
	collected = 0
	echoes = 0
	cd = 0.0
	step_t = 0.0
	glass_t = 0.0
	play_time = 0.0
	spotted = false
	last_echo_t = -99.0
	death_msg = ""
	exit_pulse_t = 0.0
	fear = 0.0
	screams_left = int(C.screams)
	killer = null
	hallu_t = 3.0
	shake = 0.0
	hit_flash = 0.0
	stones_left = int(cur.stones) + int(C.extraStones)
	last_cell = p0
	last_dir = Vector3(0, 0, -1)
	camera.position = Vector3(player_pos.x, 13, player_pos.z + 9)
	focus = player_pos
	update_hud()


func _make_guard(type: String, cell: Vector2i, root_note: int) -> Guard:
	var g := Guard.new()
	g.type = type
	g.cfg = Data.guard_types[type]
	g.mat = _flat(Vector3.ZERO, type == "S")
	match type:
		"L":
			g.node = _mi(_sphere(0.46), g.mat)
			var ring := TorusMesh.new()
			ring.inner_radius = 0.74
			ring.outer_radius = 0.82
			_mi(ring, g.mat, g.node)
		"T":
			g.node = _mi(_octa(0.42), g.mat)
			g.node.scale.y = 1.7
		"S":
			g.node = _mi(_sphere(0.42, 5, 3), g.mat)
		"H":
			var cyl := CylinderMesh.new()
			cyl.top_radius = 0.2
			cyl.bottom_radius = 0.28
			cyl.height = 1.0
			g.node = _mi(cyl, g.mat)
		"W":
			g.node = _mi(_sphere(0.08, 8, 6), g.mat)
			for k in 7:
				_mi(_sphere(0.09, 8, 6), g.mat, g.node)
		"M":
			g.node = _mi(_octa(0.35), g.mat)
		_:
			g.node = _mi(_sphere(0.4, 6, 3), g.mat)
	g.pos = Vector3(cell.x * S, 0.5, cell.y * S)
	g.node.position = g.pos
	g.home = cell
	g.wait = 0.5 + randf()
	g.step_t = randf() * 2.0
	g.delay = float(g.cfg.get("delay", 0.0))
	g.sweep_t = 1.5 + randf()
	if type == "T":
		g.route = corridor_ends(cell.x, cell.y)
	g.note = midi(root_note + 24 + 7) * 1.06   # 擬聲者：故意唱錯半音
	return g


func apply_mods() -> void:
	var D: Dictionary = Data.diffs.get(Save.p.diff, Data.diffs.fear)
	C = Data.config.duplicate()
	C.hearMul = float(D.hear)
	C.extraStones = 0
	C.humEvery = 2.6
	C.exitPulse = false
	C.guardSpeedMul = float(D.speed)
	C.fearMul = float(D.fear)
	C.screams = int(D.screams)
	C.echoCooldown = float(C.echoCooldown) * float(D.cd)
	if run:
		for mi in run.muts:
			var m: Dictionary = Data.mutations[int(mi)]
			if not m.has("stat"):
				continue
			if m.has("mul"):
				C[m.stat] = float(C[m.stat]) * float(m.mul)
				if m.has("min"):
					C[m.stat] = maxf(float(C[m.stat]), float(m.min))
			elif m.has("add"):
				C[m.stat] = int(C[m.stat]) + int(m.add)
			elif m.has("set"):
				C[m.stat] = m.set


func update_hud() -> void:
	var max_stones := int(cur.stones) + int(C.extraStones)
	var st := "[color=#ff5a6a]尖嘯 %s[/color]\n" % ("✦".repeat(screams_left) if screams_left > 0 else "—")
	if max_stones > 0:
		st += "石頭  %s%s" % ["●".repeat(stones_left), "○".repeat(maxi(0, max_stones - stones_left))]
	if run and int(run.lives) > 0:
		st += "\n[color=#c49bff]皮 ×%d[/color]" % int(run.lives)
	var muts := ""
	if run:
		var names: Array[String] = []
		for mi in run.muts:
			names.append(str(Data.mutations[int(mi)].name))
		muts = "\n".join(names)
	var frag_txt := ""
	if frag:
		frag_txt = "殘響 " + ("◈" if frag.taken or Save.has_frag(level) else "◇")
	ui.update_hud({
		"label": "%s　·　%s" % [level_label(cur), Data.diffs.get(Save.p.diff, Data.diffs.fear).name],
		"frag": frag_txt,
		"crystals": "◆".repeat(collected) + "◇".repeat(crystals.size() - collected),
		"stones": st, "muts": muts,
	})


# ---------------- 流程 ----------------
func start_level(i: int, story := false) -> void:
	run = null
	var L: Dictionary = Data.levels[i]
	var card := {}
	if story:
		var ch: Dictionary = Data.chapters[int(L.ch)]
		card = {"tag": Data.CH_LABEL[int(L.ch)], "name": ch.name, "body": ch.story, "sign": ""}
	begin_level(L, card)


func continue_game() -> void:
	var i := mini(Save.unlocked(), Data.levels.size() - 1)
	start_level(i, int(Data.levels[i].j) == 0)


func begin_level(L: Dictionary, story := {}) -> void:
	ui.clear_msg()
	ui.hide_overlays()
	dawn = ""
	cur = L
	level = int(L.idx)
	apply_mods()
	Audio.set_mood(str(L.music[0]), int(L.music[1]), level_horror(L))
	load_map(L)
	reset_level()
	ui.fade(ui.hud, true, 0.8)
	if story.is_empty():
		show_intro()
	else:
		show_card(story.tag, story.name, story.body, story.sign, show_intro)


func show_intro() -> void:
	state = "play"
	intro_t = 3.5
	var num: String = "THE ABYSS" if cur.get("abyss", false) else "%s　LEVEL %02d" % [Data.CH_LABEL[int(cur.ch)], int(cur.j) + 1]
	ui.show_intro(num, cur.name, cur.desc)


func end_intro() -> void:
	if intro_t <= 0.0:
		return
	intro_t = 0.0
	ui.fade(ui.intro, false)
	world.add_pulse(player_pos, C.echoSpeed, C.echoLife, 0.8, 0, 0.5, true)   # 開場免費的回聲，不會被聽見
	Audio.play("ping")


func go_title() -> void:
	Audio.set_mood("calm", 50, 0.0)
	state = "title"
	dawn = ""
	run = null
	ui.sel_ch = int(cur.ch) if int(cur.ch) >= 0 else 0
	ui.show_title()


# ---------------- 卡片（殘響、章節開場、抉擇結果、結局） ----------------
func show_card(tag: String, name: String, body: String, sign: String, on_close := Callable()) -> void:
	ui.show_card(tag, name, body, sign)
	state = "read"
	read_t = 0.8
	card_cb = on_close
	sim.clear()


func close_card() -> void:
	if state != "read" or read_t > 0.0:
		return
	ui.hide_card()
	var cb := card_cb
	card_cb = Callable()
	if cb.is_valid():
		cb.call()
	else:
		state = "play"


func read_fragment() -> void:
	frag.taken = true
	frag.node.visible = false
	var first := not Save.has_frag(level)
	Save.p.frags[str(level)] = true
	Save.write()
	var st: Dictionary = Data.story[level]
	show_card("殘響 %02d / %d" % [level + 1, Data.story.size()] + ("" if first else "　（已收錄）"), st.title, st.text, st.sign)
	world.add_pulse(frag.node.position, 6, 2.2, 1.0, 0, 0.7)
	Audio.play("memory")
	Audio.duck(4.0)
	screams_left += 1   # 殘響讓你多一次尖嘯
	update_hud()


# ---------------- 抉擇與結局 ----------------
func show_choice(tag: String, prompt: String, options: Array, on_pick: Callable) -> void:
	choice_opts = options
	choice_cb = on_pick
	ui.show_choice(tag, prompt, options)
	state = "choice"
	read_t = 0.6
	sim.clear()
	Audio.play("choice")


func pick_choice(i: int) -> void:
	if state != "choice" or read_t > 0.0 or i < 0 or i >= choice_opts.size():
		return
	ui.hide_choice()
	var cb := choice_cb
	choice_cb = Callable()
	cb.call(choice_opts[i])


func run_choice(ci: int) -> void:
	var def: Dictionary = Data.choices[ci]
	var options: Array = []
	for o in def.options:
		var ok := true
		if o.has("requires"):
			for k in o.requires:
				if Save.choice(int(k)) != str(o.requires[k]):
					ok = false
		if ok:
			options.append(o)
	show_choice("%s · 抉擇" % Data.CH_LABEL[ci], def.prompt, options, func(o):
		Save.p.choices[str(ci)] = o.key
		Save.write()
		if ci == Data.chapters.size() - 1:
			show_ending(compute_ending())
		else:
			show_card("你的選擇", o.label, o.result, "", func(): start_level(Data.first_of(ci + 1), true)))


func compute_ending() -> String:
	var found := Save.count_frags()
	var final := Save.choice(4)
	if final == "devour":
		return "devour"
	if final == "answer":
		return "answer"
	if final == "silence":
		return "echo" if found >= Data.story.size() else "sutured"
	if Save.choice(2) == "free" and Save.choice(3) == "hold" and found >= 20:
		return "lullaby"
	return "song"


func show_ending(key: String) -> void:
	var E: Dictionary = Data.endings[key]
	var n := Data.ending_order.find(key) + 1
	var is_new: bool = not Save.p.endings.has(key)
	Save.p.endings[key] = true
	Save.write()
	if key in ["song", "lullaby", "answer"]:
		dawn = "gold"
	elif key == "devour":
		dawn = "white"
	else:
		dawn = ""
	Audio.play("dread" if dawn == "" else "dawn")
	show_card("結局 %d / %d" % [n, Data.ending_order.size()] + ("　・　新解鎖" if is_new else ""), E.title, E.text, "—— 結局：" + str(E.title), go_title)


# ---------------- 深淵模式 ----------------
func abyss_level(d: int) -> Dictionary:
	var rng := RandomNumberGenerator.new()
	rng.seed = int(run.seed) + d * 131
	var pool := ["G"]
	if d >= 3: pool.append("H")
	if d >= 4: pool.append("L")
	if d >= 5: pool.append("T")
	if d >= 7: pool.append("W")
	if d >= 9: pool.append("M")
	var gen := {"w": mini(27, 13 + 2 * (d / 2)), "h": mini(21, 11 + 2 * (d / 3)), "seed": int(run.seed) + d * 977,
		"loops": 0.12, "rooms": 3 if d > 6 else 2, "glass": minf(0.08, 0.02 + d * 0.004),
		"crystals": 2 + mini(3, d / 4), "frag": false}
	for k in mini(10, 1 + int(d * 0.6)):
		var t: String = pool[rng.randi_range(0, pool.size() - 1)]
		gen[t] = int(gen.get(t, 0)) + 1
	gen["L"] = mini(int(gen.get("L", 0)), 2)
	gen["M"] = mini(int(gen.get("M", 0)), 3)
	if d >= 10:
		gen["S"] = 2 if d >= 20 else 1
	return {"name": "第 %d 層" % d, "abyss": true, "ch": -1, "j": d - 1, "idx": -1, "stones": 2, "par": 4 + d / 3, "gen": gen,
		"desc": "深淵沒有盡頭，也沒有存檔。\n死亡即結束——你能走多深？" if d == 1 else Data.abyss_lines[rng.randi_range(0, Data.abyss_lines.size() - 1)],
		"music": ["dark" if d < 10 else "dread", 44 - (d % 4)], "tint": [0.7, 0.5, 1.1, 0.55],
		"breath": 0.6 if d >= 15 else 0.0, "horror": minf(1.0, 0.4 + d * 0.03)}


func start_abyss() -> void:
	run = {"floor": 1, "seed": randi() % 1000000000, "muts": [], "lives": 0, "prev_best": int(Save.p.abyss_best)}
	var r = run
	begin_level(abyss_level(1))
	run = r


func next_abyss_floor() -> void:
	run.floor = int(run.floor) + 1
	if int(run.floor) % 2 == 1:   # 每過兩層，選一種異變
		var pool: Array = range(Data.mutations.size())
		pool.shuffle()
		var options: Array = []
		for i in pool.slice(0, 3):
			options.append({"key": i, "label": Data.mutations[i].name, "note": Data.mutations[i].desc})
		show_choice("深淵 · 第 %d 層之後" % (int(run.floor) - 1), "黑暗滲進了你的身體。\n選擇一種異變。", options, func(o):
			run.muts.append(o.key)
			if Data.mutations[int(o.key)].get("life", false):
				run.lives = int(run.lives) + 1
			begin_level(abyss_level(int(run.floor))))
	else:
		begin_level(abyss_level(int(run.floor)))


# ---------------- 勝敗 ----------------
func end_game(win: bool) -> void:
	if not win and run and int(run.lives) > 0:   # 深淵：第二層皮
		run.lives = int(run.lives) - 1
		Audio.play("lose")
		Audio.duck(2.0)
		reset_level()
		state = "play"
		ui.show_msg("第 二 層 皮 剝 落 了", GameUI.C_PURPLE)
		return
	state = "win" if win else "lose"
	if win:
		Audio.play("win")
	else:
		Audio.play("lose")
		Audio.duck(3.0)
	var L := cur
	var title := ""
	var stat := ""
	var cta := ""
	if L.get("abyss", false):
		if win:
			Save.p.abyss_best = maxi(int(Save.p.abyss_best), int(run.floor))
			Save.write()
			title = "第 %d 層" % int(run.floor)
			stat = "時間 %.1f 秒　回聲 %d 次\n[color=#ffffff88]更深的地方在等你。[/color]" % [play_time, echoes]
			cta = "點 擊 繼 續 下 潛"
		else:
			var is_best := int(run.floor) > int(run.prev_best)
			Save.p.abyss_best = maxi(int(Save.p.abyss_best), int(run.floor))
			Save.write()
			title = "深淵吞沒了你"
			stat = "%s\n抵達第 %d 層" % [death_msg, int(run.floor)]
			stat += "　[color=#ffcf6b]新紀錄[/color]" if is_best else "（最深紀錄 %d 層）" % int(Save.p.abyss_best)
			if run.muts.size():
				var names: Array[String] = []
				for mi in run.muts:
					names.append(str(Data.mutations[int(mi)].name))
				stat += "\n[color=#c49bff]%s[/color]" % "・".join(names)
			cta = "點 擊 回 到 主 選 單"
	else:
		var par := int(L.par)
		var rank := "靜 默 大 師" if echoes <= par else ("夜 行 者" if echoes <= par * 2 else "迴 響 者")
		var frag_line := ""
		if frag:
			frag_line = "殘響 " + ("[color=#7fe9ff]◈ 已找到[/color]" if frag.taken else ("◈ 已收錄" if Save.has_frag(level) else "[color=#ffffff88]◇ 未找到[/color]"))
		if win:
			Save.p.unlocked = maxi(Save.unlocked(), mini(level + 1, Data.levels.size() - 1))
			var b: Dictionary = Save.p.best.get(str(level), {})
			if b.is_empty() or echoes < int(b.echoes) or (echoes == int(b.echoes) and play_time < float(b.time)):
				Save.p.best[str(level)] = {"echoes": echoes, "time": snappedf(play_time, 0.1)}
			var mk: Dictionary = Save.p.marks.get(str(level), {})
			if Save.has_frag(level):
				mk.f = true
			if echoes <= par:
				mk.s = true
			if not spotted:
				mk.u = true
			Save.p.marks[str(level)] = mk
			Save.write()
		var last_in_ch := int(L.j) == Data.chapter_size(int(L.ch)) - 1
		title = "逃脫" if win else "被發現了"
		stat = ("" if win else death_msg + "\n") + "%s\n時間 %.1f 秒　回聲 %d 次（目標 %d）\n%s" % [level_label(L), play_time, echoes, par, frag_line]
		if win:
			stat += "\n" + ("[color=#ffffff88]● 曾被發現[/color]" if spotted else "[color=#ffcf6b]● 全程未被發現[/color]") + "\n[color=#ffcf6b]%s[/color]" % rank
		cta = "點 擊 重 試 ・ ESC 回 主 選 單" if not win else ("點 擊 繼 續" if last_in_ch else "點 擊 進 入 下 一 關")
	var tw := create_tween()
	tw.tween_interval(0.6)
	tw.tween_callback(func():
		if state == "win" or state == "lose":
			ui.show_end(title, stat, cta, not win))


func end_click() -> void:
	if state == "lose":
		if run:
			go_title()
		else:
			start_level(level)
		return
	if state != "win":
		return
	if run:
		next_abyss_floor()
		return
	if int(cur.j) == Data.chapter_size(int(cur.ch)) - 1:
		run_choice(int(cur.ch))
	else:
		start_level(level + 1)


# ---------------- 輸入 ----------------
func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.pressed and state == "play" and intro_t > 0.0:
			end_intro()
		return
	if not event.is_pressed() or event.is_echo():
		return
	if state == "read":
		if event.is_action("back"):
			go_title()
		else:
			close_card()
		return
	if state == "choice":
		if event is InputEventKey and event.physical_keycode >= KEY_1 and event.physical_keycode <= KEY_4:
			pick_choice(event.physical_keycode - KEY_1)
		return
	if ui.panels_open():
		ui.close_panels()
		return
	if state == "play" and intro_t > 0.0:
		end_intro()
		return
	if event.is_action("confirm"):
		if state == "title":
			continue_game()
		elif state == "win" or state == "lose":
			end_click()
	if event.is_action("back") and state != "title":
		go_title()
	if state == "play":
		if event.is_action("restart"):
			if run:
				begin_level(cur)
			else:
				start_level(level)
		elif event.is_action("stone"):
			throw_stone()
		elif event.is_action("scream"):
			scream()
	if event.is_action("music"):
		Audio.set_music_on(not bool(Save.p.music_on))
		Save.write()
		ui.show_msg("音 樂  開" if Save.p.music_on else "音 樂  關")


# ---------------- 玩家 ----------------
func blocked(x: float, z: float, r := 0.3) -> bool:
	for o in [Vector2(-r, -r), Vector2(r, -r), Vector2(-r, r), Vector2(r, r)]:
		var c := cell_of(Vector3(x + o.x, 0, z + o.y))
		if is_wall(c.x, c.y):
			return true
	return false


func hear(origin: Vector3, kind: String, mult := 1.0) -> void:
	for g in guards:
		if g.dead:
			continue
		var R := float(g.cfg.hear.get(kind, 0.0)) * float(C.hearMul) * mult
		if R <= 0.0 or flat(g.pos, origin) > R:
			continue
		alert_guard(g, origin, "牠 被 石 頭 吸 引 了" if kind == "stone" else "%s 聽 見 了 你" % g.cfg.name, kind)


func alert_guard(g: Guard, origin: Vector3, text: String, cause: String) -> void:
	if g.dead:
		return
	if cause != "stone":
		spotted = true
	if g.mode != "hunt" and g.stun_t <= 0.0:
		Audio.play("alert")
		ui.show_msg(text, GameUI.C_RED)
		if cause != "stone":
			spotted_jolt()
	go_to(g, cell_of(origin), "hunt")
	g.wait = 1.6


## 被發現的瞬間：重擊音、鏡頭震動、紅光一閃、恐懼上升
func spotted_jolt() -> void:
	Audio.play("sting")
	shake = maxf(shake, 0.35)
	hit_flash = maxf(hit_flash, 0.22)
	fear = minf(100.0, fear + 15.0)


## 攻擊：尖嘯（有代價的反擊）
func scream() -> void:
	if intro_t > 0.0:
		return
	if screams_left <= 0:
		ui.show_msg("你 的 喉 嚨 已 經 撕 裂 了", GameUI.C_RED)
		return
	screams_left -= 1
	update_hud()
	spotted = true
	world.add_pulse(player_pos, 14, 1.3, 1.8, 4, 0.5, true)
	world.add_pulse(player_pos, C.screamRadius * 2.0, 1.0, 1.2, 2, 0.1)
	shake = 0.8
	hit_flash = 0.5
	fear = maxf(0.0, fear - 35.0)
	Audio.play("scream")
	var n := 0
	for g in guards:
		if g.dead or flat(g.pos, player_pos) > float(C.screamRadius):
			continue
		n += 1
		if g.type == "W" or g.type == "M":          # 蟲群、擬聲者：直接震碎
			g.dead = true
			g.node.visible = false
			world.add_pulse(g.pos, 6, 1.2, 1.2, 1 if g.type == "M" else 2, 0.5)
			Audio.play_at("shatter", g.pos, 1.0, 1.0, 14.0)
		elif g.type == "S":                         # 幽影：殺不死，只能震退
			var v := Vector3(g.pos.x - player_pos.x, 0, g.pos.z - player_pos.z)
			v = v.normalized() if v.length() > 0.001 else Vector3(1, 0, 0)
			g.pos += v * 6.0
			g.delay = 2.5
		else:                                       # 其他：暈眩
			g.stun_t = float(C.stunTime)
			g.path.clear()
			g.mode = "idle"
	hear(player_pos, "echo", 2.5)   # 代價：整座城都聽見了
	ui.show_msg(("尖 嘯 震 倒 了 %d 個 東 西 —— 但 牠 們 全 都 聽 見 了" % n) if n > 0 else "尖 嘯 迴 盪 在 黑 暗 中 —— 牠 們 全 都 聽 見 了", Color.WHITE)


## 恐懼：被追、靠近敵人、黑暗都會累積；靜止或靠近金光會平復
func update_fear(dt: float, danger: float) -> void:
	var hunting := false
	for g in guards:
		if not g.dead and g.stun_t <= 0.0 and g.mode == "hunt" and g.type != "M" and flat(g.pos, player_pos) < 12.0:
			hunting = true
	var near_gold := false
	for c in crystals:
		if not c.taken and flat(c.node.position, player_pos) < 3.5:
			near_gold = true
	var gain := danger * 14.0 + (6.0 if hunting else 0.0) + 0.8
	var calm := (7.0 if not player_moving else 0.0) + (10.0 if near_gold else 0.0) + (2.0 if pressed("sneak") and not hunting else 0.0)
	fear = clampf(fear + (gain * float(C.fearMul) - calm) * dt, 0.0, 100.0)
	if fear > 70.0:
		pant_t -= dt
		if pant_t <= 0.0:
			pant_t = 1.3 - fear / 200.0
			Audio.play("pant")
	if fear >= 65.0:
		hallu_t -= dt
		if hallu_t <= 0.0:
			hallu_t = 2.0 + randf() * 3.0 * (1.6 - fear / 100.0)
			hallucinate()
	if fear >= 100.0:
		panic()


## 恐懼滿了：忍不住叫出聲（等於一次很大聲的回聲）
func panic() -> void:
	fear = 55.0
	echoes += 1
	last_echo_t = world.time
	spotted = true
	world.add_pulse(player_pos, float(C.echoSpeed) * 1.2, C.echoLife, 1.3, 4, 0.5, true)
	hear(player_pos, "echo", 1.5)
	Audio.play("panic")
	shake = maxf(shake, 0.5)
	hit_flash = 0.35
	ui.show_msg("你 忍 不 住 叫 出 聲 來", GameUI.C_RED)


## 幻覺：不存在的腳步聲，或一閃而過的人影
func hallucinate() -> void:
	var a := randf() * TAU
	var r := 3.0 + randf() * 4.0
	var p := Vector3(player_pos.x + cos(a) * r, 0.5, player_pos.z + sin(a) * r)
	if randf() < 0.6:
		world.add_pulse(p, 3, 1.1, 0.55, 2, 0.05)
		Audio.play_at("guard_step", p, 1.0 if randf() < 0.5 else 0.6, 1.0, 11.0)
	else:
		apparition.position = Vector3(p.x, 0.55, p.z)
		apparition_t = 0.35
		apparition.visible = true
		Audio.play_at("ghost", p, 1.0, 1.0, 10.0)


## 被抓：先播死亡驚嚇，再進結算
func die(g: Guard, msg: String) -> void:
	death_msg = msg
	if run and int(run.lives) > 0:
		end_game(false)
		return
	state = "dying"
	dying_t = 1.1
	killer = g
	hit_flash = 1.0
	shake = 1.0
	sim.clear()
	ui.fade(ui.hud, false, 0.2)
	Audio.play("jumpscare")


func throw_stone() -> void:
	if stones_left <= 0 or intro_t > 0.0:
		return
	stones_left -= 1
	update_hud()
	Audio.play("throw")
	var from := player_pos
	var to := from
	var d := 0.0
	while d < float(C.stoneRange):
		var nx := from.x + last_dir.x * d
		var nz := from.z + last_dir.z * d
		if blocked(nx, nz, 0.15):
			break
		to = Vector3(nx, 0.1, nz)
		d += 0.2
	var mi := _mi(_sphere(0.1, 12, 8), _flat(Vector3(1.6, 2, 2.2)))
	mi.position = from
	stones.append({"node": mi, "from": from, "to": to, "t": 0.0, "dur": 0.25 + from.distance_to(to) * 0.05})


func update_stones(dt: float) -> void:
	var keep: Array = []
	for s in stones:
		s.t = minf(1.0, s.t + dt / s.dur)
		var p: Vector3 = s.from.lerp(s.to, s.t)
		p.y = 0.4 + 4.0 * 1.2 * s.t * (1.0 - s.t)
		s.node.position = p
		if s.t >= 1.0:
			s.node.queue_free()
			world.add_pulse(s.to, 7, 1.6, 0.6, 0, 0.1)
			for g in guards:   # 直接砸中：暈眩 2 秒
				if g.dead or g.type == "S" or g.type == "M" or flat(g.pos, s.to) > 1.0:
					continue
				g.stun_t = 2.0
				g.path.clear()
				g.mode = "idle"
				Audio.play_at("stun_hit", g.pos, 1.0, 1.0, 14.0)
				ui.show_msg("擊 中 了")
			hear(s.to, "stone")
			Audio.play_at("clack", s.to, 1.0, 1.0, 14.0)
		else:
			keep.append(s)
	stones = keep


func update_player(dt: float) -> void:
	var dx := Input.get_action_strength("move_right") - Input.get_action_strength("move_left") + float(sim.get("move_right", false)) - float(sim.get("move_left", false))
	var dz := Input.get_action_strength("move_down") - Input.get_action_strength("move_up") + float(sim.get("move_down", false)) - float(sim.get("move_up", false))
	var sneak := pressed("sneak")
	player_moving = absf(dx) > 0.1 or absf(dz) > 0.1
	if player_moving:
		var m := maxf(1.0, Vector2(dx, dz).length())
		var sp := (float(C.sneakSpeed) if sneak else float(C.moveSpeed)) * dt
		last_dir = Vector3(dx, 0, dz).normalized()
		var nx := player_pos.x + dx / m * sp
		var nz := player_pos.z + dz / m * sp
		if not blocked(nx, player_pos.z):
			player_pos.x = nx
		if not blocked(player_pos.x, nz):
			player_pos.z = nz
		var cell := cell_of(player_pos)
		var on_glass := world.map[cell.y][cell.x] == "~"
		var entered := cell != last_cell
		last_cell = cell
		if on_glass:
			glass_t -= dt
			if entered or glass_t <= 0.0:
				glass_t = 0.42
				world.add_pulse(player_pos, 8, 1.3, 1.0, 0, 0.05)
				hear(player_pos, "glass")
				Audio.play("glass")
		elif not sneak:
			step_t -= dt
			if step_t <= 0.0:
				step_t = 0.42
				world.add_pulse(player_pos, 5, 0.9, 0.4, 0, 0.05)
				hear(player_pos, "step")
				Audio.play("step")
	player.position = player_pos
	player.scale = Vector3.ONE * (0.8 if sneak else 1.0)

	cd = maxf(0.0, cd - dt)
	if pressed("echo") and cd == 0.0:
		cd = float(C.echoCooldown)
		echoes += 1
		last_echo_t = world.time
		world.add_pulse(player_pos, C.echoSpeed, C.echoLife, 1.0, 0, 0.5, true)
		hear(player_pos, "echo")
		Audio.play("ping")

	for c in crystals:
		if not c.taken and c.node.position.distance_to(player_pos) < 0.9:
			c.taken = true
			c.node.visible = false
			collected += 1
			update_hud()
			Audio.play("chime")
			fear = maxf(0.0, fear - 25.0)
			world.add_pulse(c.node.position, 7, 1.6, 0.9, 1)
			if collected == crystals.size():
				exit_open = true
				exit_mat.set_shader_parameter("color", Vector3(1.5, 2.0, 2.2))
				ui.show_msg("出 口 已 開 啟", GameUI.C_CYAN)
			else:
				ui.show_msg("音 核  %d / %d" % [collected, crystals.size()], GameUI.C_GOLD)
	if frag and not frag.taken and flat(frag.node.position, player_pos) < 0.8:
		read_fragment()
		return
	if exit_open and flat(exit_node.position, player_pos) < 1.0:
		end_game(true)


# ---------------- 守衛 AI ----------------
func go_to(g: Guard, target: Vector2i, mode: String, max_steps := 999) -> void:
	var p := path_to(cell_of(g.pos), target)
	g.path.assign(p.slice(0, max_steps + 1))
	g.mode = mode


func idle_behavior(g: Guard) -> void:
	var c0 := cell_of(g.pos)
	match g.type:
		"G", "H":
			var cells := world.open_cells()
			go_to(g, cells[randi() % cells.size()], "patrol", 4 if g.type == "H" else 6)
			g.wait = 0.6 + randf() * (2.5 if g.type == "H" else 1.0)
		"L":
			if c0 != g.home:
				go_to(g, g.home, "return")
			else:
				g.mode = "idle"
			g.wait = 0.5
		"T":
			if c0 == g.route[g.route_idx]:
				g.route_idx ^= 1
			go_to(g, g.route[g.route_idx], "patrol")
			g.wait = 0.4
		_:
			g.mode = "idle"
			g.wait = 0.5


func update_guards(dt: float) -> void:
	var echo_active := world.time - last_echo_t < float(C.echoLife)
	for g in guards:
		if g.dead:
			continue
		var d := flat(g.pos, player_pos)
		var k := 0.0
		if g.stun_t > 0.0:   # 暈眩中：不會動、不會抓人
			g.stun_t -= dt
			var f := 0.35 + 0.25 * sin(world.time * 20.0)
			g.mat.set_shader_parameter("color", Vector3(f * 1.6, f * 1.6, f * 1.7))
			g.node.rotation.z = sin(world.time * 3.0) * 0.4
			if g.stun_t <= 0.0:
				g.node.rotation.z = 0.0
				if g.type != "S":
					go_to(g, cell_of(player_pos), "hunt")
					g.hunt_t = 0.0
			continue

		if g.type == "M":
			# 擬聲者：假裝是音核。嗡鳴走音；被藍色回聲照到會現出紅色原形
			g.step_t -= dt
			if g.step_t <= 0.0:
				g.step_t = float(C.humEvery) + 0.35
				world.add_pulse(g.pos, 4, 1.8, 0.7, 1, 0.9)
				Audio.play_at("hum", g.pos, 1.0, g.note / Audio.HUM_HZ, 16.0)
			if world.reveal_at(g.pos, [0]) > 0.25:
				g.exposed_t = 1.6
			g.exposed_t = maxf(0.0, g.exposed_t - dt)
			var exposed := g.exposed_t > 0.0
			g.mat.set_shader_parameter("color", Vector3(2.4, 0.15, 0.2) if exposed else Vector3(2.2, 1.5, 0.5))
			g.node.rotation.y += dt * (7.0 if exposed else 1.2)
			g.node.position = Vector3(g.pos.x, 0.9 + sin(world.time * 2.0 + g.home.x) * 0.12, g.pos.z)
			if d < 0.8:
				die(g, "那不是音核。")
				return
			continue

		if g.type == "S":
			# 幽影：穿牆、緩慢、永遠朝你飄來；只有金光和近距離能看見
			if g.delay > 0.0:
				g.delay -= dt
			else:
				var v := Vector3(player_pos.x - g.pos.x, 0, player_pos.z - g.pos.z)
				if v.length() > 0.001:
					g.pos += v.normalized() * float(g.cfg.speed) * float(C.guardSpeedMul) * dt
			g.step_t -= dt
			if g.step_t <= 0.0:
				g.step_t = 1.6
				world.add_pulse(g.pos, 2, 1.0, 0.35, 3, 0.05)
			k = maxf(world.reveal_at(g.pos, [1]), (4.0 - d) / 4.0 * 0.8 if d < 4.0 else 0.0)
			g.node.rotation.x += dt * 0.7
		else:
			if float(g.cfg.get("chase_near", 0.0)) > 0.0 and d < float(g.cfg.chase_near):
				g.repath -= dt
				if g.repath <= 0.0:
					if g.mode != "hunt":
						spotted_jolt()
					g.repath = 0.35
					spotted = true
					go_to(g, cell_of(player_pos), "hunt")
					g.wait = 1.6
			var moved := false
			g.hunt_t = g.hunt_t + dt if g.mode == "hunt" else 0.0   # 追得越久，跑得越快
			var can_move: bool = not g.cfg.get("swarm", false) or echo_active   # 蟲群：只在回聲響著時移動
			if g.path.size() and can_move:
				var target := Vector3(g.path[0].x * S, g.pos.y, g.path[0].y * S)
				var to := Vector2(target.x - g.pos.x, target.z - g.pos.z)
				var dist := to.length()
				var sp := (float(g.cfg.hunt) * (1.0 + minf(0.35, g.hunt_t * 0.07)) if g.mode == "hunt" else float(g.cfg.speed)) * float(C.guardSpeedMul) * dt
				if dist <= sp:
					g.pos.x = target.x
					g.pos.z = target.z
					g.path.pop_front()
				else:
					g.pos.x += to.x / dist * sp
					g.pos.z += to.y / dist * sp
				moved = true
			elif g.path.is_empty():
				g.wait -= dt
				if g.wait <= 0.0:
					idle_behavior(g)
			# 腳步聲（紅色波紋）；空殼完全無聲
			if not g.cfg.get("silent", false):
				g.step_t -= dt
				if g.step_t <= 0.0:
					var swarm: bool = g.cfg.get("swarm", false)
					if moved:
						g.step_t = 0.3 if swarm else (0.45 if g.mode == "hunt" else 0.85)
						world.add_pulse(g.pos, 3, 1.1, 0.4 if swarm else 0.55, 2, 0.05)
						if swarm:
							Audio.play_at("chitter", g.pos, 1.0, 0.9 + randf() * 0.3, 10.0)
						else:
							Audio.play_at("guard_step", g.pos, 1.0 if g.mode == "hunt" else 0.6, 1.0, 11.0)
						g.flash = 1.0
					elif not swarm:
						g.step_t = 2.2
						world.add_pulse(g.pos, 1.6, 1.4, 0.35, 2, 0.05)
						Audio.play_at("breath", g.pos, 1.0, 1.0, 12.0)
						g.flash = 1.0
					else:
						g.step_t = 0.5
			# 哨兵掃描：紅色波紋經過你時，你在移動就會被發現
			if g.cfg.has("sweep"):
				var sw: Dictionary = g.cfg.sweep
				g.sweep_t -= dt
				if g.sweep_t <= 0.0:
					g.sweep_t = float(sw.every)
					world.add_pulse(g.pos, sw.speed, sw.life, 0.9, 2, 0.6)
					g.sweep = {"pos": g.pos, "t0": world.time, "done": false}
					g.flash = 1.5
					Audio.play_at("sweep", g.pos, 1.0, 1.0, 16.0)
				if not g.sweep.is_empty() and not g.sweep.done:
					var r: float = (world.time - g.sweep.t0) * float(sw.speed)
					if r > float(sw.range):
						g.sweep.done = true
					elif player_moving and absf(flat(g.sweep.pos, player_pos) - r) < 0.6:
						g.sweep.done = true
						alert_guard(g, player_pos, "被 哨 兵 掃 描 到 了", "sweep")
			if g.cfg.get("swarm", false):
				var spd := 7.0 if moved else 1.2
				var kids := g.node.get_children()
				for i in kids.size():
					kids[i].position = Vector3(cos(world.time * spd + i * 0.9) * 0.34, sin(world.time * 5.0 + i * 2.0) * 0.14, sin(world.time * spd * 1.1 + i * 0.9) * 0.34)
			g.flash = maxf(0.0, g.flash - dt * 3.0)
			k = maxf(maxf(world.reveal_at(g.pos, [0]), g.flash * 0.5), (3.0 - d) / 3.0 * 0.6 if d < 3.0 else 0.0)
			if g.type != "H":
				g.node.rotation.y += dt * (4.0 if g.mode == "hunt" else 1.2)

		var col: Array = g.cfg.color
		g.mat.set_shader_parameter("color", Vector3(k * col[0], k * col[1], k * col[2]))
		g.node.position = Vector3(g.pos.x, (0.55 if g.type == "H" else 0.5) + sin(world.time * 3.0 + g.home.x) * 0.06, g.pos.z)
		if d < (0.85 if g.type == "L" else 0.7):
			die(g, "幽影吞沒了你。" if g.type == "S" else "你被%s抓住了。" % g.cfg.name)
			return


# ---------------- 主迴圈 ----------------
func _process(delta: float) -> void:
	var dt := minf(delta, 0.05)
	world.time += dt

	if state == "play":
		if intro_t > 0.0:
			intro_t -= dt
			if intro_t <= 0.0:
				intro_t = 0.001
				end_intro()
		else:
			play_time += dt
			update_player(dt)
			if state == "play":
				update_stones(dt)
			if state == "play":
				update_guards(dt)
			if state == "play" and C.exitPulse:
				exit_pulse_t -= dt
				if exit_pulse_t <= 0.0:
					exit_pulse_t = 3.0
					world.add_pulse(exit_node.position, 5, 2, 0.6, 0, 1.0)
	if state == "read" or state == "choice":
		read_t -= dt
	if state == "dying":   # 死亡驚嚇：怪物衝到眼前，紅黑頻閃
		dying_t -= dt
		killer.node.scale = Vector3.ONE * minf(1.9, 1.0 + (1.1 - dying_t) * 1.2)
		var on := randf() < 0.55
		killer.mat.set_shader_parameter("color", Vector3(1.15, 0.02, 0.04) if on else Vector3(0.0, 0, 0))   # 暗紅剪影（太亮會被泛光洗成白色）
		if randf() < 0.25:
			world.add_pulse(killer.pos, 10, 0.5, 1.2, 2, 0.6)
		if dying_t <= 0.0:
			killer.node.scale = Vector3.ONE
			end_game(false)
	if apparition and apparition.visible:
		apparition_t -= dt
		var ka := maxf(0.0, apparition_t / 0.35) * 1.4
		apparition_mat.set_shader_parameter("color", Vector3(ka * 1.8, ka * 1.7, ka * 1.6))
		if apparition_t <= 0.0:
			apparition.visible = false

	for c in crystals:
		if c.taken:
			continue
		var n: MeshInstance3D = c.node
		n.rotation.y += dt * 1.2
		n.position.y = 0.9 + sin(world.time * 2.0 + c.hum) * 0.12
		c.hum -= dt
		if c.hum <= 0.0:
			c.hum = float(C.humEvery)
			world.add_pulse(n.position, 4, 1.8, 0.7, 1)
			if state == "play" and intro_t <= 0.0:
				Audio.play_at("hum", n.position, 1.0, c.note / Audio.HUM_HZ, 16.0)
	exit_node.rotation.z += dt * (1.5 if exit_open else 0.3)

	# 殘響：平常看不見，只有藍色回聲掃過或走得很近時才會閃爍
	if frag and not frag.taken:
		var fn: MeshInstance3D = frag.node
		var d := flat(fn.position, player_pos)
		var flick := 0.75 + 0.25 * sin(world.time * 9.0) * sin(world.time * 2.3)
		var kf := maxf(world.reveal_at(fn.position, [0]) * 1.3, (2.5 - d) / 2.5 * 0.9 if d < 2.5 else 0.0) * flick
		frag.mat.set_shader_parameter("color", Vector3(1.7 * kf, 1.9 * kf, 2.3 * kf))
		fn.rotation.x += dt * 0.9
		fn.rotation.y += dt * 1.3
		fn.position.y = 0.7 + sin(world.time * 1.5) * 0.08
	# 結局演出：金色 = 城市亮起；白色 = 被吞噬
	if dawn != "":
		dawn_t -= dt
		if dawn_t <= 0.0:
			dawn_t = 0.12
			var cells := world.open_cells()
			var c: Vector2i = cells[randi() % cells.size()]
			world.add_pulse(Vector3(c.x * S, 0, c.y * S), 6, 3, 1.6 if dawn == "white" else 1.0, 0 if dawn == "white" else (1 if randf() < 0.7 else 0), 0.5)

	# 攝影機
	if state == "title":
		title_pulse_t -= dt
		if title_pulse_t <= 0.0:
			title_pulse_t = 1.5
			var cells := world.open_cells()
			var c: Vector2i = cells[randi() % cells.size()]
			world.add_pulse(Vector3(c.x * S, 0, c.y * S), 8, 2.8, 1.0, 0, 0.5)
		var a := world.time * 0.08
		var R := maxf(world.cols, world.rows) * S * 0.85
		camera.position = Vector3(world.center.x + cos(a) * R, R * 0.9, world.center.z + sin(a) * R)
		camera.look_at(world.center)
		world.player_pos = Vector3(9999, 0, 9999)
		listener.global_transform = Transform3D(camera.global_basis, world.center)
		Audio.listener_pos = world.center
	elif state == "dying" and killer:
		var kk := 1.0 - exp(-dt * 9.0)
		camera.position = camera.position.lerp(Vector3(killer.pos.x, 2.0, killer.pos.z + 3.4), kk)
		focus = focus.lerp(Vector3(killer.pos.x, 0.6, killer.pos.z), kk)
		camera.look_at(focus)
	else:
		var kk := 1.0 - exp(-dt * 4.0)
		camera.position = camera.position.lerp(Vector3(player_pos.x, 13, player_pos.z + 9), kk)
		focus = focus.lerp(player_pos, kk)
		camera.look_at(focus)
		world.player_pos = player_pos
		listener.global_transform = Transform3D(camera.global_basis, player_pos)
		Audio.listener_pos = player_pos
	if shake > 0.0:   # 鏡頭震動
		camera.position += Vector3(randf() - 0.5, randf() - 0.5, 0) * shake * 0.6
		shake = maxf(0.0, shake - dt * 2.2)

	# 危險程度 → 配樂；幽影 → 低語
	var danger := 0.0
	var shade_pos = null
	var shade_v := 0.0
	if state == "play" and intro_t <= 0.0:
		for g in guards:
			if g.type == "M" or g.dead or g.stun_t > 0.0:
				continue
			var gd := flat(g.pos, player_pos)
			if g.type == "S":
				if g.delay <= 0.0:
					var v := pow(maxf(0.0, 1.0 - gd / 7.0), 1.5)
					if v > shade_v:
						shade_v = v
						shade_pos = g.pos
					danger = maxf(danger, v * 0.9)
				continue
			danger = maxf(danger, maxf(0.3, 1.0 - gd / 16.0) if g.mode == "hunt" else maxf(0.0, 1.0 - gd / 7.0) * 0.7)
		update_fear(dt, danger)
	Audio.update(dt, maxf(danger, (fear / 100.0 if state == "play" else 0.0) * 0.8), shade_pos, shade_v)

	var fear_target := 1.0 if state == "dying" else (fear / 100.0 if state == "play" and intro_t <= 0.0 else 0.0)
	fear_fx += (fear_target - fear_fx) * minf(1.0, dt * 3.0)
	hit_flash = maxf(0.0, hit_flash - dt * 1.8)
	fx.set_shader_parameter("t", world.time)
	fx.set_shader_parameter("fear", fear_fx)
	fx.set_shader_parameter("hit", hit_flash)
	ui.set_bars(1.0 - cd / float(C.echoCooldown), fear / 100.0)
	world.upload()
