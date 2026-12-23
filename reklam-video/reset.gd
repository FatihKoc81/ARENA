extends SceneTree
## Reklam videosu için kayıt (yalnız CI): oyunun kendi haritası, karakterleri ve savaşı. JOB, SEED, N, STRIDE, OUT
const MAP := "res://scenes/Main3D.tscn"
var out := ""
var stride := 1
var player: Node3D
var director: Node
var cam: Camera3D
var kare := 0
var oto := true
var molotofKare := -1
var cine: Callable
func e(k: String, d := "") -> String:
	return OS.get_environment(k) if OS.get_environment(k) != "" else d
func _initialize() -> void:
	call_deferred("_run")
func hedef(menzil := 40.0) -> Node3D:
	var best: Node3D = null
	var bd := menzil
	for x in get_nodes_in_group("enemies"):
		if is_instance_valid(x) and not bool(x.get("dead")):
			var d: float = x.global_position.distance_to(player.global_position)
			if d < bd:
				bd = d
				best = x
	return best
func oyna() -> void:
	# basit oyuncu: en yakın saldırgana döner, menzildeyse ateş eder, dibindeyse sopa vurur
	if not oto or player == null or bool(player.dead):
		return
	player.health = player.max_health
	player.shotgun_reserve = 24
	var h := hedef()
	for a in ["move_forward", "move_back", "move_left", "move_right"]:
		Input.action_release(a)
	if h == null:
		return
	var o := h.global_position - player.global_position
	var yaw := atan2(-o.x, -o.z)
	player.rotation.y = lerp_angle(player.rotation.y, yaw, 0.16)
	player.yaw = player.rotation.y
	var d := Vector2(o.x, o.z).length()
	var fark := absf(wrapf(yaw - player.rotation.y, -PI, PI))
	if kare == molotofKare:
		player.throw_molotov()
	elif d < float(e("SOPAM", "2.6")) and e("SOPA", "1") == "1":
		if player.bat_timer <= 0.0:
			player.use_bat()
	elif d < float(e("ATESM", "15")) and fark < 0.2:
		if player.shotgun_ammo <= 0:
			player.reload_shotgun()
		elif player.shotgun_timer <= 0.0:
			player.fire_shotgun()
			print("ATES %d" % kare)
func rec(n: int, ad: String) -> void:
	for i in n:
		var cek := i % stride == 0
		RenderingServer.render_loop_enabled = cek
		await process_frame
		kare += 1
		oyna()
		if cine.is_valid():
			cine.call(float(i) / 30.0)
		if cek:
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_jpg("%s/%s_%05d.jpg" % [out, ad, i / stride], 0.95)
func atla(n: int) -> void:
	RenderingServer.render_loop_enabled = false
	for i in n:
		await process_frame
		kare += 1
		oyna()
func hudGizle(gizle: bool) -> void:
	RenderingServer.viewport_set_disable_2d(root.get_viewport_rid(), gizle)
	if gizle:
		for l in root.find_children("*", "Label3D", true, false):
			(l as Label3D).visible = false
	for c in root.find_children("*", "CanvasLayer", true, false):
		(c as CanvasLayer).visible = not gizle
static func sm(x: float) -> float:
	x = clampf(x, 0.0, 1.0)
	return x * x * (3.0 - 2.0 * x)
