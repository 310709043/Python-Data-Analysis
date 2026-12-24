class_name GameUI
extends CanvasLayer
## 所有介面：主選單、HUD、關卡介紹、卡片（殘響 / 章節開場 / 結局）、抉擇、記憶庫、結局一覽、結算。
## 全部用程式建立，不需要在編輯器裡手動排版。

const C_TEXT := Color(0.87, 0.96, 1.0)
const C_CYAN := Color(0.5, 0.91, 1.0)
const C_GOLD := Color(1.0, 0.81, 0.42)
const C_RED := Color(1.0, 0.35, 0.42)
const C_PURPLE := Color(0.77, 0.61, 1.0)
const C_DIM := Color(0.87, 0.96, 1.0, 0.5)

var game: Node
var font: SystemFont
var _bundled: FontFile = null
var _fonts := {}
var _tweens := {}
var sel_ch := 0

var title: Control
var hud: Control
var intro: Control
var card: Control
var choice: Control
var archive: Control
var gallery: Control
var endscr: Control

var lv_lbl: Label
var frag_lbl: Label
var cr_lbl: Label
var st_lbl: RichTextLabel
var mut_lbl: Label
var msg_lbl: Label
var cd_fill: ColorRect
var fear_fill: ColorRect
var tabs_box: HBoxContainer
var levels_box: HFlowContainer
var abyss_btn: Button
var arch_btn: Button
var gal_btn: Button
var diff_box: HBoxContainer
var totals_lbl: Label
var cta_lbl: Label
var in_num: Label
var in_name: Label
var in_desc: Label
var c_tag: Label
var c_name: Label
var c_body: Label
var c_sign: Label
var ch_tag: Label
var ch_prompt: Label
var ch_opts: VBoxContainer
var arch_list: VBoxContainer
var gal_list: VBoxContainer
var e_title: Label
var e_stat: RichTextLabel
var e_cta: Label
var _msg_tween: Tween


func _ready() -> void:
	layer = 2
	font = SystemFont.new()
	font.font_names = PackedStringArray(["Noto Sans TC", "Noto Sans CJK TC", "Microsoft JhengHei", "PingFang TC",
		"Heiti TC", "WenQuanYi Zen Hei", "Noto Sans CJK JP", "sans-serif"])
	var th := Theme.new()
	th.default_font = font
	# 上架用：把開源中文字型（例如 Noto Sans TC）放在 fonts/main.ttf，就會優先使用，
	# 不再依賴玩家電腦有沒有安裝中文字型
	for f in ["res://fonts/main.ttf", "res://fonts/main.otf"]:
		if ResourceLoader.exists(f):
			var ff: FontFile = load(f)
			ff.fallbacks = [font]   # 字型裡沒有的字，再用系統字型補
			th.default_font = ff
			_bundled = ff
			break
	th.default_font_size = 16
	th.set_color("font_color", "Label", C_TEXT)
	var root := Control.new()
	_full(root)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.theme = th
	add_child(root)
	_build_hud(root)
	_build_title(root)
	_build_intro(root)
	_build_end(root)
	_build_card(root)
	_build_choice(root)
	archive = _build_list(root, "殘 響")
	arch_list = archive.get_meta("list")
	gallery = _build_list(root, "結 局")
	gal_list = gallery.get_meta("list")
	for c in [hud, intro, card, choice, archive, gallery, endscr]:
		c.visible = false


# ---------------- 小工具 ----------------
func _full(c: Control) -> void:
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)


func _font(spacing: int) -> Font:
	var base: Font = _bundled if _bundled else font
	if spacing == 0:
		return base
	if not _fonts.has(spacing):
		var fv := FontVariation.new()
		fv.base_font = base
		fv.spacing_glyph = spacing
		_fonts[spacing] = fv
	return _fonts[spacing]


