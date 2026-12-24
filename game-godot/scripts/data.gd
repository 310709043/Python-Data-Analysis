extends Node
## 遊戲資料（地圖、故事、數值），從 data/game_data.json 讀取。
## 想改故事或數值，改 JSON 檔就好，不用動程式。

var config: Dictionary
var chapters: Array
var levels: Array
var story: Array
var choices: Array
var endings: Dictionary
var ending_order: Array
var diffs: Dictionary
var mutations: Array
var guard_types: Dictionary
var abyss_lines: Array

const CH_LABEL := ["第一章", "第二章", "第三章", "第四章", "第五章"]


func _ready() -> void:
	var txt := FileAccess.get_file_as_string("res://data/game_data.json")
	var d: Dictionary = JSON.parse_string(txt)
	config = d.config
	chapters = d.chapters
	levels = d.levels
	story = d.story
	choices = d.choices
	endings = d.endings
	ending_order = d.ending_order
	diffs = d.diffs
	mutations = d.mutations
	guard_types = d.guard_types
	abyss_lines = d.abyss_lines
	for i in levels.size():
		levels[i]["idx"] = i
	_setup_input()


func first_of(ch: int) -> int:
	for L in levels:
		if int(L.ch) == ch:
			return int(L.idx)
	return -1


func chapter_size(ch: int) -> int:
	return chapters[ch].get("_n", _count(ch))


func _count(ch: int) -> int:
	var n := 0
	for L in levels:
		if int(L.ch) == ch:
			n += 1
	chapters[ch]["_n"] = n
	return n


## 按鍵設定：鍵盤 + 手把（不需要在編輯器裡手動設定）
func _setup_input() -> void:
	var keys := {
		"move_up": [KEY_W, KEY_UP], "move_down": [KEY_S, KEY_DOWN],
		"move_left": [KEY_A, KEY_LEFT], "move_right": [KEY_D, KEY_RIGHT],
		"echo": [KEY_SPACE], "sneak": [KEY_SHIFT], "stone": [KEY_E], "scream": [KEY_Q],
		"restart": [KEY_R], "music": [KEY_M], "back": [KEY_ESCAPE], "confirm": [KEY_ENTER, KEY_KP_ENTER],
	}
	var pads := {
		"echo": JOY_BUTTON_A, "stone": JOY_BUTTON_X, "scream": JOY_BUTTON_Y,
		"sneak": JOY_BUTTON_LEFT_SHOULDER, "confirm": JOY_BUTTON_START, "back": JOY_BUTTON_BACK,
	}
	var axes := {"move_up": [JOY_AXIS_LEFT_Y, -1.0], "move_down": [JOY_AXIS_LEFT_Y, 1.0],
		"move_left": [JOY_AXIS_LEFT_X, -1.0], "move_right": [JOY_AXIS_LEFT_X, 1.0]}
	for action in keys:
		if not InputMap.has_action(action):
			InputMap.add_action(action, 0.3)
		for k in keys[action]:
			var e := InputEventKey.new()
			e.physical_keycode = k
			InputMap.action_add_event(action, e)
		if pads.has(action):
			var b := InputEventJoypadButton.new()
			b.button_index = pads[action]
			InputMap.action_add_event(action, b)
		if axes.has(action):
			var m := InputEventJoypadMotion.new()
			m.axis = axes[action][0]
			m.axis_value = axes[action][1]
			InputMap.action_add_event(action, m)
