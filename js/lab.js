'use strict';
const B = BABYLON, $ = s => document.querySelector(s);
const V = (x, y, z) => new B.Vector3(x, y, z);
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

class Lab {
  constructor(cfg) {
    this.cfg = cfg; this.score = 100; this.mistakes = []; this.i = -1; this.locked = false;
    this.tickers = []; this.hintMeshes = []; this.onPick = null; this.cur = null; this.sel = null; this.hover = null; this.steps = [];
    const canvas = this.canvas = $('#c');
    const engine = this.engine = new B.Engine(canvas, true, { stencil: true });
    const sc = this.scene = new B.Scene(engine);
    sc.clearColor = new B.Color4(0.9, 0.95, 1, 1);
    const cam = this.cam = new B.ArcRotateCamera('cam', -Math.PI / 2, cfg.beta || 1.0, cfg.radius || 12, cfg.target || V(0, 0.5, 0), sc);
    cam.attachControl(canvas, true);
    cam.wheelPrecision = 35; cam.lowerRadiusLimit = 3; cam.upperRadiusLimit = 40;
    cam.lowerBetaLimit = 0.15; cam.upperBetaLimit = 1.5; cam.panningSensibility = 0;
    const h = new B.HemisphericLight('h', V(0.3, 1, -0.2), sc); h.intensity = 0.85;
    const d = new B.DirectionalLight('d', V(-0.4, -1, 0.5), sc); d.intensity = 0.6; d.position = V(8, 22, -10);
    const sg = this.sg = new B.ShadowGenerator(1024, d); sg.useBlurExponentialShadowMap = true; sg.blurKernel = 14; sg.setDarkness(0.45);
    window.LAB = this;
    window.addEventListener('resize', () => engine.resize());
    this.manual = /[?&]bot/.test(location.search);
    sc.onBeforeRenderObservable.add(() => { if (!this.manual) this.tickAll(Math.min(0.1, engine.getDeltaTime() / 1000)); });
    sc.onPointerObservable.add(pi => {
      if (pi.type === B.PointerEventTypes.POINTERMOVE) {
        const m = this.pickAt(sc.pointerX, sc.pointerY);
        if (m !== this.hover) {
          if (this.hover && this.hover !== this.sel) this.hover.renderOutline = false;
          this.hover = m;
          if (m && m !== this.sel) { m.renderOutline = true; m.outlineWidth = 0.05; m.outlineColor = new B.Color3(0.1, 0.65, 1); }
          canvas.style.cursor = m ? 'pointer' : 'grab';
        }
      } else if (pi.type === B.PointerEventTypes.POINTERTAP) {
        if (this.locked || !this.onPick) return;
        const m = this.pickAt(sc.pointerX, sc.pointerY);
        if (m) this.onPick(m.metadata.id, m);
      }
    });
    engine.runRenderLoop(() => sc.render());
    $('#ctitle').textContent = cfg.title;
    $('#restart').onclick = $('#rretry').onclick = () => location.reload();
    $('#hints').onchange = () => this.applyHints();
  }