func _label(text: String, size := 16, color := C_TEXT, spacing := 0, align := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := Label.new()
	l.text = text
	l.horizontal_alignment = align
	l.add_theme_font_override("font", _font(spacing))
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l


func _glow(l: Label, color: Color, size := 10) -> void:
	l.add_theme_color_override("font_outline_color", Color(color, 0.18))
	l.add_theme_constant_override("outline_size", size)


func _overlay(parent: Control, alpha: float) -> Array:
	var root := Control.new()
	_full(root)
	parent.add_child(root)
	var bg := ColorRect.new()
	bg.color = Color(0, 0, 0, alpha)
	_full(bg)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(bg)
	var cc := CenterContainer.new()
	_full(cc)
	cc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(cc)
	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cc.add_child(vb)
	return [root, vb]


func _style(border: Color, bg := Color(0, 0, 0, 0.35)) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.border_color = border
	s.set_border_width_all(1)
	s.content_margin_left = 14
	s.content_margin_right = 14
	s.content_margin_top = 8
	s.content_margin_bottom = 8
	return s


func _button(text: String, cb: Callable, border := Color(C_CYAN, 0.3), size := 13) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.add_theme_font_override("font", _font(3))
	b.add_theme_font_size_override("font_size", size)
	b.add_theme_color_override("font_color", C_TEXT)
	b.add_theme_color_override("font_disabled_color", Color(C_TEXT, 0.22))
	b.add_theme_stylebox_override("normal", _style(border))
	b.add_theme_stylebox_override("hover", _style(C_CYAN, Color(0.05, 0.15, 0.18, 0.6)))
	b.add_theme_stylebox_override("pressed", _style(C_CYAN))
	b.add_theme_stylebox_override("disabled", _style(Color(border, 0.1)))
	b.pressed.connect(cb)
	return b


func _clicks(c: Control, cb: Callable) -> void:
	c.gui_input.connect(func(e):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			cb.call())


func fade(c: Control, show: bool, sec := 0.6) -> void:
	if _tweens.has(c) and _tweens[c].is_valid():
		_tweens[c].kill()
	if show:
		c.visible = true
		var tw := create_tween()
		tw.tween_property(c, "modulate:a", 1.0, sec).from(0.0 if c.modulate.a > 0.99 else c.modulate.a)
		_tweens[c] = tw
	elif c.visible:
		var tw := create_tween()
		tw.tween_property(c, "modulate:a", 0.0, sec * 0.6)
		tw.tween_callback(func(): c.visible = false)
		_tweens[c] = tw


func hide_overlays() -> void:
	for c in [title, intro, card, choice, archive, gallery, endscr]:
		if c.visible:
			c.visible = false
			c.modulate.a = 0.0


# ---------------- HUD ----------------
func _build_hud(parent: Control) -> void:
	hud = Control.new()
	_full(hud)
	hud.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(hud)
	lv_lbl = _label("", 12, Color(C_TEXT, 0.75), 4, HORIZONTAL_ALIGNMENT_LEFT)
	lv_lbl.position = Vector2(30, 20)
	hud.add_child(lv_lbl)
	frag_lbl = _label("", 11, Color(C_TEXT, 0.55), 4, HORIZONTAL_ALIGNMENT_LEFT)
	frag_lbl.position = Vector2(30, 42)
	hud.add_child(frag_lbl)
	cr_lbl = _label("", 22, C_GOLD, 10, HORIZONTAL_ALIGNMENT_RIGHT)
	_glow(cr_lbl, C_GOLD, 8)
	cr_lbl.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	cr_lbl.offset_left = -300
	cr_lbl.offset_right = -30
	cr_lbl.offset_top = 14
	hud.add_child(cr_lbl)
	st_lbl = RichTextLabel.new()
	st_lbl.bbcode_enabled = true
	st_lbl.fit_content = true
	st_lbl.scroll_active = false
	st_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	st_lbl.add_theme_font_size_override("normal_font_size", 12)
	st_lbl.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_RIGHT)
	st_lbl.offset_left = -260
	st_lbl.offset_right = -30
	st_lbl.offset_top = -70
	st_lbl.offset_bottom = -24
	hud.add_child(st_lbl)
	mut_lbl = _label("", 11, C_PURPLE, 2, HORIZONTAL_ALIGNMENT_LEFT)
	mut_lbl.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT)
	mut_lbl.offset_left = 30
	mut_lbl.offset_top = -160
	mut_lbl.offset_bottom = -28
	mut_lbl.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
	hud.add_child(mut_lbl)
	msg_lbl = _label("", 14, C_TEXT, 6)
	msg_lbl.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	msg_lbl.offset_top = 115
	msg_lbl.modulate.a = 0.0
	hud.add_child(msg_lbl)
	var bc := VBoxContainer.new()
	bc.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
	bc.offset_left = -150
	bc.offset_right = 150
	bc.offset_top = -64
	bc.offset_bottom = -20
	bc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(bc)
	cd_fill = _bar(bc, C_CYAN)
	fear_fill = _bar(bc, C_RED)
	var hint := _label("SPACE 回聲 ・ SHIFT 潛行 ・ E 丟石頭 ・ Q 尖嘯 ・ R 重來 ・ M 音樂", 11, Color(C_TEXT, 0.5), 2)
	bc.add_child(hint)


