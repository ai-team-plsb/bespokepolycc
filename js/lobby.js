// Landing page: one big 3D workshop (env_bengkel_auto, stretched) with every tool placed as in real life.
// Step 1: click a zone (course) -> camera flies there. Step 2: click a tool -> open its practical module.
(function () {
  var cv = document.getElementById('lc'), tip = document.getElementById('ltip');
  if (!cv || !window.BABYLON) return;
  var eng = new BABYLON.Engine(cv, true, { preserveDrawingBuffer: true, stencil: true });
  var sc = new BABYLON.Scene(eng);
  sc.clearColor = new BABYLON.Color4(0.86, 0.9, 0.95, 1);
  var HOMEV = { a: -Math.PI / 2, b: 1.0, r: 15.5, t: new BABYLON.Vector3(-1, 0.8, 3.8) };
  var cam = new BABYLON.ArcRotateCamera('cam', HOMEV.a, HOMEV.b, HOMEV.r, HOMEV.t.clone(), sc);
  cam.lowerAlphaLimit = -Math.PI / 2 - 0.5; cam.upperAlphaLimit = -Math.PI / 2 + 0.5;
  cam.lowerBetaLimit = 0.6; cam.upperBetaLimit = 1.42;
  cam.lowerRadiusLimit = 2.5; cam.upperRadiusLimit = 17; cam.wheelPrecision = 40;
  cam.fov = 0.85; cam.minZ = 0.05; cam.attachControl(cv, true);
  var hem = new BABYLON.HemisphericLight('h', new BABYLON.Vector3(0, 1, -0.2), sc);
  hem.intensity = 0.8; hem.groundColor = new BABYLON.Color3(0.5, 0.48, 0.45);
  var sun = new BABYLON.DirectionalLight('d', new BABYLON.Vector3(-0.35, -1, 0.45), sc);
  sun.position = new BABYLON.Vector3(6, 14, -6); sun.intensity = 0.85;
  var sg = new BABYLON.ShadowGenerator(2048, sun); sg.useBlurExponentialShadowMap = true; sg.blurKernel = 12;
  var hl = new BABYLON.HighlightLayer('hl', sc);

  function pm(name, hex, rough, metal) {
    var m = new BABYLON.PBRMaterial(name, sc);
    m.albedoColor = BABYLON.Color3.FromHexString(hex); m.roughness = rough; m.metallic = metal || 0;
    return m;
  }
  function box(n, w, h, d, x, y, z, mat, cast) {
    var b = BABYLON.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, sc);
    b.position.set(x, y, z); b.material = mat; b.receiveShadows = true;
    if (cast) sg.addShadowCaster(b);
    return b;
  }
  function textPlane(n, w, h, lines, bg, fg, x, y, z) {
    var p = BABYLON.MeshBuilder.CreatePlane(n, { width: w, height: h }, sc);
    var t = new BABYLON.DynamicTexture(n + 't', { width: Math.round(512 * w / h), height: 512 }, sc);
    var c = t.getContext(); c.fillStyle = bg; c.fillRect(0, 0, t.getSize().width, 512);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach(function (L, i) {
      c.font = (L.b ? 'bold ' : '') + L.s + 'px Segoe UI, Arial';
      c.fillText(L.t, t.getSize().width / 2, 512 * (i + 1) / (lines.length + 1));
    });
    t.update();
    var m = new BABYLON.StandardMaterial(n + 'm', sc); m.diffuseTexture = t; m.emissiveColor = new BABYLON.Color3(0.6, 0.6, 0.6);
    m.specularColor = BABYLON.Color3.Black(); m.backFaceCulling = false; p.material = m; p.position.set(x, y, z);
    return p;
  }
  function detach(r) {
    // Move every mesh of a loaded GLB to world space so parts can be moved one by one.
    var out = [];
    r.meshes.forEach(function (m) { if (m.getTotalVertices && m.getTotalVertices() > 0) { m.setParent(null); m.receiveShadows = true; out.push(m); } });
    return out;
  }
  function bbOf(ms) {
    var mn = new BABYLON.Vector3(1e9, 1e9, 1e9), mx = mn.scale(-1);
    ms.forEach(function (m) { m.computeWorldMatrix(true); var b = m.getBoundingInfo().boundingBox; mn = BABYLON.Vector3.Minimize(mn, b.minimumWorld); mx = BABYLON.Vector3.Maximize(mx, b.maximumWorld); });
    return { min: mn, max: mx };
  }

  // ---------- One building: env_bengkel_auto stretched to 21 x 18 m, split into 3 bays by partition walls ----------
  var SX = 1.75, SZ = 1.8, WZ = 5 * SZ, WF = WZ - 0.24; // back wall inner face at z = WF
  var DBG = /lobbydbg/.test(location.search);
  function cut(m, zcut, roofY) {
    // Dollhouse view: drop the part of a wall in front of z = zcut (and above roofY) so the camera can look in
    var roof = roofY ? new BABYLON.Plane(0, 1, 0, -roofY) : null, front = new BABYLON.Plane(0, 0, -1, zcut);
    m.onBeforeRenderObservable.add(function () { sc.clipPlane = roof; sc.clipPlane2 = front; });
    m.onAfterRenderObservable.add(function () { sc.clipPlane = null; sc.clipPlane2 = null; });
  }
  function load(f) { return BABYLON.SceneLoader.ImportMeshAsync('', 'models/', f, sc); }
  var pAuto = load('v_env_bengkel_auto.glb').then(function (r) {
    detach(r).forEach(function (m) {
      var n = m.name;
      if (/^(lantai_epoksi|dinding)/.test(n)) {
        m.scaling.x *= SX; m.scaling.z *= SZ; m.position.x *= SX; m.position.z *= SZ;
        if (/^dinding/.test(n)) cut(m, -(WZ - 0.6), 4.7); // roof and front wall off
      } else if (/^pintu_gulung/.test(n)) {
        m.position.z = WZ + (m.position.z - 5.15); // roller door stays in the wall opening (centre)
      } else if (/^rak_alat/.test(n)) {
        // Rack stood on the front wall; turn it to face the room from the back wall (moved below).
        m.scaling.x *= 0.3; m.position.x = 0; m.position.z = 0;
        if (m.rotationQuaternion) m.rotationQuaternion = BABYLON.Quaternion.RotationAxis(BABYLON.Axis.Y, Math.PI).multiply(m.rotationQuaternion);
        else m.rotation.y += Math.PI;
      }
      // Ceiling lights hang between the camera and the wall tools; the view is from above, so leave them out
      if (/^lampu/.test(n)) m.setEnabled(false);
      else if (!/^lantai/.test(n)) sg.addShadowCaster(m);
    });
    var rk = sc.meshes.filter(function (m) { return /^rak_alat/.test(m.name); });
    if (rk.length) { var b = bbOf(rk), dz = WZ - b.max.z - 0.02, dx = 3.7 - (b.min.x + b.max.x) / 2; rk.forEach(function (m) { m.position.z += dz; m.position.x += dx; }); }
  }).catch(function (e) { console.warn('room auto', e); });
  // Partition walls between the bays (2.4 m high, open at the front so you can walk in)
  var partM = pm('part', '#d8d3ca', 0.85), trimM = { elektrik: pm('trimE', '#f0b400', 0.6), aircond: pm('trimA', '#2a9ad8', 0.6) };
  [[-3.2, 'elektrik'], [5.45, 'aircond']].forEach(function (p) {
    var len = WF + 0.8, cz = (WF - 0.8) / 2;
    box('part_' + p[1], 0.1, 2.4, len, p[0], 1.2, cz, partM, true);
    box('partTrim_' + p[1], 0.12, 0.08, len, p[0], 2.44, cz, trimM[p[1]]);
  });
  // Electrical bay: floor and work benches from env_bengkel_elektrik (its own walls are not needed inside one building)
  var BENCH_TOP = 0.9;
  var pElek = load('v_env_bengkel_elektrik.glb').then(function (r) {
    var ms = detach(r);
    var bench = ms.filter(function (m) { return /^bangku/.test(m.name); }), sign = ms.filter(function (m) { return /^papan/.test(m.name); });
    var floor = ms.filter(function (m) { return /^lantai/.test(m.name); });
    ms.forEach(function (m) { if (/^(dinding|rak_kabel)/.test(m.name)) m.setEnabled(false); });
    floor.forEach(function (m) { m.scaling.x *= 0.73; m.position.x *= 0.73; });
    var fb = bbOf(floor), fx = -3.25 - fb.max.x, fz = WF - fb.max.z;
    floor.forEach(function (m) { m.position.x += fx; m.position.z += fz; m.position.y += 0.004; });
    bench.forEach(function (m) { m.scaling.x *= 0.42; m.position.x *= 0.42; sg.addShadowCaster(m); });
    var b = bbOf(bench), bx = -7.2 - (b.min.x + b.max.x) / 2, bz = 3.6 - (b.min.z + b.max.z) / 2;
    bench.forEach(function (m) { m.position.x += bx; m.position.z += bz; });
    sign.forEach(function (m) { m.scaling.x *= 0.5; m.position.x *= 0.5; });
    if (sign.length) { var s = bbOf(sign), sx = -6.8 - (s.min.x + s.max.x) / 2, sz2 = WF - 0.01 - s.max.z, sy = 3.15 - (s.min.y + s.max.y) / 2; sign.forEach(function (m) { m.position.x += sx; m.position.z += sz2; m.position.y += sy; }); }
  }).catch(function (e) { console.warn('room elektrik', e); });
  // Aircond bay: wood floor, window, bed and desk from env_bilik (a real room where a split unit is installed)
  var DESK = { x: 10.4, z: 5.4, top: 0.77 }, RBX = 1.35, RBZ = 1.25, RCX = 8.6, RCZ = WF - 1.75 * RBZ;
  var pBilik = load('v_env_bilik.glb').then(function (r) {
    detach(r).forEach(function (m) {
      var mat = (m.material && m.material.name) || '';
      // Inside one building only the room's wood floor is kept from its walls link; ceiling off
      if (/^siling/.test(m.name) || (/^dinding/.test(m.name) && !/wood/.test(mat))) { m.setEnabled(false); return; }
      if (/^dinding/.test(m.name)) { m.scaling.x *= RBX; m.scaling.z *= RBZ; }
      m.position.x *= RBX; m.position.z *= RBZ;
      m.rotateAround(BABYLON.Vector3.Zero(), BABYLON.Axis.Y, Math.PI);
      m.position.x += RCX; m.position.z += RCZ; m.position.y += 0.006; // wood floor sits on the workshop floor
      if (/^tingkap/.test(m.name)) m.position.z += WF + 0.03 - (RCZ + 1.75 * RBZ); // window set into the building's back wall
      sg.addShadowCaster(m);
    });
    var d = sc.meshes.filter(function (m) { return /^meja/.test(m.name) && m.isEnabled(); });
    if (d.length) { var b = bbOf(d); DESK = { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, top: b.max.y }; }
    if (DBG) ['dinding', 'katil', 'meja', 'tingkap'].forEach(function (k) { var q = sc.meshes.filter(function (m) { return m.name.indexOf(k) === 0; }); if (q.length) { var b = bbOf(q); console.log('LOBBYDBG bilik ' + k + ' ' + b.min.toString() + ' ' + b.max.toString()); } });
  }).catch(function (e) { console.warn('room bilik', e); });

  // ---------- Courses (zones) and their tools ----------
  // at: 'floor' | 'wall' (back wall, y = centre height) | number (base height). flat: model lies face-up, turn it to face the room.
  var F = -Math.PI / 2, P = Math.PI;
  // k: 1 = the one object you click for that practical. Everything else is set dressing and cannot be clicked.
  var COURSES = [
    { id: 'elektrik', name: 'Makmal Elektrik', col: '#f0b400', x0: -10.6, x1: -3.25, cz: 4.2, items: [
      { t: 'elektrik', k: 1, n: 'Pasang plag 3-pin', file: 'v_plug_bs1363.glb', x: -6.0, y: 0.47, at: 'wall', rx: F, off: 0.035 },
      { t: 'elektrik', n: 'Soket 13A', file: 'v_wall_socket_13a.glb', x: -6.0, y: 0.45, at: 'wall', rx: F },
      { t: 'elektrik', n: 'Multimeter', file: 'v_multimeter.glb', x: -7.9, z: 3.5, at: 'bench', ry: 0.4 },
      { t: 'elektrik', n: 'Set PPE', file: 'v_ppe_set.glb', x: -6.5, z: 3.5, at: 'bench', ry: 0.2 },
      { t: 'suis', k: 1, n: 'Litar suis lampu', file: 'v_switch_1way.glb', x: -7.1, y: 1.35, at: 'wall', rx: F },
      { t: 'suis', n: 'Kotak DB', file: 'v_db_box.glb', x: -8.2, y: 1.6, at: 'wall', rx: F },
      { t: 'suis', n: 'Papan pendawaian', file: 'v_wiring_board.glb', x: -4.9, z: WF - 0.25, at: 'floor', ry: P },
      { t: 'penjana', n: 'Meter TNB', file: 'v_meter_tnb.glb', x: -9.3, y: 1.7, at: 'wall', ry: P },
      { t: 'penjana', k: 1, n: 'Penjana', file: 'v_generator_portable.glb', x: -9.6, z: 7.6, at: 'floor', ry: 0.5 },
      { t: 'penjana', n: 'Gelung kabel', file: 'v_cable_drum.glb', x: -9.6, z: 6.2, at: 'floor', ry: 0 },
      { t: 'solar', n: 'Rak solar', file: 'v_pv_mount.glb', x: -4.6, z: 5.6, at: 'floor', ry: 0 },
      { t: 'solar', k: 1, n: 'Panel solar', file: 'v_pv_panel.glb', x: -4.6, z: 5.6, at: 'on:v_pv_mount.glb', rx: -0.26 },
      { t: 'solar', n: 'Inverter', file: 'v_inverter.glb', x: -3.9, y: 1.9, at: 'wall', ry: P }] },
    { id: 'aircond', name: 'Bilik Aircond', col: '#2a9ad8', x0: 5.5, x1: 11.9, cz: 5.6, items: [
      { t: 'filter', k: 1, n: 'Servis unit dalam', file: 'v_ac_indoor.glb', x: 7.1, y: 2.35, at: 'wall', ry: P },
      { t: 'aircond', k: 1, n: 'Semak & tambah gas', file: 'v_manifold_gauge.glb', x: 0, z: -0.3, at: 'table', ry: 0 },
      { t: 'aircond', n: 'Remote', file: 'v_remote_ac.glb', x: 0.1, z: 0.15, at: 'table', ry: 0.4 },
      { t: 'aircond', n: 'Tong R410A', file: 'v_r410a_cylinder.glb', x: 6.4, z: 5.0, at: 'floor' },
      { t: 'aircond', n: 'Pam vakum', file: 'v_vacuum_pump.glb', x: 7.3, z: 5.2, at: 'floor', ry: 0.3 },
      { t: 'filter', n: 'Penapis kotor', file: 'v_filter_dirty.glb', x: -0.05, z: 0.4, at: 'table', ry: 0 },
      { t: 'unit', n: 'Pendakap dinding', file: 'v_wall_bracket.glb', x: 10.8, y: 0.42, at: 'wall', ry: P },
      { t: 'unit', k: 1, n: 'Pasang unit luar', file: 'v_ac_outdoor_1hp.glb', x: 10.8, z: WF - 0.25, at: 'on:v_wall_bracket.glb', ry: P },
      { t: 'unit', n: 'Paip kuprum', file: 'v_copper_pipe_set.glb', x: 8.9, z: 5.4, at: 'floor', ry: 0 },
      { t: 'unit', n: 'Suis pemencil', file: 'v_isolator_switch.glb', x: 10.8, y: 1.7, at: 'wall', ry: P }] },
    { id: 'automotif', name: 'Bengkel Kenderaan', col: '#e2572f', dx: -5.6, x0: -3.15, x1: 5.4, cz: 4.4, items: [
      { t: 'automotif', n: 'Lif 2 tiang', file: 'v_lift_2post.glb', x: 5.6, z: 5.0, at: 'floor', ry: P / 2 },
      { t: 'automotif', n: 'Kereta', file: 'v_car_sedan.glb', x: 5.6, z: 5.0, at: 'floor', ry: P / 2 },
      { t: 'automotif', k: 1, n: 'Tukar minyak enjin', file: 'v_oil_drainer.glb', x: 3.6, z: 5.6, at: 'floor' },
      { t: 'automotif', n: 'Tong minyak terpakai', file: 'v_oil_drum_used.glb', x: 3.5, z: WZ - 0.5, at: 'floor' },
      { t: 'automotif', n: 'Minyak 5W-30', file: 'v_oil_bottle_5w30.glb', x: 3.5, z: WZ - 0.5, at: 'on:v_oil_drum_used.glb', ry: 0.4 },
      { t: 'busi', n: 'Kotak alat', file: 'v_toolbox.glb', x: 9.0, z: WZ - 0.9, at: 'floor', ry: P },
      { t: 'busi', k: 1, n: 'Tukar palam pencucuh', file: 'v_spark_plug_new.glb', x: 9.0, z: WZ - 0.9, at: 'on:v_toolbox.glb' },
      { t: 'bateri', k: 1, n: 'Jump-start bateri', file: 'v_car_battery.glb', x: 7.2, z: 0.2, at: 'floor', ry: 0.3 },
      { t: 'bateri', n: 'Kabel jumper', file: 'v_jumper_cables.glb', x: 7.6, z: -0.6, at: 'floor', ry: 0.2 },
      { t: 'tayar', n: 'Jek troli', file: 'v_trolley_jack.glb', x: 4.0, z: 1.4, at: 'floor', ry: P / 2 },
      { t: 'tayar', n: 'Penyangga', file: 'v_jack_stand.glb', x: 3.4, z: 2.6, at: 'floor' },
      { t: 'tayar', n: 'Sendal roda', file: 'v_wheel_chock.glb', x: 6.5, z: 2.0, at: 'floor', ry: P / 2 },
      { t: 'tayar', k: 1, n: 'Tukar tayar', file: 'v_wheel_assembly.glb', x: 8.4, z: 1.3, at: 'floor', ry: 0.3 },
      { t: 'tayar', n: 'Pengisi angin', file: 'v_tyre_inflator.glb', x: 8.9, z: 0.4, at: 'floor', ry: 0 },
      { t: 'enjin', n: 'Kren enjin', file: 'v_engine_hoist.glb', x: 9.2, z: 3.4, at: 'floor', ry: P / 2 },
      { t: 'enjin', n: 'Dirian enjin', file: 'v_engine_stand.glb', x: 9.2, z: 5.8, at: 'floor', ry: P / 2 },
      { t: 'enjin', k: 1, n: 'Rombak enjin', file: 'v_engine_4cyl.glb', x: 9.2, z: 5.8, at: 'on:v_engine_stand.glb', ry: P / 2 },
      { t: 'enjin', n: 'Aci engkol', file: 'v_crankshaft.glb', x: 9.9, z: 4.6, at: 'floor', ry: 0 },
      { t: 'enjin', n: 'Omboh', file: 'v_piston_conrod.glb', x: 10.0, z: 5.1, at: 'floor' },
      { t: 'dashboard', k: 1, n: 'Pemeriksaan & pandu uji', file: 'v_car_interior.glb', x: 4.6, z: -0.6, at: 'floor', ry: 0 }] }
  ];
  var BYFILE = {};

  // Hanging sign per room. In step 1 the sign and the room walls/floor pick the course.
  COURSES.forEach(function (c) {
    var cx = (c.x0 + c.x1) / 2;
    c.zone = { c: c, zone: 1 };
    var sign = textPlane('sign_' + c.id, 3.0, 0.62, [{ t: c.name, s: 200, b: 1 }, { t: 'Tekan untuk pilih kursus', s: 110 }], c.col, '#ffffff', cx, 4.2, c.cz);
    sign.billboardMode = BABYLON.Mesh.BILLBOARDMODE_Y; sign.metadata = { item: c.zone };
    // Invisible box over the whole bay: in step 1 a click anywhere in the bay picks the course (only the sign lights up)
    var zb = BABYLON.MeshBuilder.CreateBox('hit_zone_' + c.id, { width: c.x1 - c.x0, height: 2.4, depth: WF + 1.6 }, sc);
    zb.position.set(cx, 1.2, (WF - 1.6) / 2); zb.visibility = 0; zb.metadata = { item: c.zone };
    c.group = [sign]; c.sign = sign; c.cx = cx;
  });

  function place(c, it) {
    it.c = c; it.meshes = []; it.col = c.col;
    return BABYLON.SceneLoader.ImportMeshAsync('', 'models/', it.file, sc).then(function (r) {
      var root = r.meshes[0];
      r.meshes.forEach(function (m) {
        if (m.getTotalVertices && m.getTotalVertices() > 0) { sg.addShadowCaster(m); m.receiveShadows = true; if (it.k) m.metadata = { item: it }; it.meshes.push(m); }
      });
      var piv = new BABYLON.TransformNode('piv_' + it.file, sc); root.parent = piv;
      piv.rotation.set(it.rx || 0, it.ry || 0, 0); // real-life size, metres
      var bb = root.getHierarchyBoundingVectors(true), ctr = bb.min.add(bb.max).scale(0.5);
      var x = it.x + (c.dx || 0), z = it.z;
      if (it.at === 'wall') {
        piv.position.set(x - ctr.x, it.y - ctr.y, (WF - (it.off || 0)) - bb.max.z); // back wall inner face
      } else if (it.at === 'free') {
        piv.position.set(x - ctr.x, it.y - ctr.y, z - ctr.z);
      } else {
        var base = 0;
        if (it.at === 'bench') base = BENCH_TOP;
        else if (it.at === 'table') { base = DESK.top; x = DESK.x + it.x; z = DESK.z + it.z; } // on the room's own desk
        else if (/^on:/.test(it.at)) { var host = BYFILE[it.at.slice(3)]; base = host ? host.top : 0; }
        piv.position.set(x - ctr.x, base + 0.003 - bb.min.y, (z === undefined ? WZ : z) - ctr.z);
      }
      bb = root.getHierarchyBoundingVectors(true);
      it.top = bb.max.y; BYFILE[it.file] = it;
      if (DBG) console.log('LOBBYDBG ' + it.file + ' min ' + bb.min.toString() + ' max ' + bb.max.toString());
      it.piv = piv; it.y = piv.position.y;
      if (!it.k) return; // set dressing: no hit box, no label
      var ext = bb.max.subtract(bb.min), hc = bb.min.add(bb.max).scale(0.5);
      var hit = BABYLON.MeshBuilder.CreateBox('hit_' + it.file, { width: Math.max(ext.x, 0.3), height: Math.max(ext.y, 0.3), depth: Math.max(ext.z, 0.3) }, sc);
      hit.position.copyFrom(hc); hit.visibility = 0; hit.metadata = { item: it }; hit.setParent(piv); it.meshes.push(hit);
      var tag = textPlane('tag_' + it.file, 0.075 * it.n.length + 0.2, 0.16, [{ t: it.n, s: 280, b: 1 }], 'rgba(255,255,255,0.95)', '#1d3557', hc.x, bb.max.y + 0.16, hc.z - (it.at === 'wall' ? 0.1 : 0));
      tag.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL; tag.metadata = { item: it }; tag.isVisible = false; it.tag = tag; it.meshes.push(tag);
    }).catch(function (e) { console.warn('lobby model', it.file, e); });
  }
  // Rooms first (the aircond desk position comes from the room), then hosts, then the things that sit on them
  var ready = [];
  var pRooms = Promise.all([pAuto, pElek, pBilik]);
  COURSES.forEach(function (c) {
    var hosts = c.items.filter(function (it) { return !/^on:/.test(it.at); }), guests = c.items.filter(function (it) { return /^on:/.test(it.at); });
    ready.push(pRooms.then(function () { return Promise.all(hosts.map(function (it) { return place(c, it); })); }).then(function () { return Promise.all(guests.map(function (it) { return place(c, it); })); }));
  });

  // ---------- Two-step selection ----------
  var focus = null, hint = document.getElementById('lhint'), back = document.getElementById('lback'), fly = null;
  function flyTo(a, b, r, t) { fly = { k: 0, a0: cam.alpha, b0: cam.beta, r0: cam.radius, t0: cam.target.clone(), a: a, b: b, r: r, t: t }; }
  function setFocus(c) {
    focus = c; setHover(null);
    COURSES.forEach(function (k) {
      k.items.forEach(function (it) { if (it.tag) it.tag.isVisible = (k === c); });
      if (k.sign) k.sign.isVisible = !c || k === c;
    });
    if (c) {
      var FV = { elektrik: [9.0, 5.4, 1.08], aircond: [7.2, 6.2, 1.02], automotif: [8.2, 3.8, 1.08] }[c.id];
      flyTo(-Math.PI / 2, FV[2], FV[0], new BABYLON.Vector3(c.cx, 0.9, FV[1]));
      hint.textContent = 'Langkah 2: ' + c.name + ' - tekan alat untuk masuk amali';
      back.style.display = 'block';
    } else {
      flyTo(HOMEV.a, HOMEV.b, HOMEV.r, HOMEV.t.clone());
      hint.textContent = 'Langkah 1: tekan kawasan kursus yang anda mahu';
      back.style.display = 'none';
    }
  }
  back.onclick = function () { setFocus(null); };
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && focus) setFocus(null); });

  var hover = null, hoverMeshes = [];
  function setHover(it) {
    if (it && it.zone && focus === it.c) it = null; // inside a room only its practical objects react
    var key = it ? (focus === it.c && !it.zone ? it : it.c) : null;
    if (hover === key) return;
    hoverMeshes.forEach(function (m) { hl.removeMesh(m); });
    hover = key; hoverMeshes = [];
    if (key) {
      var ms = key.items ? key.group.slice() : key.meshes;
      if (key.items) key.items.forEach(function (x) { if (x.k && x.meshes && x.meshes.length < 60) ms = ms.concat(x.meshes); });
      ms.forEach(function (m) { if (m.isEnabled() && m.isVisible && !/^(tag|hit)_/.test(m.name)) { hl.addMesh(m, BABYLON.Color3.FromHexString(it.c.col)); hoverMeshes.push(m); } });
    }
    cv.style.cursor = key ? 'pointer' : 'default';
  }
  function pickC(x, y) {
    // Walls of the open room are skipped: their cut-away front part is invisible but would still catch the ray
    var p = sc.pick(x, y, function (m) { var it = m.metadata && m.metadata.item; return it && !(it.zone && it.c === focus) && m.isEnabled() && (m.isVisible || /^hit_/.test(m.name)); });
    return p && p.hit ? p.pickedMesh.metadata.item : null;
  }
  sc.onPointerObservable.add(function (pi) {
    var it = pickC(sc.pointerX, sc.pointerY);
    if (pi.type === BABYLON.PointerEventTypes.POINTERMOVE) {
      if (it && it.zone && focus === it.c) it = null;
      setHover(it);
      if (it) { tip.style.display = 'block'; tip.textContent = focus === it.c ? 'Masuk amali: ' + it.n : 'Pilih kursus: ' + it.c.name; tip.style.left = (sc.pointerX + 14) + 'px'; tip.style.top = (sc.pointerY + 10) + 'px'; }
      else tip.style.display = 'none';
    } else if (pi.type === BABYLON.PointerEventTypes.POINTERTAP && it) {
      if (focus !== it.c) setFocus(it.c);
      else if (!it.zone) location.href = 'course.html?c=' + it.t;
    }
  });
  window.LOBBY = { scene: sc, courses: COURSES, pick: pickC, focus: setFocus };
  Promise.all(ready).then(function () {
    var fq = /[?&]focus=(\w+)/.exec(location.search);
    if (fq) COURSES.forEach(function (c) { if (c.id === fq[1]) { setFocus(c); fly.k = 1; } });
    if (/lobbytest/.test(location.search)) setTimeout(function () {
      COURSES.forEach(function (c) {
        setFocus(c); fly.k = 1; sc.render();
        c.items.forEach(function (it) {
          if (!it.k) return;
          var m = it.meshes.filter(function (q) { return /^hit_/.test(q.name); })[0] || it.meshes.filter(function (q) { return !/^tag_/.test(q.name); }).sort(function (a, b) { return b.getTotalVertices() - a.getTotalVertices(); })[0];
          if (!m) { console.log('LOBBYTEST ' + it.file + ' NOTLOADED'); return; }
          m.computeWorldMatrix(true);
          var p = BABYLON.Vector3.Project(m.getBoundingInfo().boundingBox.centerWorld, BABYLON.Matrix.Identity(), sc.getTransformMatrix(), cam.viewport.toGlobal(eng.getRenderWidth(), eng.getRenderHeight()));
          var got = pickC(p.x, p.y);
          console.log('LOBBYTEST ' + it.file + ' want ' + it.t + ' got ' + (got ? got.t + (got === it ? ' OK' : ' OTHER:' + got.file) : 'NONE'));
        });
      });
    }, 1500);
  });

  var t0 = performance.now();
  sc.onBeforeRenderObservable.add(function () {
    var t = (performance.now() - t0) / 1000;
    if (fly) {
      fly.k = Math.min(1, fly.k + eng.getDeltaTime() / 1000);
      var e = fly.k < 0.5 ? 2 * fly.k * fly.k : 1 - Math.pow(-2 * fly.k + 2, 2) / 2;
      cam.alpha = fly.a0 + (fly.a - fly.a0) * e; cam.beta = fly.b0 + (fly.b - fly.b0) * e;
      cam.radius = fly.r0 + (fly.r - fly.r0) * e;
      cam.target.copyFrom(BABYLON.Vector3.Lerp(fly.t0, fly.t, e));
      if (fly.k >= 1) fly = null;
    }
    // Hovered tool lifts a little (big or fixed items stay put)
    COURSES.forEach(function (c) {
      c.items.forEach(function (it) {
        if (!it.piv || !it.k || it.at === 'wall') return;
        it.piv.position.y = it.y + (hover === it ? 0.04 + 0.012 * Math.sin(t * 4) : 0);
      });
    });
  });
  eng.runRenderLoop(function () { sc.render(); });
  window.addEventListener('resize', function () { eng.resize(); });
  // Scroll over the 3D room zooms only; it must never scroll the page down to the cards.
  cv.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
  // Full screen toggle
  var box3d = document.getElementById('lobby'), fsb = document.getElementById('lfs');
  if (fsb) {
    fsb.onclick = function () {
      var fe = document.fullscreenElement || document.webkitFullscreenElement;
      if (fe) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (box3d.requestFullscreen || box3d.webkitRequestFullscreen).call(box3d);
    };
    var onFs = function () {
      var on = !!(document.fullscreenElement || document.webkitFullscreenElement);
      box3d.style.height = on ? '100vh' : 'calc(100vh - 54px)';
      fsb.innerHTML = on ? '&#x2715; Keluar skrin penuh' : '&#x26F6; Skrin penuh';
      setTimeout(function () { eng.resize(); }, 50);
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
  }
})();