  /* ---------- helpers ---------- */
  mat(h, o = {}) {
    const m = new B.StandardMaterial('m' + Math.random(), this.scene);
    m.diffuseColor = B.Color3.FromHexString(h);
    const s = o.spec === undefined ? 0.15 : o.spec; m.specularColor = new B.Color3(s, s, s);
    if (o.em) m.emissiveColor = B.Color3.FromHexString(o.em);
    if (o.alpha !== undefined) m.alpha = o.alpha;
    return m;
  }
  stripeMat(a, b) {
    const t = new B.DynamicTexture('st', { width: 128, height: 128 }, this.scene, false);
    const g = t.getContext(); g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.fillStyle = b;
    for (let i = 0; i < 128; i += 32) g.fillRect(i, 0, 16, 128);
    t.update();
    const m = new B.StandardMaterial('stm', this.scene); m.diffuseTexture = t; m.specularColor = new B.Color3(0.15, 0.15, 0.15); return m;
  }
  label(text, pos, o = {}) {
    const w = o.w || 2.2, h = o.h || 0.55, W = 512, H = Math.round(512 * h / w);
    const t = new B.DynamicTexture('lb', { width: W, height: H }, this.scene, false);
    const g = t.getContext();
    g.fillStyle = o.bg || 'rgba(12,44,100,0.92)'; rr(g, 0, 0, W, H, H / 2); g.fill();
    g.fillStyle = o.color || '#fff'; let fs = Math.round(H * 0.5); g.font = 'bold ' + fs + 'px Arial'; while (g.measureText(text).width > W * 0.88 && fs > 10) { fs -= 2; g.font = 'bold ' + fs + 'px Arial'; } g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, W / 2, H / 2 + 2); t.hasAlpha = true; t.update();
    const p = B.MeshBuilder.CreatePlane('lbl', { width: w, height: h }, this.scene);
    p.position = pos; p.billboardMode = B.Mesh.BILLBOARDMODE_ALL; p.isPickable = false;
    const m = new B.StandardMaterial('lm', this.scene); m.emissiveTexture = t; m.opacityTexture = t; m.disableLighting = true; m.backFaceCulling = false;
    p.material = m; if (o.parent) p.parent = o.parent; if (!o.keep) this.hintMeshes.push(p);
    return p;
  }
  pk(mesh, id) { mesh.metadata = { id }; return mesh; }
  /* Pick under the pointer. Big objects (a car, a lift) must never block a small part the step asks for (a drain plug),
     so when the current step names what it wants, the nearest WANTED object along the ray wins. */
  pickAt(x, y) {
    const hits = (this.scene.multiPick(x, y, m => !!(m.metadata && m.metadata.id) && m.isEnabled() && m.isVisible) || []).filter(h => h.hit).sort((a, b) => a.distance - b.distance);
    if (!hits.length) return null;
    const want = this.cur && this.cur.want;
    if (want && want.length) {
      const prim = this.cur.wantPrimary || want, id = h => h.pickedMesh.metadata.id;
      const w = hits.find(h => prim.indexOf(id(h)) >= 0) || hits.find(h => want.indexOf(id(h)) >= 0);
      return w ? w.pickedMesh : null;
    }
    return hits[0].pickedMesh;
  }
  tickAll(dt) { for (const f of this.tickers.slice()) { if (f(dt) === false) { const k = this.tickers.indexOf(f); if (k >= 0) this.tickers.splice(k, 1); } } }
  simulate(ms) { for (let t = 0; t < ms; t += 33) this.tickAll(0.033); }
  wait(ms) { return new Promise(res => { const t0 = performance.now(); const f = () => (performance.now() - t0 >= ms ? res() : requestAnimationFrame(f)); f(); }); }
  cast(m) { if (m && m.getTotalVertices && m.getTotalVertices() > 0 && !/^(lbl|sp|shell|puddle|oil|stream|drop|mist)/.test(m.name)) this.sg.addShadowCaster(m); }
  focus(f) {
    const c = this.cam, t0 = c.target.clone(), r0 = c.radius, a0 = c.alpha, b0 = c.beta;
    const t1 = f.target || t0, r1 = f.radius || r0, a1 = f.alpha === undefined ? a0 : f.alpha, b1 = f.beta === undefined ? b0 : f.beta;
    this.anim(1200, k => { c.setTarget(B.Vector3.Lerp(t0, t1, k), false, false, true); c.radius = r0 + (r1 - r0) * k; c.alpha = a0 + (a1 - a0) * k; c.beta = b0 + (b1 - b0) * k; });
  }
  // Load an embedded .glb, fit to o.size (longest side), place at o.pos. Resolves to a node, or null on failure.
  model(name, o = {}) {
    return new Promise(res => {
      try {
        if (!B.SceneLoader) return res(null);
        let root = 'models/', file = name + '.glb', url = null;
        if (window.GLB && GLB[name]) {
          const bin = atob(GLB[name]), u = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          url = URL.createObjectURL(new Blob([u])); root = ''; file = url;
        }
        B.SceneLoader.ImportMeshAsync('', root, file, this.scene, null, '.glb').then(r => {
          let mn = V(1e9, 1e9, 1e9), mx = V(-1e9, -1e9, -1e9);
          r.meshes.forEach(m => {
            if (m.getTotalVertices && m.getTotalVertices() > 0) {
              m.computeWorldMatrix(true); const b = m.getBoundingInfo().boundingBox;
              mn = B.Vector3.Minimize(mn, b.minimumWorld); mx = B.Vector3.Maximize(mx, b.maximumWorld);
            }
            m.isPickable = false; this.cast(m);
          });
          const sz = mx.subtract(mn), k = (o.size || 1) / Math.max(sz.x, sz.y, sz.z), c = mn.add(mx).scale(0.5);
          const outer = new B.TransformNode('m_' + name, this.scene), inner = new B.TransformNode('mi_' + name, this.scene);
          inner.parent = outer; r.meshes[0].parent = inner; inner.scaling.setAll(k);
          inner.position.set(-c.x * k, o.bottom ? -mn.y * k : -c.y * k, -c.z * k);
          if (o.pos) outer.position.copyFrom(o.pos);
          if (o.rotY) outer.rotation.y = o.rotY;
          if (o.rotX) outer.rotation.x = o.rotX;
          if (o.rotZ) outer.rotation.z = o.rotZ;
          if (o.parent) outer.parent = o.parent;
          if (url) URL.revokeObjectURL(url); res(outer);
        }).catch(() => res(null));
      } catch (e) { res(null); }
    });
  }
  modelAny(names, o) { return names.reduce((pr, n) => pr.then(h => h || this.model(n, o)), Promise.resolve(null)); }
  glow(node, on) {
    node.getChildMeshes().forEach(m => {
      const mt = m.material; if (!mt) return;
      if (mt.albedoColor) mt.albedoColor = on ? new B.Color3(1, 1, 1) : new B.Color3(0.55, 0.55, 0.55);
      if (mt.emissiveColor) mt.emissiveColor = on ? new B.Color3(0.7, 0.6, 0.1) : new B.Color3(0, 0, 0);
    });
  }
  anim(ms, fn, done) {
    let t = 0;
    this.tickers.push(dt => {
      t += dt * 1000; const k = Math.min(1, t / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      fn(e); if (k >= 1) { if (done) done(); return false; }
    });
  }
  wpos(local, node) { return B.Vector3.TransformCoordinates(local, node.getWorldMatrix()); }
  burst(p, color = '#ffcc33', n = 26) {
    const m = this.mat('#000000', { em: color });
    for (let i = 0; i < n; i++) {
      const s = B.MeshBuilder.CreateBox('sp', { size: 0.09 }, this.scene);
      s.material = m; s.position = p.clone(); s.isPickable = false;
      const v = V((Math.random() - 0.5) * 5, Math.random() * 5 + 1, (Math.random() - 0.5) * 5); let life = 0.8;
      this.tickers.push(dt => { life -= dt; v.y -= 9 * dt; s.position.addInPlace(v.scale(dt)); if (life <= 0) { s.dispose(); return false; } });
    }
  }
  cpath(S, E, sag) {
    const m1 = B.Vector3.Lerp(S, E, 0.33).add(V(0, sag, 0)), m2 = B.Vector3.Lerp(S, E, 0.66).add(V(0, sag, 0));
    return B.Curve3.CreateCatmullRomSpline([S, m1, m2, E], 10, false).getPoints();
  }
  makeCable(id, r, S, F, sag, material) {
    const mesh = B.MeshBuilder.CreateTube(id, { path: this.cpath(S, F, sag), radius: r, tessellation: 10, updatable: true }, this.scene);
    mesh.metadata = { id }; if (material) mesh.material = material;
    return { id, mesh, S, F, sag };
  }
  cableSet(c, E) { B.MeshBuilder.CreateTube(null, { path: this.cpath(c.S, E, c.sag), instance: c.mesh }); }
  cableMove(c, from, to, ms, done) { this.anim(ms, t => this.cableSet(c, B.Vector3.Lerp(from, to, t)), done); }
  select(m) {
    if (this.sel) this.sel.renderOutline = false;
    this.sel = m;
    if (m) { m.renderOutline = true; m.outlineWidth = 0.06; m.outlineColor = new B.Color3(1, 0.8, 0); }
  }
  applyHints() { const on = $('#hints').checked; document.body.classList.toggle('nohint', !on); this.hintMeshes.forEach(m => m.setEnabled(on)); }

  /* ---------- feedback ---------- */
  say(msg, type = 'info') { const t = $('#toast'); t.className = type; t.textContent = msg; }
  flash(k) { const f = $('#flash'); f.className = ''; void f.offsetWidth; f.className = k; }
  ok(msg) { this.say('\u2714 ' + msg, 'ok'); this.flash('good'); }
  warn(msg) { this.say('\u26A0 ' + msg, 'warn'); }
  bad(msg, pen = 10) {
    this.score = Math.max(0, this.score - pen); $('#score').textContent = this.score;
    this.mistakes.push(msg); this.say('\u2716 ' + msg + '  (-' + pen + ' markah)', 'bad'); this.flash('bad');
  }

  /* ---------- step engine ---------- */
  start(steps) {
    this.steps = steps; this.renderSteps(); this.applyHints();
    this.scene.meshes.forEach(m => { if (/^(table|floor|wall)$/.test(m.name)) m.receiveShadows = true; else this.cast(m); });
    this.next();
  }
  renderSteps() {
    const ol = $('#steps'); ol.innerHTML = '';
    this.steps.forEach((s, k) => { const li = document.createElement('li'); li.textContent = (k + 1) + '. ' + s.short; li.className = k < this.i ? 'done' : (k === this.i ? 'now' : ''); ol.appendChild(li); });
  }
  advance(ms = 1000) { this.locked = true; setTimeout(() => { this.locked = false; this.next(); }, ms); }
  next() {
    this.i++; this.onPick = null; $('#opts').innerHTML = ''; this.clearMarks();
    if (this.i >= this.steps.length) return this.finish();
    const s = this.cur = this.steps[this.i]; this.renderSteps(); if (s.focus) this.focus(s.focus); if (s.onStart) s.onStart(this);
    $('#stitle').textContent = 'Langkah ' + (this.i + 1) + ': ' + s.title;
    $('#q').textContent = s.q; $('#hint').textContent = s.hint ? '\uD83D\uDCA1 ' + s.hint : '';
    if (s.type === 'info') { const b = document.createElement('button'); b.className = 'primary'; b.textContent = s.button || 'Mula amali'; b.onclick = () => this.advance(0); $('#opts').appendChild(b); this.say('Baca arahan dan tekan butang untuk mula.', 'info'); }
    else if (s.type === 'choice') { this.say('Pilih jawapan yang betul.', 'info'); this.choices(s); }
    else if (s.type === 'pick') { this.say('Klik objek dalam paparan 3D.', 'info'); this.pickStep(s); }
    else if (s.type === 'gauge') { this.say('Tekan butang, kemudian berhenti pada masa yang tepat.', 'info'); this.gaugeStep(s); }
    else if (s.type === 'custom') { s.run(this, s); }
  }
  choices(s) {
    const o = $('#opts');
    s.options.forEach((op, idx) => {
      const b = document.createElement('button'); b.className = 'opt'; b.textContent = op.label;
      b.onclick = () => {
        if (this.locked || b.disabled) return;
        if (op.ok) { b.classList.add('good'); [...o.children].forEach(x => x.disabled = true); this.ok(op.msg); if (s.onOk) s.onOk(this, idx); this.advance(s.after || 1200); }
        else { b.classList.add('badopt'); b.disabled = true; this.bad(op.msg, op.pen || 10); if (op.fx) op.fx(this); }
      };
      o.appendChild(b);
    });
  }
  /* A bouncing yellow arrow over the object the student must click next, so the instruction is never a guessing game. */
  clearMarks() { (this.marks || []).forEach(k => { k.cone.dispose(); k.dead = true; }); this.marks = []; }
  markTargets(ids) {
    this.clearMarks();
    const mat = this._markMat || (this._markMat = (() => { const m = new B.StandardMaterial('markM', this.scene); m.emissiveColor = new B.Color3(1, 0.82, 0.1); m.disableLighting = true; return m; })());
    ids.forEach(id => {
      const mesh = this.scene.meshes.find(m => m.metadata && m.metadata.id === id && m.isEnabled()); if (!mesh) return;
      mesh.computeWorldMatrix(true); const bb = mesh.getBoundingInfo().boundingBox, ext = bb.extendSizeWorld;
      const s = Math.min(0.9, Math.max(0.28, Math.max(ext.x, ext.y, ext.z) * 0.7));
      const cone = B.MeshBuilder.CreateCylinder('mark', { diameterTop: 0, diameterBottom: s * 0.7, height: s, tessellation: 16 }, this.scene);
      cone.rotation.x = Math.PI; cone.material = mat; cone.isPickable = false; cone.renderingGroupId = 1;
      const k = { cone, mesh, s, t: 0, dead: false }; this.marks.push(k);
      const place = () => {
        k.mesh.computeWorldMatrix(true); const b = k.mesh.getBoundingInfo().boundingBox; cone.setEnabled(k.mesh.isEnabled() && $('#hints').checked);
        cone.position.set(b.centerWorld.x, b.maximumWorld.y + k.s * 0.9 + Math.abs(Math.sin(k.t * 4)) * k.s * 0.6, b.centerWorld.z);
      };
      place();
      this.tickers.push(dt => { if (k.dead) return false; k.t += dt; place(); });
    });
  }
  pickStep(s) {
    this.markTargets(Object.keys(s.targets));
    if (!s.want) { s.wantPrimary = Object.keys(s.targets); s.want = s.wantPrimary.concat(Object.keys(s.wrong || {})); }
    this.onPick = id => {
      const t = s.targets[id];
      if (t) { this.onPick = null; this.clearMarks(); this.ok(t.msg); if (s.onOk) s.onOk(this, id); this.advance(s.after || 1200); }
      else { const m = (s.wrong && s.wrong[id]) || 'Bukan itu. Baca arahan dan cuba lagi.'; this.bad(m, 5); }
    };
  }
  gaugeStep(s) {
    const o = $('#opts');
    o.innerHTML = '<div class="gbar"><i class="zone" style="left:' + (s.lo / s.max * 100) + '%;width:' + ((s.hi - s.lo) / s.max * 100) + '%"></i><i class="fill"></i></div><div class="gv"><b id="gval">0</b> ' + s.unit + '</div><button class="primary" id="gbtn">' + s.openLabel + '</button>';
    const fill = o.querySelector('.fill'), gv = $('#gval'), btn = $('#gbtn');
    let v = s.start || 0, run = false;
    const upd = () => { fill.style.width = (v / s.max * 100) + '%'; gv.textContent = v.toFixed(s.dec === undefined ? 0 : s.dec); if (s.onTick) s.onTick(this, v); };
    const evaluate = () => {
      run = false; btn.textContent = s.openLabel;
      if (v >= s.lo && v <= s.hi) { btn.disabled = true; this.ok(s.okMsg); if (s.onOk) s.onOk(this); this.advance(s.after || 1300); }
      else if (v < s.lo) { this.warn(s.lowMsg); }
      else { this.bad(s.highMsg, 15); v = s.start || 0; upd(); if (s.onFail) s.onFail(this); }
    };
    upd();
    this.tickers.push(dt => {
      if (this.cur !== s) return false;
      if (run) { v += s.rate * dt; if (v >= s.max) { v = s.max; upd(); evaluate(); return; } upd(); }
    });
    btn.onclick = () => { if (this.locked || btn.disabled) return; if (!run) { run = true; btn.textContent = s.stopLabel; } else evaluate(); };
  }
  finish() {
    $('#steps').querySelectorAll('li').forEach(li => li.className = 'done');
    const sc = this.score, g = sc >= 90 ? 'Cemerlang \u2B50' : sc >= 70 ? 'Baik' : sc >= 50 ? 'Lulus' : 'Perlu diulang';
    $('#rscore').textContent = sc; $('#rgrade').textContent = g;
    const ul = $('#rlist'); ul.innerHTML = this.mistakes.length ? '' : '<li style="color:#0b6b3a">Tiada kesilapan. Kerja kemas dan selamat.</li>';
    this.mistakes.forEach(m => { const li = document.createElement('li'); li.textContent = m; ul.appendChild(li); });
    try {
      const k = 'polycc.' + this.cfg.id, old = JSON.parse(localStorage.getItem(k) || '{}');
      localStorage.setItem(k, JSON.stringify({ done: true, best: Math.max(old.best || 0, sc), tries: (old.tries || 0) + 1 }));
    } catch (e) { }
    if (!/[?&]nomodal/.test(location.search)) $('#result').hidden = false;
  }
}
