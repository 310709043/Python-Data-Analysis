class_name World
extends Node3D
## 關卡的靜態場景（牆、邊線、地板、碎玻璃、塵埃）與聲波系統。
## 所有網格直接用世界座標合併成少數幾個物件，畫面再大也只要幾次繪製呼叫。

const S := 2.0
const WALL_H := 2.2
const MAXP := 32

var map: PackedStringArray
var rows := 0
var cols := 0
var center := Vector3.ZERO

var pulses: Array = []          # 每個聲波：{x,y,z,t0,speed,life,strength,type,big}
var time := 0.0
var player_pos := Vector3(9999, 0, 9999)
var tint := Vector4(1, 1, 1, 0)
var breath := 0.0

var _img: Image
var _tex: ImageTexture
var _mats: Array[ShaderMaterial] = []
var _surface_shader: Shader = preload("res://shaders/surface.gdshader")
var _dust_shader: Shader = preload("res://shaders/dust.gdshader")
var _root: Node3D


func _ready() -> void:
	_img = Image.create(MAXP, 2, false, Image.FORMAT_RGBAF)
	_tex = ImageTexture.create_from_image(_img)


func is_wall(c: int, r: int) -> bool:
	return r < 0 or r >= rows or c < 0 or c >= cols or map[r][c] == "#"


func cell_of(p: Vector3) -> Vector2i:
	return Vector2i(roundi(p.x / S), roundi(p.z / S))


func find_all(ch: String) -> Array[Vector2i]:
	var out: Array[Vector2i] = []
	for r in rows:
		for c in cols:
			if map[r][c] == ch:
				out.append(Vector2i(c, r))
	return out


func open_cells() -> Array[Vector2i]:
	var out: Array[Vector2i] = []
	for r in rows:
		for c in cols:
			if map[r][c] != "#":
				out.append(Vector2i(c, r))
	return out


## 建立關卡：map 是字串陣列，look = {tint:[r,g,b,amt], breath}
func build(new_map: PackedStringArray, look: Dictionary) -> void:
	map = new_map
	rows = map.size()
	cols = map[0].length()
	center = Vector3((cols - 1) * S / 2.0, 0, (rows - 1) * S / 2.0)
	var t: Array = look.tint
	tint = Vector4(t[0], t[1], t[2], t[3] if t.size() > 3 else 0.0)
	breath = float(look.breath)
	pulses.clear()
	if _root:
		_root.queue_free()
	_root = Node3D.new()
	add_child(_root)
	_mats.clear()

	var walls := SurfaceTool.new()
	walls.begin(Mesh.PRIMITIVE_TRIANGLES)
	var lines := SurfaceTool.new()
	lines.begin(Mesh.PRIMITIVE_LINES)
	var glass := SurfaceTool.new()
	glass.begin(Mesh.PRIMITIVE_TRIANGLES)
	var has_glass := false
	for r in rows:
		for c in cols:
			var ch := map[r][c]
			if ch == "#":
				_add_box(walls, lines, c, r)
			elif ch == "~":
				var h := S * 0.48
				_quad(glass, Vector3(c * S - h, 0.03, r * S - h), Vector3(c * S + h, 0.03, r * S - h),
					Vector3(c * S + h, 0.03, r * S + h), Vector3(c * S - h, 0.03, r * S + h))
				has_glass = true
	_add_mesh(walls.commit(), 0.3, 2)
	_add_mesh(lines.commit(), 2.2, 0)
	if has_glass:
		_add_mesh(glass.commit(), 1.6, 3)

	# 地板（細分成格子，牆壁呼吸時地板也會微微起伏）
	var floor_st := SurfaceTool.new()
	floor_st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for r in rows:
		for c in cols:
			var x0 := c * S - 1.0
			var z0 := r * S - 1.0
			_quad(floor_st, Vector3(x0, 0, z0), Vector3(x0 + S, 0, z0), Vector3(x0 + S, 0, z0 + S), Vector3(x0, 0, z0 + S))
	_add_mesh(floor_st.commit(), 0.7, 1)

	# 漂浮塵埃
	var dust := SurfaceTool.new()
	dust.begin(Mesh.PRIMITIVE_POINTS)
	for i in cols * rows * 4:
		dust.add_vertex(Vector3(randf() * cols * S - 1.0, 0.2 + randf() * 2.6, randf() * rows * S - 1.0))
	var dm := ShaderMaterial.new()
	dm.shader = _dust_shader
	_mats.append(dm)
	var di := MeshInstance3D.new()
	di.mesh = dust.commit()
	di.material_override = dm
	di.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_root.add_child(di)
	upload()


