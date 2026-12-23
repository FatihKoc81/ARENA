extends SceneTree
## Reklam videosu için kayıt (yalnız CI): JOB=tara (gol tarama) | intro | gol ; SEED, TOD, GF (gol karesi), N, STRIDE, OUT
var out := ""
var stride := 1
var m: Node
func e(k: String, d := "") -> String:
	return OS.get_environment(k) if OS.get_environment(k) != "" else d
func _initialize() -> void:
	call_deferred("_run")
func kadraj() -> void:
	var c: Camera3D = m.camera
	var yakin: bool = (m.state == "goal" and m.state_t > 0.9) or (m.state == "intro" and m.state_t > 3.4) or (m.state == "replay" and int(m.get_meta("rep_shot", 0)) == 2) or (m.state == "restart" and m.restart_kind == "corner" and m.state_t < 1.5)
	c.keep_aspect = Camera3D.KEEP_HEIGHT if yakin else Camera3D.KEEP_WIDTH
var yon := 1.0
var rp := Vector3.ZERO
var rl := Vector3.ZERO
var kamTip := "yayin"
func reklamKam(ilk: bool) -> void:
	if kamTip != "takip" or m.state != "play" and not (m.state == "goal" and m.state_t < 0.95):
		return
	var b: Vector3 = m.ball.position
	b.y = minf(b.y, 2.0)
	var w := b + Vector3(-yon * 8.6, 3.5 - b.y * 0.6, -b.z * 0.06)
	var l := b.lerp(Vector3(yon * 53.0, 0, 0), 0.3) + Vector3(0, 0.6 - b.y * 0.5, 0)
	rp = w if ilk else rp.lerp(w, 0.2)
	rl = l if ilk else rl.lerp(l, 0.24)
	var c: Camera3D = m.camera
	c.keep_aspect = Camera3D.KEEP_HEIGHT
	c.global_position = rp
	c.look_at(rl, Vector3.UP)
	c.fov = 52.0
func rec(n: int, ad: String) -> void:
	for i in n:
		var cek := i % stride == 0
		RenderingServer.render_loop_enabled = cek
		Engine.time_scale = 0.5 if i >= int(e("YA", "-1")) and i < int(e("YB", "-1")) else 1.0   # gerçek ağır çekim
		await process_frame
		if e("HUD") == "1":
			m.hud.touch_root.visible = true
		else:
			kadraj()
		reklamKam(i == 0)
		if cek:
			await RenderingServer.frame_post_draw
			root.get_texture().get_image().save_jpg("%s/%s_%05d.jpg" % [out, ad, i / stride], 0.95)
			print("KARE %s %d %s %.2f top=(%.1f,%.1f,%.1f) v=%.1f" % [ad, i, m.state, m.state_t, m.ball.position.x, m.ball.position.y, m.ball.position.z, m.ball.vel.length()])
func atla(n: int) -> void:
	RenderingServer.render_loop_enabled = false
	for i in n:
		await process_frame
func _run() -> void:
	out = e("OUT", "/tmp/out")
	stride = int(e("STRIDE", "1"))
	seed(int(e("SEED", "1")))
	var gs = root.get_node("GameState")
	gs.quality = 2
	gs.demo = true
	gs.commentary_voice = false
	gs.camera_mode = 0
	gs.duration_idx = 1
	gs.difficulty = 1
	gs.home_team = int(e("EV", "0"))
	gs.away_team = int(e("DEP", "1"))
	gs.time_of_day = int(e("TOD", "2"))
	gs.weather = int(e("HAVA", "0"))
	RenderingServer.render_loop_enabled = false
	m = (load("res://scenes/Match.tscn") as PackedScene).instantiate()
	root.add_child(m)
	if e("JOB") == "tara":
		m.skip_intro()
		var skor := 0
		var sut := ""
		var sutf := 0
		var hiz := 0.0
		for i in int(e("N", "9000")):
			await process_frame
			var v: float = m.ball.vel.length()
			if m.state == "play" and v > 18.0 and v > hiz + 4.0:
				sutf = i
				sut = "%s x=%.1f z=%.1f y=%.1f v=%.1f" % [m.last_touch.anim if m.last_touch else "?", m.ball.position.x, m.ball.position.z, m.ball.position.y, v]
			hiz = v
			if m.score[0] + m.score[1] > skor:
				skor = m.score[0] + m.score[1]
				print("GOL yon=%.0f seed=%s kare=%d sutkare=%d [%s] skor=%s %s cel=%s" % [m.dir_of(m.scorers[-1].team), e("SEED"), i, sutf, sut, str(m.score), str(m.scorers[-1]), m.celebrate_player.cel_kind if m.celebrate_player else "-"])
		print("GOL-YOK seed=%s bitti skor=%s" % [e("SEED"), str(m.score)])
		quit(0)
		return
	m.hud.visible = e("HUD") == "1"
	if e("JOB") == "intro":
		await atla(2)
		await rec(int(e("N", "262")), "intro")
	elif e("JOB") == "gol":
		m.skip_intro()
		var gf := int(e("GF"))
		var once := int(e("ONCE", "150"))
		kamTip = e("KAM", "yayin")
		yon = float(e("YON", "1"))
		await atla(gf - once)
		await rec(int(e("N", "420")), "gol")
	print("BITTI skor ", m.score)
	quit(0)
