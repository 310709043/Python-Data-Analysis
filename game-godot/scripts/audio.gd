extends Node
## 音訊系統：音效、3D 定位音效、配樂、環境音。
## 匯流排：Master ← SFX（音效）、Music（配樂，按 M 開關）、Amb（環境音）
## Godot 會依照聲音和「聆聽者」的位置自動處理左右聲道與遠近音量。

const POOL_2D := 12
const POOL_3D := 24
const MOODS := {
	"calm": {"bells": [0, 3, 5, 7, 10]}, "tense": {"bells": [0, 1, 5, 7, 8]},
	"dark": {"bells": [0, 3, 6, 7, 10]}, "dread": {"bells": [0, 1, 6, 7, 11]},
}
const MUSIC_ROOT := 48   # 配樂音檔的基準主音（見 tools/render_audio.py）
const BELL_ROOT := 72
const HUM_HZ := 440.0

var streams := {}
var p2d: Array[AudioStreamPlayer] = []
var p3d: Array[AudioStreamPlayer3D] = []
var music_a: AudioStreamPlayer
var music_b: AudioStreamPlayer
var tension: AudioStreamPlayer
var wind: AudioStreamPlayer
var whisper: AudioStreamPlayer3D
var listener_pos := Vector3.ZERO

var mood_key := ""
var mood := "calm"
var root := 50
var horror := 0.0
var danger := 0.0
var next_bell := 2.0
var next_drip := 3.0
var next_wail := 8.0
var next_beat := 0.0
var t := 0.0


func _ready() -> void:
	_setup_buses()
	var dir := DirAccess.open("res://audio")
	if dir:
		for f in dir.get_files():
			var name := f.trim_suffix(".import")
			if name.ends_with(".ogg"):
				streams[name.trim_suffix(".ogg")] = load("res://audio/" + name)
	for i in POOL_2D:
		var p := AudioStreamPlayer.new()
		p.bus = "SFX"
		add_child(p)
		p2d.append(p)
	for i in POOL_3D:
		var p := AudioStreamPlayer3D.new()
		p.bus = "SFX"
		p.attenuation_model = AudioStreamPlayer3D.ATTENUATION_INVERSE_DISTANCE
		p.unit_size = 3.0
		add_child(p)
		p3d.append(p)
	music_a = _loop_player("Music")
	music_b = _loop_player("Music")
	tension = _loop_player("Music", "tension")
	wind = _loop_player("Amb", "wind")
	wind.volume_db = 0.0
	wind.play()
	tension.volume_db = -80.0
	tension.play()
	whisper = AudioStreamPlayer3D.new()
	whisper.bus = "SFX"
	whisper.stream = _looped("whisper")
	whisper.unit_size = 3.0
	whisper.max_distance = 9.0
	whisper.volume_db = -80.0
	add_child(whisper)
	whisper.play()
	set_music_on(bool(Save.p.music_on))


func _setup_buses() -> void:
	AudioServer.set_bus_volume_db(0, -4.0)
	var comp := AudioEffectCompressor.new()
	comp.threshold = -14.0
	comp.ratio = 4.0
	AudioServer.add_bus_effect(0, comp)
	for spec in [["SFX", -6.0, 0.18], ["Music", -6.0, 0.35], ["Amb", 0.0, 0.4]]:
		var i := AudioServer.bus_count
		AudioServer.add_bus(i)
		AudioServer.set_bus_name(i, spec[0])
		AudioServer.set_bus_send(i, "Master")
		AudioServer.set_bus_volume_db(i, spec[1])
		var rev := AudioEffectReverb.new()   # 地下空間的殘響
		rev.room_size = 0.85
		rev.damping = 0.45
		rev.wet = spec[2]
		rev.dry = 1.0
		AudioServer.add_bus_effect(i, rev)


func _looped(name: String) -> AudioStream:
	var s: AudioStream = streams.get(name)
	if s is AudioStreamOggVorbis:
		s = s.duplicate()
		s.loop = true
	return s


func _loop_player(bus: String, name := "") -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.bus = bus
	if name != "":
		p.stream = _looped(name)
	add_child(p)
	return p


## 一般音效（不分位置）
func play(name: String, vol := 1.0, pitch := 1.0) -> void:
	if not streams.has(name) or vol <= 0.002:
		return
	for p in p2d:
		if not p.playing:
			p.stream = streams[name]
			p.volume_db = linear_to_db(vol)
			p.pitch_scale = pitch
			p.play()
			return


