/* Data-driven practical module. A module is { id, title, objects[], steps[] } (see minilabs.js). */
class Mini {
  constructor(def) {
    this.def = def; this.O = {};
    const lab = this.lab = new Lab({ id: def.id, title: def.title, radius: def.radius || 16, beta: def.beta || 1.05, target: V(...(def.target || [0, 1.4, 0])) });
    const fl = B.MeshBuilder.CreateBox('floor', { width: 36, height: 0.4, depth: 22 }, lab.scene);
    fl.position.y = -0.2; fl.material = lab.mat(def.floor || '#d7e2ef'); fl.isPickable = false;
    (def.objects || []).forEach(o => this.add(o));
    lab.start(def.steps.map(s => this.compile(s)));
  }
  add(o) {
    const lab = this.lab, sc = lab.scene, g = new B.TransformNode('g_' + o.id, sc);
    g.position = V(...(o.pos || [0, 0, 0]));
    const bx = o.box || [(o.size || 1) * 0.5, (o.size || 1) * 0.5, (o.size || 1) * 0.5];
    const ph = o.shape === 'cyl' ? B.MeshBuilder.CreateCylinder('ph_' + o.id, { diameter: bx[0], height: bx[1] }, sc) : B.MeshBuilder.CreateBox('ph_' + o.id, { width: bx[0], height: bx[1], depth: bx[2] }, sc);
    ph.parent = g; ph.position.y = o.bottom ? bx[1] / 2 : 0; if (o.offset) ph.position = V(...o.offset); ph.material = lab.mat(o.color || '#8aa0b8', { spec: 0.3 });
    ph.isPickable = !!o.pick; if (o.pick) lab.pk(ph, o.id);
    const rec = this.O[o.id] = { g, ph, node: null, o, label: null };
    // small parts (terminals, nuts) get a small label sitting right on them, big objects a normal one above
    const small = Math.max(bx[0], bx[1], bx[2]) < 0.6;
    if (o.label) rec.label = lab.label(o.label, V(0, (o.bottom ? bx[1] : bx[1] / 2) + (small ? 0.28 : 0.7), 0), { parent: g, w: (o.lw || 2.4) * (small ? 0.55 : 0.85), h: small ? 0.28 : 0.42 });
    if (o.model) lab.model(o.model, { size: o.size || 1, bottom: !!o.bottom, pos: V(0, 0, 0), parent: g, rotX: o.rot && o.rot[0], rotY: o.rot && o.rot[1], rotZ: o.rot && o.rot[2] }).then(h => {
      if (!h) return; rec.node = h;
      if (o.pick) { ph.visibility = 0.001; } else ph.setEnabled(false);
      if (o.onLoad) o.onLoad(this, rec, h);
    });
    if (o.ghost) ph.visibility = 0.001;
    if (o.hidden) g.setEnabled(false);
    return rec;
  }
  act(a) {
    const lab = this.lab, k = a[0], r = a.slice(1), O = this.O;
    if (k === 'move') { const g = O[r[0]].g, f = g.position.clone(), t = V(...r[1]); lab.anim(r[2] || 800, e => g.position.copyFrom(B.Vector3.Lerp(f, t, e))); }
    else if (k === 'rot') { const g = O[r[0]].g, f = g.rotation.clone(), t = V(...r[1]); lab.anim(r[2] || 800, e => g.rotation.copyFrom(B.Vector3.Lerp(f, t, e))); }
    else if (k === 'spin') { const g = O[r[0]].g, ax = r[1], b = g.rotation[ax]; lab.anim(r[3] || 900, e => { g.rotation[ax] = b + e * r[2] * Math.PI * 2; }); }
    else if (k === 'show') O[r[0]].g.setEnabled(true);
    else if (k === 'hide') O[r[0]].g.setEnabled(false);
    else if (k === 'burst') lab.burst(V(...r[0]), r[1] || '#ffffff', r[2] || 16);
    else if (k === 'glow') { const o = O[r[0]]; if (o.node) lab.glow(o.node, r[1]); else o.ph.material = lab.mat(r[1] ? '#ffe27a' : '#8aa0b8', { em: r[1] ? '#ffd24a' : undefined }); }
    else if (k === 'color') { O[r[0]].ph.material = lab.mat(r[1], { spec: 0.3 }); }
    else if (k === 'text') { const o = O[r[0]]; if (o.label) { lab.hintMeshes.splice(lab.hintMeshes.indexOf(o.label), 1); o.label.dispose(); } o.label = lab.label(r[1], V(0, ((o.o.box || [1, 1, 1])[1]) + 1.0, 0), { parent: o.g, w: o.o.lw || 2.4, h: 0.5, keep: true }); }
    else if (k === 'shake') { const g = O[r[0]].g, y = g.position.y; lab.anim(r[1] || 900, e => { g.position.y = y + Math.sin(e * 80) * 0.04 * (1 - e); }, () => { g.position.y = y; }); }
    else if (k === 'fn') r[0](this);
    else if (k === 'cable') this.cable(r[0], V(...r[1]), V(...r[2]), r[3] || '#2b2f36', r[4] === undefined ? -0.3 : r[4], r[5] || 0.08);
    else if (k === 'flow') this.flow(r[0], r[1] || '#ffb347');
    else if (k === 'drip') this.drip(V(...r[0]), r[1], r[2] || 1500, r[3] || '#d9981b');
    else if (k === 'uncable') { const c = this.C && this.C[r[0]]; if (c) { c.mesh.dispose(); delete this.C[r[0]]; } }
    else if (k === 'scale') { const g = O[r[0]].g, f = g.scaling.clone(), t = V(...r[1]); lab.anim(r[2] || 600, e => g.scaling.copyFrom(B.Vector3.Lerp(f, t, e))); }
  }
  run(list) { (list || []).forEach(a => this.act(a)); }
  /* A cable that grows from a to b along a sagging curve, so every connection the student makes is visible. */
  cable(id, a, b, color, sag, r) {
    this.C = this.C || {};
    const lab = this.lab, m1 = B.Vector3.Lerp(a, b, 0.33).add(V(0, sag, 0)), m2 = B.Vector3.Lerp(a, b, 0.66).add(V(0, sag, 0));
    const full = B.Curve3.CreateCatmullRomSpline([a, m1, m2, b], 12, false).getPoints(), path = full.map(() => full[0].clone());
    const mesh = B.MeshBuilder.CreateTube('c_' + id, { path, radius: r, tessellation: 8, updatable: true }, lab.scene);
    mesh.material = lab.mat(color, { spec: 0.35 }); mesh.isPickable = false;
    this.C[id] = { mesh, pts: full };
    lab.anim(800, e => { const n = Math.floor(e * (full.length - 1)); for (let i = 0; i < full.length; i++) path[i] = full[Math.min(i, n)]; B.MeshBuilder.CreateTube(null, { path, instance: mesh }); }, () => lab.burst(b, '#ffd24a', 6));
  }
  /* Falling droplets, e.g. oil draining from a plug into a drainer. */
  drip(p, y1, ms = 1500, color = '#d9981b') {
    const lab = this.lab, mat = lab.mat(color, { spec: 0.9 }); let acc = 0, life = ms / 1000;
    lab.tickers.push(dt => {
      life -= dt; acc += dt; if (life <= 0) return false;
      while (acc > 0.05) {
        acc -= 0.05; const d = B.MeshBuilder.CreateSphere('drop', { diameter: 0.13 }, lab.scene); d.material = mat; d.isPickable = false;
        d.position.set(p.x + (Math.random() - 0.5) * 0.05, p.y, p.z + (Math.random() - 0.5) * 0.05); let v = 0;
        lab.tickers.push(dt2 => { v += 9 * dt2; d.position.y -= v * dt2; if (d.position.y <= y1) { d.dispose(); return false; } });
      }
    });
  }
  /* Dots that run along cables to show current or gas flowing. */
  flow(ids, color) {
    const lab = this.lab, mat = lab.mat('#000', { em: color });
    [].concat(ids).forEach(id => { const c = this.C && this.C[id]; if (!c) return; for (let k = 0; k < 4; k++) { const d = B.MeshBuilder.CreateSphere('flow', { diameter: 0.15 }, lab.scene); d.material = mat; d.isPickable = false; let t = k / 4; lab.tickers.push(dt => { if (!this.C[id]) { d.dispose(); return false; } t = (t + dt * 0.45) % 1; d.position.copyFrom(c.pts[Math.floor(t * (c.pts.length - 1))]); }); } });
  }
  compile(s) {
    const me = this, bot = ms => (window.BOTSLEEP ? window.BOTSLEEP(ms) : me.lab.wait(ms));
    s = Object.assign({}, s);
    if (s.focus) s.focus = { target: s.focus.target && V(...s.focus.target), radius: s.focus.radius, alpha: s.focus.alpha, beta: s.focus.beta };
    if (s.begin) { const st = s.begin; s.onStart = () => me.run(st); }
    if (s.type === 'choice') {
      const stepRun = s.run;
      s.options = s.options.map(op => Object.assign({}, op, op.run && !op.ok ? { fx: () => me.run(op.run) } : {}));
      if (stepRun || s.options.some(op => op.ok && op.run)) s.onOk = (l, idx) => me.run((s.options[idx] && s.options[idx].run) || stepRun);
    } else if (s.type === 'pick') {
      if (s.run || Object.values(s.targets).some(t => t.run)) s.onOk = (l, id) => me.run(s.targets[id].run || s.run);
    } else if (s.type === 'gauge') {
      const sp = s.spin, ok = s.run, tk = s.tick;
      s.onTick = (l, v) => { if (sp) me.O[sp.id].g.rotation[sp.axis] = v * sp.k; if (tk) tk(me, v); };
      if (ok) s.onOk = () => me.run(ok);
    } else if (s.type === 'seq') {
      const q = s;
      return { short: q.short, title: q.title, q: q.q, hint: q.hint, focus: s.focus, onStart: s.onStart, type: 'custom', want: q.order.slice(),
        run: l => {
          let k = 0; l.say('Klik objek yang ditunjuk anak panah kuning, ikut urutan.', 'info');
          l.markTargets([q.order[0]]);
          l.onPick = id => {
            const want = q.order[k];
            if (id === want) { l.ok((q.msgs && q.msgs[id]) || 'Betul.'); if (q.on && q.on[id]) me.run(q.on[id]); k++; if (k >= q.order.length) { l.onPick = null; l.clearMarks(); l.advance(1300); } else setTimeout(() => l.markTargets([q.order[k]]), 350); }
            else if (q.order.includes(id)) l.bad(q.wrong || 'Urutan salah. Fikir semula langkah seterusnya.', 10);
            else l.bad('Bukan itu.', 5);
          };
        },
        bot: async l => { for (const id of q.order) { (window.BOTCLICK || l.onPick)(id); await bot(900); } } };
    }
    return s;
  }
}