func _bar(parent: Control, color: Color) -> ColorRect:
	var bg := ColorRect.new()
	bg.color = Color(color, 0.15)
	bg.custom_minimum_size = Vector2(300, 2)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(bg)
	var fill := ColorRect.new()
	fill.color = color
	fill.size = Vector2(300, 2)
	fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bg.add_child(fill)
	return fill


func set_bars(cd: float, fear: float) -> void:
	cd_fill.size.x = 300.0 * clampf(cd, 0.0, 1.0)
	fear_fill.size.x = 300.0 * clampf(fear, 0.0, 1.0)


func update_hud(info: Dictionary) -> void:
	lv_lbl.text = info.label
	frag_lbl.text = info.frag
	cr_lbl.text = info.crystals
	st_lbl.text = "[right]" + info.stones + "[/right]"
	mut_lbl.text = info.muts


func show_msg(text: String, color := C_TEXT) -> void:
	msg_lbl.text = text
	msg_lbl.add_theme_color_override("font_color", color)
	if _msg_tween and _msg_tween.is_valid():
		_msg_tween.kill()
	msg_lbl.modulate.a = 1.0
	_msg_tween = create_tween()
	_msg_tween.tween_interval(2.2)
	_msg_tween.tween_property(msg_lbl, "modulate:a", 0.0, 0.6)


func clear_msg() -> void:
	if _msg_tween and _msg_tween.is_valid():
		_msg_tween.kill()
	msg_lbl.modulate.a = 0.0


# ---------------- 主選單 ----------------
func _build_title(parent: Control) -> void:
	var o := _overlay(parent, 0.45)
	title = o[0]
	var vb: VBoxContainer = o[1]
	vb.add_theme_constant_override("separation", 10)
	_clicks(title, func(): game.continue_game())
	var logo := _label("ECHO", 96, Color.WHITE, 48)
	_glow(logo, C_CYAN, 18)
	vb.add_child(logo)
	vb.add_child(_label("在黑暗中，聲音是你唯一的眼睛", 16, Color(C_TEXT, 0.85), 6))
	vb.add_child(_label("WASD 移動　SPACE 回聲　SHIFT 潛行　E 丟石頭　Q 尖嘯　M 音樂　（支援手把）\n建議戴耳機：牠們的聲音，會從牠們所在的方向傳來", 12, Color(C_TEXT, 0.6), 2))
	tabs_box = HBoxContainer.new()
	tabs_box.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_child(tabs_box)
	levels_box = HFlowContainer.new()
	levels_box.alignment = FlowContainer.ALIGNMENT_CENTER
	levels_box.custom_minimum_size = Vector2(760, 0)
	levels_box.add_theme_constant_override("h_separation", 8)
	vb.add_child(levels_box)
	var meta := HBoxContainer.new()
	meta.alignment = BoxContainer.ALIGNMENT_CENTER
	meta.add_theme_constant_override("separation", 8)
	vb.add_child(meta)
	abyss_btn = _button("", func(): game.start_abyss(), Color(C_PURPLE, 0.45))
	abyss_btn.add_theme_color_override("font_color", C_PURPLE)
	arch_btn = _button("", open_archive)
	gal_btn = _button("", open_gallery)
	for b in [abyss_btn, arch_btn, gal_btn]:
		meta.add_child(b)
	diff_box = HBoxContainer.new()
	diff_box.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_child(diff_box)
	totals_lbl = _label("", 11, Color(C_TEXT, 0.45), 4)
	vb.add_child(totals_lbl)
	cta_lbl = _label("點 擊 開 始", 13, C_TEXT, 6)
	vb.add_child(cta_lbl)
	var tw := create_tween().set_loops()
	tw.tween_property(cta_lbl, "modulate:a", 0.25, 1.2)
	tw.tween_property(cta_lbl, "modulate:a", 1.0, 1.2)