## 3D 音效：從某個位置傳來，range 以外聽不到
func play_at(name: String, pos: Vector3, vol := 1.0, pitch := 1.0, range := 12.0) -> void:
	if not streams.has(name) or vol <= 0.002 or pos.distance_to(listener_pos) > range + 2.0:
		return
	var best: AudioStreamPlayer3D = null
	for p in p3d:
		if not p.playing:
			best = p
			break
	if best == null:
		return
	best.stream = streams[name]
	best.global_position = pos
	best.max_distance = range
	best.volume_db = linear_to_db(vol)
	best.pitch_scale = pitch
	best.play()


func semitones(n: float) -> float:
	return pow(2.0, n / 12.0)


## 換配樂：氣氛（calm / tense / dark / dread）+ 主音 + 恐怖程度
func set_mood(new_mood: String, new_root: int, new_horror: float) -> void:
	horror = new_horror
	var key := new_mood + str(new_root)
	if key == mood_key:
		return
	mood_key = key
	mood = new_mood
	root = new_root
	var incoming := music_b if music_a.playing and music_a.volume_db > -40.0 else music_a
	var outgoing := music_a if incoming == music_b else music_b
	incoming.stream = _looped("music_" + new_mood)
	incoming.pitch_scale = semitones(new_root - MUSIC_ROOT)
	incoming.volume_db = -40.0
	incoming.play()
	tension.pitch_scale = semitones(new_root - MUSIC_ROOT)
	var tw := create_tween().set_parallel(true)
	tw.tween_property(incoming, "volume_db", 0.0, 2.5)
	tw.tween_property(outgoing, "volume_db", -60.0, 2.5)


func set_music_on(on: bool) -> void:
	Save.p.music_on = on
	AudioServer.set_bus_mute(AudioServer.get_bus_index("Music"), not on)


func duck(sec: float) -> void:
	var i := AudioServer.get_bus_index("Music")
	var tw := create_tween()
	tw.tween_method(func(v): AudioServer.set_bus_volume_db(i, v), -6.0, -26.0, 0.3)
	tw.tween_method(func(v): AudioServer.set_bus_volume_db(i, v), -26.0, -6.0, sec)


## 每幀更新：危險程度 → 緊張層、心跳、鐘聲變少；恐怖章節偶爾傳來遠處的哭聲
func update(dt: float, new_danger: float, shade_pos: Variant, shade_v: float) -> void:
	t += dt
	danger += (new_danger - danger) * minf(1.0, dt * 1.5)
	tension.volume_db = linear_to_db(maxf(0.0001, danger * danger * 0.9 + horror * 0.1))
	if shade_pos != null:
		whisper.global_position = shade_pos
		whisper.volume_db = linear_to_db(maxf(0.0001, shade_v * 1.6))
	else:
		whisper.volume_db = -80.0
	if t > next_bell:
		next_bell = t + 2.5 + randf() * 5.0
		if randf() > danger:
			var n: int = root + 24 + MOODS[mood].bells.pick_random() + (12 if randf() < 0.3 else 0)
			_play_bus("bell", "Music", 1.0, semitones(n - BELL_ROOT))
	if t > next_drip:
		next_drip = t + 3.0 + randf() * 8.0
		var a := randf() * TAU
		play_at("drip_%d" % (randi() % 3), listener_pos + Vector3(cos(a), 0.5, sin(a)) * (3.0 + randf() * 5.0), 0.6 + randf() * 0.6, 0.8 + randf() * 0.4, 14.0)
	if horror > 0.0 and t > next_wail:
		next_wail = t + 10.0 + randf() * 28.0 * (1.3 - horror)
		var a := randf() * TAU
		play_at("wail_child" if randf() < 0.5 else "wail_adult", listener_pos + Vector3(cos(a), 1.0, sin(a)) * 9.0, 1.0, 0.85 + randf() * 0.3, 24.0)
	if danger > 0.2:
		if t > next_beat:
			next_beat = t + 60.0 / (60.0 + danger * 70.0)
			_play_bus("heartbeat", "Music", danger)
	else:
		next_beat = t


func _play_bus(name: String, bus: String, vol: float, pitch := 1.0) -> void:
	for p in p2d:
		if not p.playing:
			p.bus = bus
			p.stream = streams.get(name)
			p.volume_db = linear_to_db(maxf(vol, 0.0001))
			p.pitch_scale = pitch
			p.play()
			p.finished.connect(func(): p.bus = "SFX", CONNECT_ONE_SHOT)
			return


## 給測試用：輸出端的音量（Godot 沒有內建量測，這裡回報播放中的聲音數）
func active_voices() -> int:
	var n := 0
	for p in p2d:
		n += int(p.playing)
	for p in p3d:
		n += int(p.playing)
	return n
