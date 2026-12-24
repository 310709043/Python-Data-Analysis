class_name MapGen
extends RefCounted
## 地圖生成（深淵模式用）：迷宮 + 房間 + 迴圈，並驗證每個目標都走得到。
## 主線 26 關的地圖已經預先生成好放在 game_data.json，所以主線永遠和網頁版一致。

const DIRS := [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]


static func generate(g: Dictionary) -> PackedStringArray:
	for attempt in 100:
		var rng := RandomNumberGenerator.new()
		rng.seed = int(g.seed) * 9973 + attempt * 7919 + 1
		var m := _try(g, rng, attempt < 60)
		if not m.is_empty():
			return m
	push_error("地圖生成失敗：seed %s" % g.seed)
	return PackedStringArray()


static func _try(g: Dictionary, rng: RandomNumberGenerator, strict: bool) -> PackedStringArray:
	var W: int = g.w
	var H: int = g.h
	var grid: Array = []
	for r in H:
		var row: Array = []
		row.resize(W)
		row.fill("#")
		grid.append(row)
	# 1) 迷宮（深度優先挖掘）
	var stack: Array[Vector2i] = [Vector2i(1, 1)]
	grid[1][1] = "."
	while stack.size():
		var cur: Vector2i = stack.back()
		var nb: Array = []
		for d in DIRS:
			var n: Vector2i = cur + d * 2
			if n.x > 0 and n.y > 0 and n.x < W - 1 and n.y < H - 1 and grid[n.y][n.x] == "#":
				nb.append(d)
		if nb.is_empty():
			stack.pop_back()
			continue
		var d: Vector2i = nb[rng.randi_range(0, nb.size() - 1)]
		grid[cur.y + d.y][cur.x + d.x] = "."
		grid[cur.y + d.y * 2][cur.x + d.x * 2] = "."
		stack.append(cur + d * 2)
	# 2) 房間
	for k in int(g.get("rooms", 2)):
		var c0 := 1 + 2 * rng.randi_range(0, (W - 5) / 2)
		var r0 := 1 + 2 * rng.randi_range(0, (H - 5) / 2)
		for r in range(r0, mini(r0 + 3, H - 1)):
			for c in range(c0, mini(c0 + 3, W - 1)):
				grid[r][c] = "."
	# 3) 迴圈
	var walls: Array[Vector2i] = []
	for r in range(1, H - 1):
		for c in range(1, W - 1):
			if grid[r][c] == "#" and (r % 2) != (c % 2):
				walls.append(Vector2i(c, r))
	for k in int(walls.size() * float(g.get("loops", 0.1))):
		var w: Vector2i = walls[rng.randi_range(0, walls.size() - 1)]
		grid[w.y][w.x] = "."

	var open: Array[Vector2i] = []
	for r in range(1, H - 1):
		for c in range(1, W - 1):
			if grid[r][c] == ".":
				open.append(Vector2i(c, r))
	var P := Vector2i(1, 1)
	var dist := _bfs(grid, P, {})
	var max_d := 0
	for v in dist.values():
		max_d = maxi(max_d, v)
	var E := P
	for x in open:
		if dist.get(x, -1) == max_d:
			E = x
			break
	var used := {P: true, E: true}
	var dead: Array[Vector2i] = []
	for x in open:
		if _deg(grid, x) == 1:
			dead.append(x)
	_shuffle(dead, rng)
	var any: Array[Vector2i] = []
	any.assign(open)
	_shuffle(any, rng)
	var both: Array[Vector2i] = []
	both.assign(dead)
	both.append_array(any)

	var placed_c := _take(both, int(g.get("crystals", 3)), 5, 4, [], dist, used)
	if placed_c.is_empty():
		return PackedStringArray()
	var placed_f: Array[Vector2i] = []
	if g.get("frag", true):
		placed_f = _take(both, 1, 6, 2, placed_c, dist, used)
		if placed_f.is_empty():
			return PackedStringArray()
	var placed_m: Array[Vector2i] = []
	if int(g.get("M", 0)) > 0:
		placed_m = _take(both, int(g.M), 5, 3, placed_c, dist, used)
		if placed_m.is_empty():
			return PackedStringArray()
	var guards: Array = []   # [Vector2i, type]
	var guard_cells: Array[Vector2i] = []
	var min_g := mini(9, int(max_d * 0.35))
	for t in ["L", "G", "H", "T", "W", "S"]:
		var n := int(g.get(t, 0))
		if n == 0:
			continue
		var cands: Array[Vector2i] = []
		if t == "L":
			for x in any:
				if _deg(grid, x) >= 3:
					cands.append(x)
		else:
			cands = any
		var got := _take(cands, n, int(max_d * 0.55) if t == "S" else min_g, 3, guard_cells, dist, used)
		if got.is_empty():
			return PackedStringArray()
		for x in got:
			guards.append([x, t])
			guard_cells.append(x)
	# 碎玻璃
	var glass_n := int(open.size() * float(g.get("glass", 0.0)))
	var gl := 0
	for x in any:
		if gl >= glass_n:
			break
		if used.has(x) or dist.get(x, 0) < 3:
			continue
		grid[x.y][x.x] = "~"
		used[x] = true
		gl += 1
	# 驗證：不動的危險（盲聽者、擬聲者、蟲群）與哨兵的巡邏走廊（嚴格模式）不能是必經之路
	var blocked := {}
	for x in placed_m:
		blocked[x] = true
	for gd in guards:
		if gd[1] == "L" or gd[1] == "W":
			blocked[gd[0]] = true
		elif gd[1] == "T" and strict:
			for x in _line(grid, gd[0]):
				blocked[x] = true
	var reach := _bfs(grid, P, blocked)
	for x in placed_c + placed_f + [E]:
		if not reach.has(x):
			return PackedStringArray()
	grid[P.y][P.x] = "P"
	grid[E.y][E.x] = "E"
	for x in placed_c:
		grid[x.y][x.x] = "C"
	for x in placed_f:
		grid[x.y][x.x] = "F"
	for x in placed_m:
		grid[x.y][x.x] = "M"
	for gd in guards:
		grid[gd[0].y][gd[0].x] = gd[1]
	var out := PackedStringArray()
	for row in grid:
		out.append("".join(row))
	return out