func build_title() -> void:
	var unl := Save.unlocked()
	for c in tabs_box.get_children():
		c.queue_free()
	for c in levels_box.get_children():
		c.queue_free()
	for c in diff_box.get_children():
		c.queue_free()
	for ci in Data.chapters.size():
		var b := Button.new()
		b.text = "%s\n%s" % [Data.CH_LABEL[ci], Data.chapters[ci].name]
		b.flat = true
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_font_size_override("font_size", 11)
		b.add_theme_color_override("font_color", Color(C_TEXT, 1.0 if ci == sel_ch else 0.5))
		b.disabled = Data.first_of(ci) > unl
		b.pressed.connect(func():
			sel_ch = ci
			build_title())
		tabs_box.add_child(b)
	for L in Data.levels:
		if int(L.ch) != sel_ch:
			continue
		var idx: int = L.idx
		var mk: Dictionary = Save.p.marks.get(str(idx), {})
		var b := _button("", func(): game.start_level(idx, int(L.j) == 0))
		b.custom_minimum_size = Vector2(96, 78)
		b.disabled = idx > unl
		b.tooltip_text = "◈ 找到殘響　◆ 回聲次數達標　● 全程未被發現"
		var inner := VBoxContainer.new()
		inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_full(inner)
		inner.alignment = BoxContainer.ALIGNMENT_CENTER
		inner.add_theme_constant_override("separation", 0)
		inner.add_child(_label("%02d" % (int(L.j) + 1), 19))
		inner.add_child(_label(L.name, 12))
		var marks := RichTextLabel.new()
		marks.bbcode_enabled = true
		marks.fit_content = true
		marks.scroll_active = false
		marks.mouse_filter = Control.MOUSE_FILTER_IGNORE
		marks.add_theme_font_size_override("normal_font_size", 10)
		var parts: Array[String] = []
		for k in [["f", "◈"], ["s", "◆"], ["u", "●"]]:
			parts.append("[color=%s]%s[/color]" % ["#ffcf6b" if mk.get(k[0], false) else "#ffffff33", k[1]])
		marks.text = "[center]" + " ".join(parts) + "[/center]"
		inner.add_child(marks)
		if b.disabled:
			inner.modulate.a = 0.25
		b.add_child(inner)
		levels_box.add_child(b)
	abyss_btn.disabled = unl < Data.chapter_size(0)
	abyss_btn.text = "深 淵（通過第一章解鎖）" if abyss_btn.disabled else ("深 淵" + ("　最深 %d 層" % int(Save.p.abyss_best) if int(Save.p.abyss_best) > 0 else ""))
	arch_btn.text = "殘 響　%d / %d" % [Save.count_frags(), Data.story.size()]
	var got := 0
	for k in Data.ending_order:
		got += int(Save.p.endings.has(k))
	gal_btn.text = "結 局　%d / %d" % [got, Data.ending_order.size()]
	totals_lbl.text = "徽記 %d / %d" % [Save.count_marks(), Data.levels.size() * 3]
	diff_box.add_child(_label("難度", 11, Color(C_TEXT, 0.5), 4))
	for k in Data.diffs:
		var D: Dictionary = Data.diffs[k]
		var b := Button.new()
		b.text = D.name
		b.flat = true
		b.focus_mode = Control.FOCUS_NONE
		b.tooltip_text = D.desc
		b.add_theme_font_size_override("font_size", 12)
		b.add_theme_color_override("font_color", C_RED if Save.p.diff == k else Color(C_TEXT, 0.45))
		b.pressed.connect(func():
			Save.p.diff = k
			Save.write()
			build_title())
		diff_box.add_child(b)
	var next := mini(unl, Data.levels.size() - 1)
	cta_lbl.text = ("點 擊 繼 續 ・ " + game.level_label(Data.levels[next])) if unl > 0 else "點 擊 開 始"


func show_title() -> void:
	hide_overlays()
	fade(hud, false)
	build_title()
	fade(title, true, 0.9)


# ---------------- 關卡介紹 ----------------
func _build_intro(parent: Control) -> void:
	var o := _overlay(parent, 0.55)
	intro = o[0]
	intro.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var vb: VBoxContainer = o[1]
	vb.add_theme_constant_override("separation", 14)
	in_num = _label("", 13, Color(C_TEXT, 0.6), 10)
	in_name = _label("", 56, Color.WHITE, 24)
	_glow(in_name, C_CYAN, 14)
	in_desc = _label("", 15, C_TEXT, 3)
	vb.add_child(in_num)
	vb.add_child(in_name)
	vb.add_child(in_desc)
	vb.add_child(_label("按任意鍵開始", 11, Color(C_TEXT, 0.45), 6))


