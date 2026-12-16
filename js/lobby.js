// Landing page 3D classroom: click an object on a table to open its course.
(function () {
  var cv = document.getElementById('lc'), tip = document.getElementById('ltip');
  if (!cv || !window.BABYLON) return;
  var eng = new BABYLON.Engine(cv, true, { preserveDrawingBuffer: true, stencil: true });
  var sc = new BABYLON.Scene(eng);
  sc.clearColor = new BABYLON.Color4(0.87, 0.91, 0.96, 1);
  var cam = new BABYLON.ArcRotateCamera('cam', -Math.PI / 2, 1.2, 7.9, new BABYLON.Vector3(0, 1.2, 0.5), sc);
  cam.lowerAlphaLimit = -Math.PI / 2 - 0.45; cam.upperAlphaLimit = -Math.PI / 2 + 0.45;
  cam.lowerBetaLimit = 0.9; cam.upperBetaLimit = 1.35;
  cam.lowerRadiusLimit = 2.2; cam.upperRadiusLimit = 9; cam.wheelPrecision = 60;
  cam.fov = 0.6; cam.attachControl(cv, true);
  var hem = new BABYLON.HemisphericLight('h', new BABYLON.Vector3(0, 1, -0.3), sc);
  hem.intensity = 0.75; hem.groundColor = new BABYLON.Color3(0.45, 0.42, 0.4);
  var sun = new BABYLON.DirectionalLight('d', new BABYLON.Vector3(-0.4, -1, 0.5), sc);
  sun.position = new BABYLON.Vector3(4, 8, -4); sun.intensity = 0.9;
  var sg = new BABYLON.ShadowGenerator(1024, sun); sg.useBlurExponentialShadowMap = true; sg.blurKernel = 16;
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
    var m = new BABYLON.StandardMaterial(n + 'm', sc); m.diffuseTexture = t; m.emissiveColor = new BABYLON.Color3(0.55, 0.55, 0.55);
    m.specularColor = BABYLON.Color3.Black(); p.material = m; p.position.set(x, y, z);
    return p;
  }

  // Room
  var floorT = new BABYLON.DynamicTexture('ft', 512, sc), fc = floorT.getContext();
  for (var i = 0; i < 8; i++) for (var j = 0; j < 8; j++) { fc.fillStyle = (i + j) % 2 ? '#c9ccd1' : '#d8dbe0'; fc.fillRect(i * 64, j * 64, 64, 64); }
  floorT.update(); floorT.uScale = 3; floorT.vScale = 2.4;
  var floorM = new BABYLON.PBRMaterial('fm', sc); floorM.albedoTexture = floorT; floorM.roughness = 0.55; floorM.metallic = 0;
  var floor = BABYLON.MeshBuilder.CreateGround('floor', { width: 9, height: 7 }, sc); floor.position.z = 0.9;
  floor.material = floorM; floor.receiveShadows = true;
  var wallM = pm('wall', '#eef2f6', 0.9), trimM = pm('trim', '#2f6fd1', 0.6), woodM = pm('wood', '#b07a4a', 0.55), legM = pm('leg', '#5b6470', 0.35, 0.8);
  box('wallB', 9, 3.4, 0.1, 0, 1.7, 3.0, wallM);
  box('wallL', 0.1, 3.4, 7, -4.5, 1.7, 0.4, wallM);
  box('wallR', 0.1, 3.4, 7, 4.5, 1.7, 0.4, wallM);
  box('skirt', 9, 0.12, 0.12, 0, 0.06, 2.93, trimM);
  // Whiteboard
  box('wbFrame', 3.3, 0.8, 0.05, 0, 2.8, 2.93, legM);
  textPlane('wb', 3.2, 0.72, [{ t: 'POLYCC e-Latih', s: 150, b: 1 }, { t: 'Bengkel Amali 3D - pilih kursus anda', s: 80 }], '#ffffff', '#1d3557', 0, 2.8, 2.9);
  // Windows on side walls
  var glassM = pm('glass', '#9fd0ff', 0.1, 0.1); glassM.alpha = 0.55;
  [-1, 1].forEach(function (s) {
    var w = box('win' + s, 0.05, 1.1, 1.8, s * 4.44, 1.9, 0.6, glassM); w.rotation.y = 0;
    box('winF' + s, 0.07, 1.2, 0.06, s * 4.44, 1.9, 1.5, legM); box('winF2' + s, 0.07, 1.2, 0.06, s * 4.44, 1.9, -0.3, legM);
  });

  // Tables. Each item opens its own module (main or sub-course).
  var COURSES = [
    { id: 'elektrik', x: -3.05, name: 'Elektrik', col: '#f0b400', items: [
      { t: 'elektrik', n: 'Plag 3-pin', file: 'v_plug_bs1363.glb', dx: -0.35, dz: -0.1, ry: 0.5, hide: ['cover', 'cover_screw'] },
      { t: 'suis', n: 'Litar suis lampu', file: 'v_switch_1way.glb', dx: 0.45, dz: 0.1, ry: 0 },
      { t: 'solar', n: 'Solar PV', file: 'v_pv_panel.glb', dx: -0.85, dz: 1.75, rx: -1.31, ry: 0.55, floor: true },
      { t: 'penjana', n: 'Penjana', file: 'v_generator_portable.glb', size: 0.6, dx: 0.1, dz: -0.85, ry: 0.4, floor: true }] },
    { id: 'aircond', x: 0, name: 'Aircond', col: '#2a9ad8', items: [
      { t: 'aircond', n: 'Tambah gas', file: 'v_ac_indoor.glb', size: 1.3, ry: Math.PI, wall: true },
      { t: 'aircond', n: 'Tolok manifold', file: 'v_manifold_gauge.glb', size: 0.45, dx: -0.55, dz: 0.05, ry: 0 },
      { t: 'aircond', n: 'Remote', file: 'v_remote_ac.glb', size: 0.2, dx: -0.05, dz: -0.15, ry: 0.3 },
      { t: 'filter', n: 'Servis penapis', file: 'v_filter_dirty.glb', size: 0.45, dx: 0.5, dz: 0.1, ry: 0 },
      { t: 'unit', n: 'Unit luar', file: 'v_ac_outdoor_1hp.glb', size: 0.65, dx: 0.6, dz: -0.85, ry: 0, floor: true }] },
    { id: 'automotif', x: 3.05, name: 'Automotif', col: '#e2572f', items: [
      { t: 'automotif', n: 'Tukar minyak', file: 'v_oil_bottle_5w30.glb', size: 0.28, dx: -0.75, dz: 0.1, ry: 0.3 },
      { t: 'busi', n: 'Palam pencucuh', file: 'v_spark_plug_new.glb', dx: -0.45, dz: -0.25, ry: 0 },
      { t: 'bateri', n: 'Bateri', file: 'v_car_battery.glb', size: 0.36, dx: -0.05, dz: 0.1, ry: 0.2 },
      { t: 'enjin', n: 'Rombak enjin', file: 'v_engine_4cyl.glb', size: 0.62, dx: 0.55, dz: 0.1, ry: -0.6 },
      { t: 'tayar', n: 'Tukar tayar', file: 'v_wheel_assembly.glb', dx: -0.55, dz: -0.9, ry: 0.5, floor: true },
      { t: 'dashboard', n: 'Papan pemuka', file: 'v_car_interior.glb', dx: 0.45, dz: -1.35, ry: Math.PI, floor: true }] }
  ];
  var TOP = 0.8, Z = 0.55, TW = 2.0, TD = 1.0;
  function load(c, it) {
    it.c = c; it.meshes = []; it.col = c.col;
    BABYLON.SceneLoader.ImportMeshAsync('', 'models/', it.file, sc).then(function (r) {
      var root = r.meshes[0];
      r.meshes.forEach(function (m) {
        if (it.hide && it.hide.indexOf(m.name) >= 0) m.setEnabled(false);
        if (m.getTotalVertices && m.getTotalVertices() > 0) { sg.addShadowCaster(m); m.receiveShadows = true; m.metadata = { item: it }; it.meshes.push(m); }
      });
      var piv = new BABYLON.TransformNode('piv_' + it.file, sc); root.parent = piv;
      // Real-life size: generated models are in metres, so no scaling.
      piv.rotation.set(it.rx || 0, it.ry || 0, 0);
      var bb = root.getHierarchyBoundingVectors(true);
      var ctr = bb.min.add(bb.max).scale(0.5), x = c.x + (it.dx || 0), z = Z + (it.dz || 0), base = it.floor ? 0.005 : TOP + 0.01;
      if (it.wall) piv.position.set(x - ctr.x, 2.05 - ctr.y, 2.95 - bb.max.z);
      else piv.position.set(x - ctr.x, base - bb.min.y, z - ctr.z);
      bb = root.getHierarchyBoundingVectors(true);
      // Invisible click area so small real-size items (plug, spark plug) are easy to press
      var ext = bb.max.subtract(bb.min), hc = bb.min.add(bb.max).scale(0.5);
      var hit = BABYLON.MeshBuilder.CreateBox('hit_' + it.file, { width: Math.max(ext.x, 0.3), height: Math.max(ext.y, 0.3), depth: Math.max(ext.z, 0.3) }, sc);
      hit.position.copyFrom(hc); hit.visibility = 0; hit.metadata = { item: it }; hit.setParent(piv); it.meshes.push(hit);
      // Small name tag above the item
      if (!it.wall) {
        var tag = textPlane('tag_' + it.file, 0.46, 0.11, [{ t: it.n, s: 260, b: 1 }], 'rgba(255,255,255,0.95)', '#1d3557', x, bb.max.y + 0.1, z);
        tag.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL; tag.metadata = { item: it }; it.meshes.push(tag);
      }
      if (!it.wall) { it.piv = piv; it.y = piv.position.y; it.ry0 = piv.rotation.y; }
    }).catch(function (e) { console.warn('lobby model', it.file, e); });
  }
  COURSES.forEach(function (c) {
    var main = c.items[0], grp = [];
    grp.push(box('top_' + c.id, TW, 0.06, TD, c.x, TOP - 0.03, Z, woodM, true));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (o, k) {
      grp.push(box('leg_' + c.id + k, 0.06, TOP - 0.06, 0.06, c.x + o[0] * (TW / 2 - 0.08), (TOP - 0.06) / 2, Z + o[1] * (TD / 2 - 0.08), legM, true));
    });
    grp.push(box('str_' + c.id, TW, 0.08, 0.02, c.x, TOP - 0.1, Z - TD / 2 - 0.01, pm('c_' + c.id, c.col, 0.5)));
    var sign = textPlane('sign_' + c.id, 1.5, 0.36, [{ t: c.name, s: 200, b: 1 }, { t: 'Tekan alat untuk pilih modul', s: 95 }], c.col, '#ffffff', c.x, 2.4, Z + 0.45);
    sign.billboardMode = BABYLON.Mesh.BILLBOARDMODE_Y;
    if (c.id === 'aircond') { sign.dispose(); sign = textPlane('sign_' + c.id, 1.5, 0.36, [{ t: 'Aircond', s: 200, b: 1 }, { t: 'Tekan unit dinding: tambah gas', s: 95 }], c.col, '#ffffff', c.x, 1.45, 2.85); }
    grp.push(sign);
    grp.forEach(function (m) { m.metadata = { item: main }; });
    c.group = grp;
    c.items.forEach(function (it) { load(c, it); });
  });

  // Two steps: 1) pick a course (camera zooms to its table), 2) pick a tool to open the practical.
  var focus = null, hint = document.getElementById('lhint'), back = document.getElementById('lback');
  var HOME = { a: cam.alpha, b: cam.beta, r: cam.radius, t: cam.target.clone() }, fly = null;
  function flyTo(a, b, r, t) {
    fly = { k: 0, a0: cam.alpha, b0: cam.beta, r0: cam.radius, t0: cam.target.clone(), a: a, b: b, r: r, t: t };
  }
  function setFocus(c) {
    focus = c; setHover(null);
    if (c) {
      flyTo(-Math.PI / 2, 1.1, 2.9, new BABYLON.Vector3(c.x, c.id === 'aircond' ? 1.05 : 0.85, Z - 0.25));
      hint.textContent = 'Langkah 2: ' + c.name + ' - tekan alat untuk masuk amali';
      back.style.display = 'block';
    } else {
      flyTo(HOME.a, HOME.b, HOME.r, HOME.t.clone());
      hint.textContent = 'Langkah 1: tekan meja kursus yang anda mahu';
      back.style.display = 'none';
    }
  }
  back.onclick = function () { setFocus(null); };
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && focus) setFocus(null); });

  var hover = null, hoverMeshes = [];
  function setHover(it) {
    // Overview: a hover marks the whole course. Focused: a hover marks one tool.
    var key = it ? (focus === it.c ? it : it.c) : null;
    if (hover === key) return;
    hoverMeshes.forEach(function (m) { hl.removeMesh(m); });
    hover = key; hoverMeshes = [];
    if (key) {
      var ms = key.items ? key.group.concat.apply(key.group.slice(), key.items.map(function (x) { return x.meshes; })) : key.meshes;
      ms.forEach(function (m) { if (m.isEnabled() && !/^(tag|hit)_/.test(m.name)) { hl.addMesh(m, BABYLON.Color3.FromHexString(it.col)); hoverMeshes.push(m); } });
    }
    cv.style.cursor = key ? 'pointer' : 'default';
  }
  function pickC(x, y) {
    var p = sc.pick(x, y, function (m) { return m.metadata && m.metadata.item && m.isEnabled(); });
    return p && p.hit ? p.pickedMesh.metadata.item : null;
  }
  sc.onPointerObservable.add(function (pi) {
    var it = pickC(sc.pointerX, sc.pointerY);
    if (pi.type === BABYLON.PointerEventTypes.POINTERMOVE) {
      setHover(it);
      if (it) { tip.style.display = 'block'; tip.textContent = focus === it.c ? 'Masuk amali: ' + it.n : 'Pilih kursus: ' + it.c.name; tip.style.left = (sc.pointerX + 14) + 'px'; tip.style.top = (sc.pointerY + 10) + 'px'; }
      else tip.style.display = 'none';
    } else if (pi.type === BABYLON.PointerEventTypes.POINTERTAP && it) {
      if (focus === it.c) location.href = 'course.html?c=' + it.t;
      else setFocus(it.c);
    }
  });
  window.LOBBY = { scene: sc, courses: COURSES, pick: pickC, focus: setFocus };
  var fq = /[?&]focus=(\w+)/.exec(location.search);
  if (fq) COURSES.forEach(function (c) { if (c.id === fq[1]) setFocus(c); });
  if (/lobbytest/.test(location.search)) setTimeout(function () {
    COURSES.forEach(function (c) {
      c.items.forEach(function (it) {
        var m = it.meshes.filter(function (q) { return q.isEnabled() && !/^(tag|hit)_/.test(q.name); })[0];
        if (!m) { console.log('LOBBYTEST ' + it.file + ' NOTLOADED'); return; }
        var p = BABYLON.Vector3.Project(m.getBoundingInfo().boundingBox.centerWorld, BABYLON.Matrix.Identity(), sc.getTransformMatrix(), cam.viewport.toGlobal(eng.getRenderWidth(), eng.getRenderHeight()));
        var got = pickC(p.x, p.y);
        console.log('LOBBYTEST ' + it.file + ' want ' + it.t + ' got ' + (got ? got.t + (got === it ? ' OK' : ' OTHER') : 'NONE'));
      });
    });
  }, 9000);

  var t0 = performance.now();
  sc.onBeforeRenderObservable.add(function () {
    var t = (performance.now() - t0) / 1000;
    if (fly) {
      fly.k = Math.min(1, fly.k + eng.getDeltaTime() / 900);
      var e = fly.k < 0.5 ? 2 * fly.k * fly.k : 1 - Math.pow(-2 * fly.k + 2, 2) / 2;
      cam.alpha = fly.a0 + (fly.a - fly.a0) * e; cam.beta = fly.b0 + (fly.b - fly.b0) * e;
      cam.radius = fly.r0 + (fly.r - fly.r0) * e;
      cam.target.copyFrom(BABYLON.Vector3.Lerp(fly.t0, fly.t, e));
      if (fly.k >= 1) fly = null;
    }
    COURSES.forEach(function (c) {
      c.items.forEach(function (it, i) {
        if (!it.piv) return;
        var h = hover === it;
        it.piv.position.y = it.y + (h ? 0.05 + 0.015 * Math.sin(t * 4) : 0);
        it.piv.rotation.y = it.ry0 + (h ? Math.sin(t * 1.5) * 0.3 : 0);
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