static func _bfs(grid: Array, s: Vector2i, blocked: Dictionary) -> Dictionary:
	var d := {s: 0}
	var q: Array[Vector2i] = [s]
	var i := 0
	while i < q.size():
		var cur := q[i]
		i += 1
		for dir in DIRS:
			var n: Vector2i = cur + dir
			if grid[n.y][n.x] == "#" or d.has(n) or blocked.has(n):
				continue
			d[n] = d[cur] + 1
			q.append(n)
	return d


static func _deg(grid: Array, x: Vector2i) -> int:
	var n := 0
	for d in DIRS:
		if grid[x.y + d.y][x.x + d.x] != "#":
			n += 1
	return n


static func _line(grid: Array, x: Vector2i) -> Array[Vector2i]:
	var best: Array[Vector2i] = []
	for d in [Vector2i(1, 0), Vector2i(0, 1)]:
		var cells: Array[Vector2i] = [x]
		var k := 1
		while grid[x.y - d.y * k][x.x - d.x * k] != "#":
			cells.append(x - d * k)
			k += 1
		k = 1
		while grid[x.y + d.y * k][x.x + d.x * k] != "#":
			cells.append(x + d * k)
			k += 1
		if cells.size() > best.size():
			best = cells
	return best


static func _take(cands: Array[Vector2i], n: int, min_d: int, spacing: int, others: Array, dist: Dictionary, used: Dictionary) -> Array[Vector2i]:
	var out: Array[Vector2i] = []
	for x in cands:
		if out.size() >= n:
			break
		var d: int = dist.get(x, -1)
		if used.has(x) or d < min_d:
			continue
		var ok := true
		for y in out + others:
			if absi(x.x - y.x) + absi(x.y - y.y) < spacing:
				ok = false
				break
		if ok:
			out.append(x)
			used[x] = true
	if out.size() == n:
		return out
	return []


static func _shuffle(a: Array, rng: RandomNumberGenerator) -> void:
	for i in range(a.size() - 1, 0, -1):
		var j := rng.randi_range(0, i)
		var tmp = a[i]
		a[i] = a[j]
		a[j] = tmp
