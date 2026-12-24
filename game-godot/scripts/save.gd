extends Node
## 存檔：進度、殘響、徽記、抉擇、結局、深淵紀錄、難度、音樂開關。
## 存在玩家電腦的 user:// 資料夾（Windows 在 %APPDATA%\Godot\app_userdata\ECHO 回聲）。

const PATH := "user://echo_save.json"

var p := {}


func _ready() -> void:
	reset_defaults()
	if FileAccess.file_exists(PATH):
		var loaded = JSON.parse_string(FileAccess.get_file_as_string(PATH))
		if loaded is Dictionary:
			p.merge(loaded, true)


func reset_defaults() -> void:
	p = {"unlocked": 0, "best": {}, "frags": {}, "marks": {}, "choices": {}, "endings": {},
		"abyss_best": 0, "diff": "fear", "music_on": true}


func write() -> void:
	var f := FileAccess.open(PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(p))


func unlocked() -> int:
	return int(p.unlocked)


func has_frag(i: int) -> bool:
	return p.frags.has(str(i))


func count_frags() -> int:
	return p.frags.size()


func count_marks() -> int:
	var n := 0
	for k in p.marks:
		var m: Dictionary = p.marks[k]
		n += int(m.get("f", false)) + int(m.get("s", false)) + int(m.get("u", false))
	return n


func choice(i: int) -> String:
	return str(p.choices.get(str(i), ""))
