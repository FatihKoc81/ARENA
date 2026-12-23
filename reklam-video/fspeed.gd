extends SceneTree
## Reklam videosu için kayıt (yalnız CI). JOB=tanitim|takip|kamera|drift ; ARAC, PIST, TOD, HAVA, MODE, ATLA, N, STRIDE, OUT
var out := ""
var stride := 1
var race: Node
var kare := 0
var cine: Callable
var nitro_a := -1
var nitro_b := -1
func e(k: String, d := "") -> String:
	return OS.get_environment(k) if OS.get_environment(k) != "" else d
func _initialize() -> void:
	call_deferred("_run")
func adim() -> void:
	kare += 1
	if race and race.player and nitro_a >= 0:
		Engine.set_meta("rk_nitro", kare >= nitro_a and kare <= nitro_b)
func rec(n: int, ad: String) -> void:
	for i in n:
		var cek := i % stride == 0
		RenderingServer.render_loop_enabled = cek
		await process_frame
		adim()
		if cine.is_valid():
			cine.call(float(i) / 30.0)
		if cek:
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_jpg("%s/%s_%05d.jpg" % [out, ad, i / stride], 0.95)
			var p = race.player
			print("KARE %s %d %s hiz=%.0f devir=%.0f vites=%d nitro=%s drift=%.2f gaz=%.2f" % [ad, i, race.state, p.speed * 3.6, p.rpm, p.gear, p.nitro_active, p.drift_amount, p.in_throttle])
func atla(n: int) -> void:
	var y := e("ATL", "3dsiz")
	RenderingServer.render_loop_enabled = y != "kapali"
	root.disable_3d = y == "3dsiz"
	for i in n:
		await process_frame
		adim()
		if i % 10 == 0:
			print("atla %d %d ms hiz=%.0f durum=%s" % [i, Time.get_ticks_msec(), race.player.speed * 3.6, race.state])
	root.disable_3d = false
func _run() -> void:
	out = e("OUT", "/tmp/out")
	stride = int(e("STRIDE", "1"))
	seed(int(e("SEED", "1")))
	RenderingServer.render_loop_enabled = false
	var gs = root.get_node("GameState")
	gs.quality = int(e("Q", "3"))
	gs.car_id = e("ARAC", "fr1")
	gs.paint_index = int(e("BOYA", "0"))
	gs.track_id = int(e("PIST", "1"))
	gs.tod = int(e("TOD", "1"))
	gs.weather = int(e("HAVA", "0"))
	gs.mode = e("MODE", "race")
	gs.rivals = int(e("RAKIP", "5"))
	gs.laps = 5
	gs.career_event = -1
	gs.camera_mode = int(e("KAM", "0"))
	change_scene_to_file("res://scenes/Race.tscn")
	for i in 6:
		await process_frame
	race = current_scene
	var player = race.player
	player.autopilot = true
	print("ARACLAR ", race.cars.map(func(c): return c.car_spec["id"]))
	var hud: bool = e("HUD") == "1"
	var job := e("JOB")
	if job == "tanitim":
		race.cine._title_box.visible = false
		race.cine._skip.visible = false
		race.cine._top.visible = false
		race.cine._bot.visible = false
		await rec(int(e("N", "234")), "tanitim")
	else:
		race.cine.finish_intro()
		await atla(int(e("ATLA", "330")))
		race.hud.visible = hud
		race.cine.layer.visible = false
		for c in race.cars:   # sürtünme kıvılcımı bu çizimde düz beyaz kare çıkıyor
			if c.sparks:
				c.sparks.visible = false
		if race.siren:
			pass
		nitro_a = kare + int(e("NA", "40"))
		nitro_b = kare + int(e("NB", "110"))
		if job == "kamera":
			var c := Camera3D.new()
			c.near = 0.1
			c.far = 1800.0
			race.add_child(c)
			c.make_current()
			var dolgu := OmniLight3D.new()   # kameradan hafif dolgu ışığı
			dolgu.light_energy = float(e("DOLGU", "1.6")); dolgu.omni_range = 13.0; dolgu.light_color = Color(1.0, 0.93, 0.86)
			c.add_child(dolgu)
			dolgu.position = Vector3(-1.2, 1.3, 0.5)
			var tip := e("TIP", "on")
			cine = func(t: float) -> void:
				var tr: Transform3D = player.global_transform
				var f := Vector3(tr.basis.z.x, 0, tr.basis.z.z).normalized()
				var s := Vector3(tr.basis.x.x, 0, tr.basis.x.z).normalized()
				var p := tr.origin
				match tip:
					"on":
						c.fov = 50.0
						c.global_position = p + f * (6.2 - t * 0.25) + s * (1.9 - t * 0.5) + Vector3.UP * 0.75
						c.look_at(p + Vector3.UP * 0.55, Vector3.UP)
					"yan":
						c.fov = 46.0
						c.global_position = p + s * 6.4 + f * (2.4 - t * 0.9) + Vector3.UP * 0.8
						c.look_at(p + f * 0.3 + Vector3.UP * 0.55, Vector3.UP)
					"tekerlek":
						c.fov = 62.0
						c.global_position = p - f * 3.6 + s * 1.9 + Vector3.UP * 0.55
						c.look_at(p + f * 9.0 + Vector3.UP * 0.7, Vector3.UP)
					_:
						c.fov = 52.0
						var a := t * 0.22 + 0.6
						c.global_position = p + Vector3(cos(a) * 17.0, 11.0, sin(a) * 17.0)
						c.look_at(p + f * 3.0, Vector3.UP)
		await rec(int(e("N", "150")), job)
	print("BITTI")
	quit(0)
