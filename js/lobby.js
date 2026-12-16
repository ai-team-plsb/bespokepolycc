// Landing page 3D classroom: click an object on a table to open its course.
(function () {
  var cv = document.getElementById('lc'), tip = document.getElementById('ltip');
  if (!cv || !window.BABYLON) return;
  var eng = new BABYLON.Engine(cv, true, { preserveDrawingBuffer: true, stencil: true });
  var sc = new BABYLON.Scene(eng);
  sc.clearColor = new BABYLON.Color4(0.87, 0.91, 0.96, 1);
  var cam = new BABYLON.ArcRotateCamera('cam', -Math.PI / 2, 1.22, 6.6, new BABYLON.Vector3(0, 1.35, 0.8), sc);
  cam.lowerAlphaLimit = -Math.PI / 2 - 0.45; cam.upperAlphaLimit = -Math.PI / 2 + 0.45;
  cam.lowerBetaLimit = 0.9; cam.upperBetaLimit = 1.35;
  cam.lowerRadiusLimit = 4.6; cam.upperRadiusLimit = 7.5; cam.wheelPrecision = 60;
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

  // Tables
  var COURSES = [
    { id: 'elektrik', x: -2.5, name: 'Elektrik', sub: 'Pasang plag 3-pin', col: '#f0b400', file: 'v_plug_bs1363.glb', size: 0.6, hide: ['cover', 'cover_screw'], ry: 0.5 },
    { id: 'aircond', x: 0, name: 'Aircond', sub: 'Semak dan tambah gas', col: '#2a9ad8', file: 'v_ac_indoor.glb', size: 1.4, wall: true, ry: Math.PI,
      extra: { file: 'v_remote_ac.glb', size: 0.45, ry: 0.3 } },
    { id: 'automotif', x: 2.5, name: 'Automotif', sub: 'Tukar minyak enjin', col: '#e2572f', file: 'v_engine_4cyl.glb', size: 1.0, ry: -0.6 }
  ];
  COURSES.forEach(function (c) { c.pivs = []; });
  var TOP = 0.8, Z = 0.55;
  function load(c, spec, wall) {
    BABYLON.SceneLoader.ImportMeshAsync('', 'models/', spec.file, sc).then(function (r) {
      var root = r.meshes[0];
      r.meshes.forEach(function (m) {
        if (spec.hide && spec.hide.indexOf(m.name) >= 0) m.setEnabled(false);
        if (m.getTotalVertices && m.getTotalVertices() > 0) { sg.addShadowCaster(m); m.receiveShadows = true; m.metadata = { course: c }; c.meshes.push(m); }
      });
      var piv = new BABYLON.TransformNode('piv_' + spec.file, sc); root.parent = piv;
      piv.rotation.set(spec.rx || 0, spec.ry || 0, 0);
      var bb = root.getHierarchyBoundingVectors(true), ext = bb.max.subtract(bb.min);
      piv.scaling.setAll(spec.size / Math.max(ext.x, ext.z, wall ? 0 : ext.y));
      bb = root.getHierarchyBoundingVectors(true);
      var ctr = bb.min.add(bb.max).scale(0.5), x = c.x + (spec.dx || 0), z = Z + (spec.dz || 0);
      if (wall) piv.position.set(x - ctr.x, 2.05 - ctr.y, 2.95 - bb.max.z);
      else piv.position.set(x - ctr.x, TOP + 0.01 - bb.min.y, z - ctr.z);
      if (!wall) c.pivs.push({ n: piv, y: piv.position.y, ry: piv.rotation.y });
    }).catch(function (e) { console.warn('lobby model', spec.file, e); });
  }
  COURSES.forEach(function (c) {
    var grp = [];
    var top = box('top_' + c.id, 1.7, 0.06, 0.95, c.x, TOP - 0.03, Z, woodM, true); grp.push(top);
    [[-0.78, -0.4], [0.78, -0.4], [-0.78, 0.4], [0.78, 0.4]].forEach(function (o, k) {
      grp.push(box('leg_' + c.id + k, 0.06, TOP - 0.06, 0.06, c.x + o[0], (TOP - 0.06) / 2, Z + o[1], legM, true));
    });
    var stripe = box('str_' + c.id, 1.7, 0.08, 0.02, c.x, TOP - 0.1, Z - 0.48, pm('c_' + c.id, c.col, 0.5)); grp.push(stripe);
    var sign = textPlane('sign_' + c.id, 1.6, 0.42, [{ t: c.name, s: 190, b: 1 }, { t: c.sub, s: 120 }], c.col, '#ffffff', c.x, c.wall ? 1.55 : 1.75, c.wall ? 2.7 : Z + 0.3);
    if (!c.wall) sign.billboardMode = BABYLON.Mesh.BILLBOARDMODE_Y;
    grp.push(sign);
    c.meshes = grp;
    grp.forEach(function (m) { m.metadata = { course: c }; });
    load(c, c, !!c.wall);
    if (c.extra) load(c, c.extra, false);
  });

  var hover = null;
  function setHover(c) {
    if (hover === c) return;
    if (hover) hover.meshes.forEach(function (m) { if (m instanceof BABYLON.Mesh) hl.removeMesh(m); });
    hover = c;
    if (c) c.meshes.forEach(function (m) { if (m instanceof BABYLON.Mesh && m.isEnabled()) hl.addMesh(m, BABYLON.Color3.FromHexString(c.col)); });
    cv.style.cursor = c ? 'pointer' : 'default';
  }
  function pickC(x, y) {
    var p = sc.pick(x, y, function (m) { return m.metadata && m.metadata.course && m.isEnabled(); });
    return p && p.hit ? p.pickedMesh.metadata.course : null;
  }
  sc.onPointerObservable.add(function (pi) {
    var c = pickC(sc.pointerX, sc.pointerY);
    if (pi.type === BABYLON.PointerEventTypes.POINTERMOVE) {
      setHover(c);
      if (c) { tip.style.display = 'block'; tip.textContent = 'Masuk: ' + c.name; tip.style.left = (sc.pointerX + 14) + 'px'; tip.style.top = (sc.pointerY + 10) + 'px'; }
      else tip.style.display = 'none';
    } else if (pi.type === BABYLON.PointerEventTypes.POINTERTAP && c) {
      location.href = 'course.html?c=' + c.id;
    }
  });
  window.LOBBY = { scene: sc, courses: COURSES, pick: pickC };
  if (/lobbytest/.test(location.search)) setTimeout(function () {
    COURSES.forEach(function (c) {
      c.meshes.filter(function (m) { return m.name.indexOf('_') < 0 || /v_|piv/.test(m.parent && m.parent.name || '') || m.getTotalVertices() > 0 && !/^(top|leg|str|sign)_/.test(m.name); }).slice(0, 3).forEach(function (m) {
        var p = BABYLON.Vector3.Project(m.getBoundingInfo().boundingBox.centerWorld, BABYLON.Matrix.Identity(), sc.getTransformMatrix(), cam.viewport.toGlobal(eng.getRenderWidth(), eng.getRenderHeight()));
        var got = pickC(p.x, p.y);
        console.log('LOBBYTEST ' + c.id + ' ' + m.name + ' -> ' + (got ? got.id : 'NONE'));
      });
    });
  }, 8000);

  var t0 = performance.now();
  sc.onBeforeRenderObservable.add(function () {
    var t = (performance.now() - t0) / 1000;
    COURSES.forEach(function (c, i) {
      var h = hover === c ? 1 : 0;
      c.pivs.forEach(function (p) {
        p.n.position.y = p.y + (h ? 0.04 + 0.015 * Math.sin(t * 4) : 0);
        p.n.rotation.y = p.ry + (h ? Math.sin(t * 1.5) * 0.25 : Math.sin(t * 0.5 + i) * 0.08);
      });
    });
  });
  eng.runRenderLoop(function () { sc.render(); });
  window.addEventListener('resize', function () { eng.resize(); });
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