func show_intro(num: String, name: String, desc: String) -> void:
	in_num.text = num
	in_name.text = name
	in_desc.text = desc
	fade(intro, true, 0.8)


# ---------------- 卡片 ----------------
func _paper(parent: Control, alpha: float, clicks: Callable) -> Array:
	var o := _overlay(parent, alpha)
	var vb: VBoxContainer = o[1]
	vb.custom_minimum_size = Vector2(600, 0)
	vb.add_theme_constant_override("separation", 12)
	if clicks.is_valid():
		_clicks(o[0], clicks)
	return o


func _build_card(parent: Control) -> void:
	var o := _paper(parent, 0.84, func(): game.close_card())
	card = o[0]
	var vb: VBoxContainer = o[1]
	c_tag = _label("", 12, Color(C_TEXT, 0.6), 8, HORIZONTAL_ALIGNMENT_LEFT)
	c_name = _label("", 26, Color.WHITE, 10, HORIZONTAL_ALIGNMENT_LEFT)
	_glow(c_name, C_CYAN, 10)
	c_body = _label("", 16, C_TEXT, 2, HORIZONTAL_ALIGNMENT_LEFT)
	c_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	c_body.add_theme_constant_override("line_spacing", 10)
	c_sign = _label("", 13, Color(C_GOLD, 0.85), 4, HORIZONTAL_ALIGNMENT_RIGHT)
	for c in [c_tag, c_name, c_body, c_sign]:
		vb.add_child(c)
	vb.add_child(_label("按 任 意 鍵 繼 續", 11, Color(C_TEXT, 0.45), 6))


func show_card(tag: String, name: String, body: String, sign: String) -> void:
	c_tag.text = tag
	c_name.text = name
	c_body.text = body
	c_sign.text = sign
	fade(endscr, false, 0.3)
	fade(choice, false, 0.3)
	fade(card, true, 0.8)


func hide_card() -> void:
	fade(card, false)


# ---------------- 抉擇 ----------------
func _build_choice(parent: Control) -> void:
	var o := _paper(parent, 0.88, Callable())
	choice = o[0]
	var vb: VBoxContainer = o[1]
	ch_tag = _label("", 12, Color(C_TEXT, 0.6), 8, HORIZONTAL_ALIGNMENT_LEFT)
	ch_prompt = _label("", 16, C_TEXT, 2, HORIZONTAL_ALIGNMENT_LEFT)
	ch_prompt.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ch_prompt.add_theme_constant_override("line_spacing", 10)
	ch_opts = VBoxContainer.new()
	ch_opts.add_theme_constant_override("separation", 10)
	for c in [ch_tag, ch_prompt, ch_opts]:
		vb.add_child(c)


func show_choice(tag: String, prompt: String, options: Array) -> void:
	ch_tag.text = tag
	ch_prompt.text = prompt
	for c in ch_opts.get_children():
		c.queue_free()
	for i in options.size():
		var o: Dictionary = options[i]
		var text := "%d．%s" % [i + 1, o.label]
		if str(o.get("note", "")) != "":
			text += "\n      " + str(o.note)
		var b := _button(text, func(): game.pick_choice(i), Color(C_CYAN, 0.3), 15)
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		ch_opts.add_child(b)
	fade(endscr, false, 0.3)
	fade(card, false, 0.3)
	fade(hud, false, 0.3)
	fade(choice, true, 0.6)


func hide_choice() -> void:
	fade(choice, false, 0.4)