func _add_box(walls: SurfaceTool, lines: SurfaceTool, c: int, r: int) -> void:
	var x0 := c * S - 1.0
	var x1 := c * S + 1.0
	var z0 := r * S - 1.0
	var z1 := r * S + 1.0
	var y1 := WALL_H
	# 只建立朝向空地的面（相鄰兩面牆之間看不見的面不畫，省效能）
	_quad(walls, Vector3(x0, y1, z0), Vector3(x1, y1, z0), Vector3(x1, y1, z1), Vector3(x0, y1, z1))
	if not is_wall(c, r - 1):
		_quad(walls, Vector3(x0, 0, z0), Vector3(x1, 0, z0), Vector3(x1, y1, z0), Vector3(x0, y1, z0))
	if not is_wall(c, r + 1):
		_quad(walls, Vector3(x0, 0, z1), Vector3(x1, 0, z1), Vector3(x1, y1, z1), Vector3(x0, y1, z1))
	if not is_wall(c - 1, r):
		_quad(walls, Vector3(x0, 0, z0), Vector3(x0, 0, z1), Vector3(x0, y1, z1), Vector3(x0, y1, z0))
	if not is_wall(c + 1, r):
		_quad(walls, Vector3(x1, 0, z0), Vector3(x1, 0, z1), Vector3(x1, y1, z1), Vector3(x1, y1, z0))
	# 12 條邊
	var p := [Vector3(x0, 0, z0), Vector3(x1, 0, z0), Vector3(x1, 0, z1), Vector3(x0, 0, z1)]
	for i in 4:
		var a: Vector3 = p[i]
		var b: Vector3 = p[(i + 1) % 4]
		for seg in [[a, b], [a + Vector3(0, y1, 0), b + Vector3(0, y1, 0)], [a, a + Vector3(0, y1, 0)]]:
			lines.add_vertex(seg[0])
			lines.add_vertex(seg[1])


func _quad(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, d: Vector3) -> void:
	for v in [a, b, c, a, c, d]:
		st.add_vertex(v)


func _add_mesh(mesh: Mesh, base: float, mode: int) -> void:
	var m := ShaderMaterial.new()
	m.shader = _surface_shader
	m.set_shader_parameter("base", base)
	m.set_shader_parameter("mode", mode)
	_mats.append(m)
	var mi := MeshInstance3D.new()
	mi.mesh = mesh
	mi.material_override = m
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.extra_cull_margin = 2.0
	_root.add_child(mi)


# ---------------- 聲波 ----------------
func add_pulse(p: Vector3, speed: float, life: float, strength: float, type: int, y := 0.4, big := false) -> Dictionary:
	var q := {"x": p.x, "y": y, "z": p.z, "t0": time, "speed": speed, "life": life, "strength": strength, "type": type, "big": big}
	pulses.append(q)
	return q


## 把最新的聲波寫進貼圖，交給著色器（玩家的回聲永遠優先）
func upload() -> void:
	pulses = pulses.filter(func(q): return time - q.t0 < q.life)
	var big := pulses.filter(func(q): return q.big)
	big = big.slice(maxi(0, big.size() - 4))
	var rest := pulses.filter(func(q): return not q.big)
	rest = rest.slice(maxi(0, rest.size() - (MAXP - big.size())))
	var list := big + rest
	for i in MAXP:
		if i < list.size():
			var q: Dictionary = list[i]
			_img.set_pixel(i, 0, Color(q.x, q.y, q.z, q.t0))
			_img.set_pixel(i, 1, Color(q.speed, q.life, q.strength, q.type))
		else:
			_img.set_pixel(i, 0, Color(0, 0, 0, -999.0))
			_img.set_pixel(i, 1, Color(1, 1, 0, 0))
	_tex.update(_img)
	for m in _mats:
		m.set_shader_parameter("pulse_data", _tex)
		m.set_shader_parameter("game_time", time)
		m.set_shader_parameter("player_pos", player_pos)
		m.set_shader_parameter("tint", tint)
		m.set_shader_parameter("breath", breath)


## 跟著色器同一套公式：某個位置目前被某些顏色的聲波照得多亮
func reveal_at(p: Vector3, types: Array) -> float:
	var s := 0.0
	for q in pulses:
		if not types.has(int(q.type)):
			continue
		var age: float = time - q.t0
		if age < 0.0 or age > q.life:
			continue
		var r: float = age * q.speed
		var d := Vector2(p.x - q.x, p.z - q.z).length()
		var f: float = 1.0 - age / q.life
		f *= f
		var trail := exp(-(r - d) * 0.5) * 0.22 if d < r else 0.0
		s += (exp(-pow((d - r) / 0.3, 2.0)) * 1.5 + trail) * f * q.strength
	return minf(s, 1.5)