func _run() -> void:
	out = e("OUT", "/tmp/out")
	if e("JOB") == "ses":
		await process_frame
		for s in ["shotgun", "pistol", "swing", "hit", "death", "reload", "siren", "horn", "explosion", "fire_burst", "fire", "heartbeat", "logo_hit", "wind", "radio", "glass"]:
			(root.get_node("Sfx").stream(s) as AudioStreamWAV).save_to_wav(out + "/rn_" + s + ".wav")
		quit(0)
		return
	stride = int(e("STRIDE", "1"))
	seed(int(e("SEED", "1")))
	var kf := ConfigFile.new()   # menüdeki karakter seçimi
	kf.set_value("player", "character", e("KARAKTER", "vanguard"))
	kf.save("user://settings.cfg")
	RenderingServer.render_loop_enabled = false
	Engine.set_meta("rn_anons_heard", true)
	change_scene_to_file(MAP)
	for i in 200:
		await process_frame
		if i > 12 and get_first_node_in_group("player") != null and get_first_node_in_group("director") != null:
			break
	root.msaa_3d = Viewport.MSAA_4X
	root.screen_space_aa = Viewport.SCREEN_SPACE_AA_FXAA
	player = get_first_node_in_group("player")
	director = get_first_node_in_group("director")
	if player == null or director == null:
		print("YOK oyuncu/yonetici")
		quit(1)
		return
	director.skip_intro()
	print("oyuncu ", player.global_position)
	var job := e("JOB")
	cam = Camera3D.new()
	cam.near = 0.1
	cam.far = 260.0
	current_scene.add_child(cam)
	var ort: Environment = (root.find_child("WorldEnvironment", true, false) as WorldEnvironment).environment
	ort.tonemap_exposure *= float(e("POZ", "1.35"))
	if job == "catisma":
		# cadde çatışması: maskeli çete, oyunun kendi saldırgan kodu ve silahlarıyla
		var one := Vector3(-1, 0, 0)
		var sag := Vector3(0, 0, -1)
		player.global_position = Vector3(-4, 0.2, 25.5)
		player.rotation.y = PI * 0.5
		player.yaw = PI * 0.5
		director.stage = 1
		director.wave = 1
		director.wave_active = true
		var yan := 1.0
		for a in root.find_children("*", "CharacterBody3D", true, false):
			if a != player and a.get("callsign") != null:
				a.global_position = Vector3(-2.2, 0.2, 25.5 + yan * 1.9)
				yan = -yan
				if e("TIM", "1") == "0":
					a.queue_free()
		var turler := e("TUR", "walker,runner,walker,brute,walker,runner,walker").split(",")
		var i := 0
		for t in turler:
			var x: Node3D = current_scene.get_node("EnemySpawner").spawn_one(t)
			if x:
				x.global_position = Vector3(-4 - float(e("UZAK", "9")) - float(i / 3) * 2.6 - float(i % 3) * 0.7, 0.1, 25.5 + [0.0, -1.7, 1.8][i % 3])
				x.hunting = true
				if e("CAN") != "":
					x.health = float(e("CAN"))
			i += 1
		var ark := OmniLight3D.new()
		ark.light_color = Color(1.0, 0.22, 0.12); ark.light_energy = 5.0; ark.omni_range = 16.0
		current_scene.add_child(ark)
		ark.global_position = Vector3(-17, 3.2, 25.5)
		var on := OmniLight3D.new()
		on.light_color = Color(0.62, 0.74, 1.0); on.light_energy = 1.5; on.omni_range = 9.0
		current_scene.add_child(on)
		on.global_position = Vector3(-2.2, 3.6, 22.8)
		await atla(int(e("ATLA", "6")))
		molotofKare = kare + int(e("MOLOTOF", "-99"))
		var tip := e("TIP", "omuz")
		if tip != "oyun":
			hudGizle(true)
			cam.make_current()
		cam.fov = float(e("FOV", "52"))
		cine = func(t: float) -> void:
			var p := player.global_position
			match tip:
				"omuz":
					cam.global_position = p - one * 2.5 + sag * 0.85 + Vector3.UP * 1.75
					cam.look_at(p + one * 8.0 + Vector3.UP * 0.95 - sag * 0.1, Vector3.UP)
				"yan":
					cam.global_position = p + sag * 4.6 + one * (1.6 + t * 0.2) + Vector3.UP * 1.0
					cam.look_at(p + one * 1.7 + Vector3.UP * 1.05, Vector3.UP)
				"karsi":
					on.light_energy = 3.2
					on.global_position = p + one * 2.6 - sag * 2.0 + Vector3.UP * 2.6
					cam.global_position = p + one * (4.1 - t * 0.35) + sag * 0.9 + Vector3.UP * 0.85
					cam.look_at(p + Vector3.UP * 1.3, Vector3.UP)
				"kasap":
					var h := hedef(60.0)
					if h:
						cam.global_position = h.global_position - one * -2.9 * -1.0 + sag * 0.7 + Vector3.UP * 0.95
						cam.look_at(h.global_position + Vector3.UP * 1.55, Vector3.UP)
		await rec(int(e("N", "150")), "catisma")
	elif job == "savas":
		# gerçek oyun kamerası; dalga başlatılır
		director.stage = 1
		director.wave = int(e("DALGA", "1")) - 1
		director.wave_break = 0.1
		await atla(int(e("ATLA", "150")))
		molotofKare = kare + int(e("MOLOTOF", "60"))
		hudGizle(e("HUD") != "1")
		await rec(int(e("N", "240")), "savas")
	elif job == "sinema":
		# aynı savaş, sinema kamerası oyuncunun önünden/yanından
		director.stage = 1
		director.wave = int(e("DALGA", "2")) - 1
		director.wave_break = 0.1
		await atla(int(e("ATLA", "210")))
		molotofKare = kare + int(e("MOLOTOF", "30"))
		hudGizle(true)
		cam.fov = 50.0
		cam.make_current()
		var tip := e("TIP", "on")
		cine = func(t: float) -> void:
			var b := player.global_transform.basis
			var p := player.global_position
			if tip == "on":
				cam.global_position = p - b.z * 3.4 + b.x * (1.6 - t * 0.35) + Vector3.UP * 0.9
				cam.look_at(p + Vector3.UP * 1.15, Vector3.UP)
			else:
				cam.global_position = p + b.x * 3.2 + b.z * 2.6 + Vector3.UP * 1.3
				cam.look_at(p - b.z * 4.0 + Vector3.UP * 1.0, Vector3.UP)
		await rec(int(e("N", "150")), "sinema")
	elif job == "cete":
		# maskeli çete caddede yürür (oyundaki model ve maskeler)
		oto = false
		hudGizle(true)
		director.queue_free()
		for x in get_nodes_in_group("enemies"):
			x.queue_free()
		player.visible = false
		var looks := [["raider_punk", 5, "bat"], ["raider_worker", 6, "pistol"], ["raider_casual", 2, "bat"], ["raider_punk_f", 5, "pistol"], ["boss_suit", 6, "shotgun"], ["raider_worker", 3, "bat"]]
		var ekip := []
		for i in looks.size():
			var h := (load("res://scenes/enemies/HumanRaider.tscn") as PackedScene).instantiate() as Node3D
			h.set("model", looks[i][0]); h.set("mask_style", looks[i][1]); h.set("weapon", looks[i][2])
			current_scene.add_child(h)
			ekip.append(h)
		var rim := OmniLight3D.new()
		rim.light_color = Color(1.0, 0.2, 0.12); rim.light_energy = 3.0; rim.omni_range = 9.0
		current_scene.add_child(rim)
		cam.make_current()
		cam.fov = 44.0
		cine = func(t: float) -> void:
			for i in ekip.size():
				var x := -19.0 - float(i / 3) * 1.7 - float(i % 3) * 0.45 + t * 1.6
				ekip[i].position = Vector3(x, 0, 24.5 + float(i % 3) * 1.05)
				ekip[i].rotation.y = -PI * 0.5
				ekip[i].locomotion(1.6, false)
			rim.position = Vector3(-22.5 + t * 1.6, 2.2, 25.0)
			cam.global_position = Vector3(-11.5 + t * 0.35, 0.6, 25.7)
			cam.look_at(Vector3(-19.0 + t * 1.6, 1.35, 25.5), Vector3.UP)
		await rec(int(e("N", "150")), "cete")
	elif job == "sehir":
		oto = false
		hudGizle(true)
		player.visible = false
		cam.make_current()
		cam.fov = 58.0
		var map := get_first_node_in_group("karakol_map")
		if e("SAFAK") == "1":
			director._apply_dawn()
			if e("TIP") == "bekci":
				player.visible = true
				player.global_position = Vector3(7.6, 0.1, 24.0)
				player.yaw = 0.55
				player.rotation.y = 0.55
		if e("ALARM") == "1" and map.has_method("set_alarm"):
			director.set_process(false)
			map.set_alarm(true)
		cine = func(t: float) -> void:
			var u := sm(t / 5.0)
			if e("TIP") == "bekci":
				cam.global_position = Vector3(12.2, 1.35, 30.5).lerp(Vector3(11.0, 1.5, 28.8), u)
				cam.look_at(Vector3(4.0, 3.1, 16.0), Vector3.UP)
			elif e("TIP", "vinc") == "vinc":
				cam.global_position = Vector3(30, 13, 36).lerp(Vector3(15, 2.2, 31), u)
				cam.look_at(Vector3(4, 4, 8).lerp(Vector3(0, 3.0, 14), u), Vector3.UP)
			else:
				cam.global_position = Vector3(-16, 10, -26).lerp(Vector3(-10, 7, -20), u)
				cam.look_at(Vector3(0, 2, 6), Vector3.UP)
		await rec(int(e("N", "150")), "sehir")
	print("BITTI")
	quit(0)