# ---------------- 記憶庫 / 結局一覽 ----------------
func _build_list(parent: Control, heading: String) -> Control:
	var root := Control.new()
	_full(root)
	parent.add_child(root)
	var bg := ColorRect.new()
	bg.color = Color(0.02, 0.04, 0.06, 0.97)
	_full(bg)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(bg)
	var cc := CenterContainer.new()
	_full(cc)
	cc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(cc)
	var vb := VBoxContainer.new()
	vb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	cc.add_child(vb)
	var h := _label(heading, 26, Color.WHITE, 12)
	_glow(h, C_CYAN, 10)
	vb.add_child(h)
	var sc := ScrollContainer.new()
	sc.custom_minimum_size = Vector2(620, 520)
	sc.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	vb.add_child(sc)
	var list := VBoxContainer.new()
	list.custom_minimum_size = Vector2(600, 0)
	list.add_theme_constant_override("separation", 22)
	sc.add_child(list)
	vb.add_child(_label("點 擊 或 按 ESC 關 閉", 11, Color(C_TEXT, 0.45), 6))
	_clicks(root, func(): fade(root, false, 0.3))
	root.set_meta("list", list)
	return root


func _entry(list: VBoxContainer, tag: String, name: String, body: String, sign: String, locked: bool) -> void:
	var e := VBoxContainer.new()
	e.mouse_filter = Control.MOUSE_FILTER_IGNORE
	e.add_child(_label(tag, 11, Color(C_TEXT, 0.55), 6, HORIZONTAL_ALIGNMENT_LEFT))
	e.add_child(_label(name, 18, Color.WHITE, 6, HORIZONTAL_ALIGNMENT_LEFT))
	var b := _label(body, 14, C_TEXT, 1, HORIZONTAL_ALIGNMENT_LEFT)
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.custom_minimum_size = Vector2(590, 0)
	b.add_theme_constant_override("line_spacing", 6)
	e.add_child(b)
	if sign != "":
		e.add_child(_label(sign, 12, Color(C_GOLD, 0.85), 3, HORIZONTAL_ALIGNMENT_RIGHT))
	if locked:
		e.modulate.a = 0.35
	list.add_child(e)


func open_archive() -> void:
	for c in arch_list.get_children():
		c.queue_free()
	for i in Data.story.size():
		var L: Dictionary = Data.levels[i]
		var st: Dictionary = Data.story[i]
		var where := "%s · %02d %s" % [Data.CH_LABEL[int(L.ch)], int(L.j) + 1, L.name if i <= Save.unlocked() else "？？？"]
		if Save.has_frag(i):
			_entry(arch_list, where, st.title, st.text, st.sign, false)
		else:
			_entry(arch_list, where, "？？？", "藏在這一關的某個角落。只有回聲照得到它。", "", true)
	fade(archive, true, 0.5)


func open_gallery() -> void:
	for c in gal_list.get_children():
		c.queue_free()
	for i in Data.ending_order.size():
		var k: String = Data.ending_order[i]
		var E: Dictionary = Data.endings[k]
		if Save.p.endings.has(k):
			_entry(gal_list, "結局 %d" % (i + 1), E.title, E.text, "", false)
		else:
			_entry(gal_list, "結局 %d" % (i + 1), "？？？", "提示：" + str(E.hint), "", true)
	fade(gallery, true, 0.5)


func panels_open() -> bool:
	return archive.visible or gallery.visible


func close_panels() -> void:
	fade(archive, false, 0.3)
	fade(gallery, false, 0.3)


# ---------------- 結算 ----------------
func _build_end(parent: Control) -> void:
	var o := _overlay(parent, 0.8)
	endscr = o[0]
	_clicks(endscr, func(): game.end_click())
	var vb: VBoxContainer = o[1]
	vb.add_theme_constant_override("separation", 18)
	e_title = _label("", 64, Color.WHITE, 20)
	vb.add_child(e_title)
	e_stat = RichTextLabel.new()
	e_stat.bbcode_enabled = true
	e_stat.fit_content = true
	e_stat.scroll_active = false
	e_stat.custom_minimum_size = Vector2(700, 0)
	e_stat.mouse_filter = Control.MOUSE_FILTER_IGNORE
	e_stat.add_theme_font_size_override("normal_font_size", 16)
	e_stat.add_theme_constant_override("line_separation", 10)
	vb.add_child(e_stat)
	e_cta = _label("", 13, C_TEXT, 6)
	vb.add_child(e_cta)


func show_end(title_text: String, stat_bbcode: String, cta: String, lost: bool) -> void:
	e_title.text = title_text
	_glow(e_title, C_RED if lost else C_CYAN, 18)
	e_stat.text = "[center]" + stat_bbcode + "[/center]"
	e_cta.text = cta
	fade(hud, false, 0.3)
	fade(endscr, true, 0.9)
