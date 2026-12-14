(function () {
  const lab = new Lab({ id: 'automotif', title: 'Teknologi Automotif: Tukar Minyak Enjin & Penapis', radius: 19, beta: 1.2, target: V(-0.5, 1.4, 0) });
  const good = (label, msg, extra) => Object.assign({ label, msg, ok: true }, extra), bad = (label, msg, extra) => Object.assign({ label, msg }, extra);
  const sc = lab.scene, sleep = ms => (window.BOTSLEEP ? window.BOTSLEEP(ms) : lab.wait(ms));
  const floor = B.MeshBuilder.CreateBox('floor', { width: 30, height: 0.4, depth: 16 }, sc);
  floor.position.y = -0.2; floor.material = lab.mat('#cfd9e6'); floor.isPickable = false;
  const mk = (n, w, h, d, x, y, z, col, parent) => { const m = B.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, sc); m.position.set(x, y, z); m.material = lab.mat(col); m.isPickable = false; if (parent) m.parent = parent; return m; };
  const cyl = (n, dia, h, x, y, z, col, parent) => { const m = B.MeshBuilder.CreateCylinder(n, { diameter: dia, height: h }, sc); m.position.set(x, y, z); m.material = lab.mat(col, { spec: 0.4 }); m.isPickable = false; if (parent) m.parent = parent; return m; };

  // car (raised as one unit): rails, engine bay parts, plus a see-through GLB body
  const car = new B.TransformNode('car', sc);
  mk('railA', 9.5, 0.3, 0.3, -0.2, 0.9, -1.7, '#8d99aa', car); mk('railB', 9.5, 0.3, 0.3, -0.2, 0.9, 1.7, '#8d99aa', car);
  const shell = mk('shell', 9.5, 1.6, 3.6, -0.2, 1.9, 0, '#3f78c4', car); shell.material = lab.mat('#3f78c4', { alpha: 0.18 });
  const wheels = [[-3.4, -1.9], [-3.4, 1.9], [2.6, -1.9], [2.6, 1.9]].map(([x, z], k) => { const w = cyl('wheel' + k, 1.7, 0.6, x, 0.85, z, '#22262d', car); w.rotation.x = Math.PI / 2; lab.model('tire', { size: 1.8, pos: V(x, 0.85, z), parent: car, rotY: Math.PI / 2 }).then(h => { if (h) w.setEnabled(false); }); return w; });
  const blockMesh = mk('block', 3.2, 1.5, 2.0, -1.2, 2.1, 0, '#6a7586', car); blockMesh.material = lab.mat('#6a7586', { spec: 0.5 });
  lab.model('four-cylinder-car-engine', { size: 3.4, pos: V(-1.2, 2.1, 0), parent: car }).then(h => { if (h) blockMesh.setEnabled(false); });
  mk('sump', 3.0, 0.5, 1.8, -1.2, 1.15, 0, '#3b4452', car).material = lab.mat('#3b4452', { spec: 0.5 });
  const plug = cyl('plug', 0.42, 0.3, -1.2, 0.75, 0, '#e5e9ef', car); lab.pk(plug, 'plug'); plug.isPickable = true;
  const filter = cyl('filter', 0.95, 1.2, 0.8, 1.4, 0, '#e8832a', car); lab.pk(filter, 'filter'); filter.isPickable = true;
  const cap = cyl('cap', 0.7, 0.25, -1.9, 2.95, 0, '#d5a21a', car);
  lab.label('Plag minyak', V(-1.2, 0.45, -1.2), { w: 1.9, h: 0.5 });
  lab.label('Penapis minyak', V(0.8, 2.6, -1.2), { w: 2.3, h: 0.5 });
  lab.model('carbattery', { size: 1.1, bottom: true, pos: V(1.9, 1.3, 0.8), parent: car });
  lab.model('car', { size: 9.8, bottom: true, pos: V(-0.2, 0, 0), parent: car, rotY: Math.PI / 2 }).then(h => {
    if (!h) return;
    h.getChildMeshes().forEach(m => { lab.sg.removeShadowCaster(m); if (m.material) { m.material.alpha = 0.3; m.material.transparencyMode = 2; } });
    shell.setEnabled(false); wheels.forEach(w => w.setEnabled(false));
  });

  // jack + stands
  const jackBase = mk('jackbase', 1.6, 0.35, 1.1, 4.4, 0.18, -2.6, '#c9382f');
  const ram = cyl('ram', 0.35, 1.0, 4.4, 0.8, -2.6, '#c5ccd6'); ram.scaling.y = 0.5; ram.position.y = 0.55;
  const stands = [-3.9, 3.0].map((x, k) => { const s = cyl('stand' + k, 0.5, 1.7, x, 0.85, -2.4, '#e0a31a'); s.setEnabled(false); return s; });

  lab.pk(jackBase, 'jack'); jackBase.isPickable = true; ram.metadata = { id: 'jack' }; ram.isPickable = true;
  stands.forEach((s, k) => { lab.pk(s, 'stand' + k); s.isPickable = true; });
  let usedLift = false;

  // basin and oil
  const basin = cyl('basin', 2.3, 0.4, 7.2, 0.2, -3, '#4d5968');
  const oil = cyl('oil', 2.0, 0.3, 7.2, 0.12, -3, '#d9981b'); oil.scaling.y = 0.01; oil.setEnabled(false); oil.material = lab.mat('#d9981b', { spec: 0.8 });
  const stream = cyl('stream', 0.14, 1.0, -1.2, 0.0, 0, '#d9981b'); stream.setEnabled(false);
  const puddle = B.MeshBuilder.CreateDisc('puddle', { radius: 1.3, tessellation: 32 }, sc); puddle.rotation.x = Math.PI / 2; puddle.position.set(-1.2, 0.03, 0); puddle.material = lab.mat('#b07a12'); puddle.setEnabled(false); puddle.isPickable = false;

  // dashboard + start
  mk('dash', 2.8, 1.5, 0.3, -8.4, 1.5, 0.2, '#2a303a');
  const lamp = B.MeshBuilder.CreateDisc('lamp', { radius: 0.3 }, sc); lamp.position.set(-9.2, 2.0, -0.02); lamp.material = lab.mat('#000', { em: '#ff2d2d' }); lamp.isPickable = false;
  lab.label('Lampu minyak', V(-9.2, 2.9, -0.3), { w: 2.2, h: 0.5 });
  const startBtn = cyl('start', 0.8, 0.25, -7.6, 1.5, -0.1, '#22b86a'); startBtn.rotation.x = Math.PI / 2; startBtn.isPickable = true; lab.pk(startBtn, 'start');
  lab.label('START', V(-7.6, 0.7, -0.4), { w: 1.4, h: 0.45 });
  lab.model('speedo', { size: 1.5, pos: V(-8.9, 1.5, -0.2), rotX: -Math.PI / 2 });
  lab.model('steering', { size: 1.7, pos: V(-8.4, 0.7, -1.4), rotX: -0.6 });

  // GLB tools and props
  let wrench = null, jug = null;
  const wrenchHome = V(-4.0, 0, -4.0);
  lab.model('toolbox', { size: 1.9, bottom: true, pos: V(-5.6, 0, -3.3), rotY: 0.3 });
  lab.model('wrench', { size: 1.6, bottom: true, pos: wrenchHome, rotY: 0.8 }).then(h => { wrench = h; });
  lab.model('sparkplug', { size: 1.3, bottom: true, pos: V(-4.6, 0, -5.2), rotZ: 1.2 });
  lab.model('jumper', { size: 2.2, bottom: true, pos: V(-6.9, 0, -4.9), rotY: 0.5 });
  lab.model('tire', { size: 2.0, bottom: true, pos: V(-9.2, 0, 3.6), rotY: 0.3 });
  lab.model('two-post-car-lift', { size: 7.5, bottom: true, pos: V(9.5, 0, 5.0), rotY: Math.PI / 2 }).then(h => { if (h) lab.label('Lif kereta dua tiang', V(9.5, 5.2, 5.0), { w: 2.8, h: 0.5 }); });
  lab.model('engine-hoist-crane', { size: 5.0, bottom: true, pos: V(-9.5, 0, 5.2), rotY: 0.6 }).then(h => { if (h) lab.label('Kren enjin', V(-9.5, 4.2, 5.2), { w: 2.0, h: 0.5 }); });
  lab.model('red-oil-drum', { size: 2.6, bottom: true, pos: V(9.6, 0, -3.8) }).then(h => { if (h) lab.label('Tong minyak terpakai', V(9.6, 3.4, -3.8), { w: 3.0, h: 0.5 }); });
  const jugHome = V(5.6, 0, 0.9);
  lab.modelAny(['oil-can', 'gascan'], { size: 1.6, bottom: true, pos: jugHome }).then(h => { jug = h; });
  lab.label('Minyak 5W-30', V(5.6, 2.3, 0.9), { w: 2.0, h: 0.5 });

  const move = (n, to, ms, done) => { if (!n) return done && done(); const from = n.position.clone(); lab.anim(ms, t => n.position.copyFrom(B.Vector3.Lerp(from, to, t)), done); };
  const dropMat = lab.mat('#d9981b', { spec: 0.9, em: '#5a3a00' });
  // droplets falling from the sump plug into the basin
  const drip = (x, y0, y1, ms) => {
    let acc = 0, life = ms / 1000;
    lab.tickers.push(dt => {
      life -= dt; acc += dt; if (life <= 0) return false;
      while (acc > 0.06) { acc -= 0.06; const d = B.MeshBuilder.CreateSphere('drop', { diameter: 0.14 }, sc); d.material = dropMat; d.isPickable = false; d.position.set(x + (Math.random() - 0.5) * 0.06, y0, (Math.random() - 0.5) * 0.06); let v = 0; lab.tickers.push(dt2 => { v += 9 * dt2; d.position.y -= v * dt2; if (d.position.y <= y1) { d.dispose(); return false; } }); }
    });
  };
  const smoke = (p, n) => { for (let i = 0; i < n; i++) setTimeout(() => { const m = B.MeshBuilder.CreateSphere('mist', { diameter: 0.3 }, sc); m.material = lab.mat('#9aa2ad', { alpha: 0.5 }); m.position.copyFrom(p); m.isPickable = false; let life = 1.2; lab.tickers.push(dt => { life -= dt; m.position.x += dt * 1.6; m.position.y += dt * 0.5; m.scaling.setAll(1 + (1.2 - life) * 3); m.visibility = Math.max(0, life / 1.2); if (life <= 0) { m.dispose(); return false; } }); }, i * 120); };

  let lastPour = -1e9; const pour = cyl('pour', 0.12, 1.0, 0, 0, 0, '#d9981b'); pour.setEnabled(false);
  lab.tickers.push(() => { pour.setEnabled(performance.now() - lastPour < 160); });

  const steps = [
    { short: 'Mula', type: 'info', title: 'Pengenalan', q: 'Kereta pelanggan sampai untuk servis. Tukar minyak enjin dan penapis minyak ikut prosedur bengkel. Tiap langkah ada risiko jika salah.' },
    { short: 'Naik', type: 'choice', title: 'Naikkan kereta', q: 'Bagaimana cara selamat untuk kerja di bawah kereta?', hint: 'Jek hanya untuk mengangkat. Ia bukan untuk menyokong.',
      focus: { target: V(0.5, 1.4, -0.5), radius: 17, beta: 1.15 },
      onOk: (l, idx) => {
        usedLift = idx === 3;
        l.anim(1600, t => { car.position.y = 0.9 * t; ram.scaling.y = 0.5 + 0.9 * t; ram.position.y = 0.55 + 0.45 * t; }, () => {
          if (idx === 3) return;
          stands.forEach((s, k) => { s.setEnabled(true); s.scaling.y = 0.01; setTimeout(() => l.anim(450, t => { s.scaling.y = 0.01 + 0.99 * t; s.position.y = 0.85 * s.scaling.y; }, () => l.burst(V(s.position.x, 0.2, s.position.z), '#ffffff', 8)), k * 250); });
        });
      },
      options: [
        { label: 'Naikkan dengan jek, terus kerja di bawah', msg: 'Bahaya! Jek boleh gagal dan kereta jatuh. Jangan sekali-kali bergantung pada jek sahaja.', pen: 20, fx: l => { l.burst(V(-1.2, 0.5, -2.5), '#ff8a3a', 30); l.anim(900, t => { car.position.y = 0.9 * Math.sin(t * 3.14); }); } },
        { label: 'Naikkan dengan jek, letak jack stand di titik angkat, turunkan sedikit ke stand', ok: true, msg: 'Betul. Jack stand menyokong beban. Kereta stabil untuk kerja.' },
        { label: 'Sokong dengan timbunan bata', msg: 'Bata boleh pecah di bawah beban. Guna jack stand sahaja.', pen: 15 },
        { label: 'Guna lif kereta dua tiang, kunci lengan lif dahulu', ok: true, msg: 'Betul. Lif bengkel dengan kunci mekanikal juga cara selamat. Pastikan lengan di titik angkat.' }], after: 3400 },
    { short: 'Stand', type: 'custom', title: 'Letak jack stand', q: 'Klik kedua-dua jack stand (kuning) untuk meletakkannya di bawah rel kereta. Kemudian klik jek untuk melepaskan tekanan perlahan-lahan.', hint: 'Dua silinder kuning, kemudian jek merah.',
      focus: { target: V(0.5, 1, -1.5), radius: 14, beta: 1.1 },
      bot: async l => { if (usedLift) return; for (const id of ['stand0', 'stand1', 'jack']) { l.onPick(id); await sleep(700); } },
      run: l => {
        if (usedLift) { l.ok('Lif sudah dikunci secara mekanikal. Jack stand tidak diperlukan.'); l.advance(1400); return; }
        const set = {}; let n = 0;
        l.say('Klik jack stand pertama.', 'info');
        l.onPick = id => {
          if (id === 'jack') {
            if (n < 2) { l.bad('Letak kedua-dua jack stand dahulu sebelum melepaskan jek.', 15); return; }
            l.ok('Jek dilepaskan perlahan. Kereta kini ditanggung jack stand.'); l.onPick = null;
            l.anim(900, t => { car.position.y = 0.9 - 0.08 * t; ram.scaling.y = 1.4 - 0.2 * t; }); l.advance(1600); return;
          }
          if (!id.startsWith('stand') || set[id]) { l.bad('Bukan itu. Klik jack stand kuning.', 5); return; }
          set[id] = 1; n++; const s = stands[+id.slice(5)]; const z0 = s.position.z;
          l.anim(600, t => { s.position.z = z0 + (-1.6 - z0) * t; }, () => l.burst(V(s.position.x, 1.7, -1.6), '#ffffff', 8));
          l.ok('Jack stand ' + n + ' diletakkan di bawah rel.'); if (n === 2) l.say('\u2714 Kedua-dua stand siap. Sekarang klik jek merah.', 'ok');
        };
      } },    { short: 'Besen', type: 'choice', title: 'Sediakan besen minyak', q: 'Apa dibuat sebelum membuka plag minyak?', hint: 'Minyak lama akan mengalir sebaik plag dibuka.',
      focus: { target: V(2.4, 0.8, -1), radius: 12, beta: 1.1 },
      onOk: l => { puddle.setEnabled(false); const from = basin.position.clone(); l.anim(1100, t => { basin.position.x = from.x + (-1.2 - from.x) * t; basin.position.z = from.z + (0 - from.z) * t; oil.position.x = basin.position.x; oil.position.z = basin.position.z; }); },
      options: [
        { label: 'Letak besen di bawah plag minyak', ok: true, msg: 'Betul. Minyak lama akan ditadah dan tidak mencemari lantai.' },
        { label: 'Buka plag dahulu, besen kemudian', msg: 'Minyak tumpah ke lantai! Lantai licin dan mencemarkan alam sekitar.', fx: l => { puddle.setEnabled(true); puddle.scaling.setAll(0.1); l.anim(900, t => puddle.scaling.setAll(0.1 + 0.9 * t)); drip(-1.2, 1.55, 0.05, 900); } }], after: 1900 },
    { short: 'Alat', type: 'choice', title: 'Pilih alat untuk plag', q: 'Plag minyak berkepala 17 mm. Pilih alat yang betul.', hint: 'Alat yang muat tepat pada kepala bolt.',
      focus: { target: V(-2.4, 0.8, -2.2), radius: 12, beta: 1.15 },
      onOk: () => move(wrench, V(-1.2, 0.9, -1.6), 1000),
      options: [
        { label: 'Sepana soket 17 mm', ok: true, msg: 'Betul. Muat tepat. Kepala plag tidak rosak.' },
        { label: 'Playar', msg: 'Playar membulatkan kepala plag. Nanti plag tak boleh dibuka atau diketatkan.' },
        { label: 'Penukul dan pahat', msg: 'Merosakkan sump enjin. Jangan.', pen: 15 }], after: 1800 },
    { short: 'Buang', type: 'pick', title: 'Buka plag, kosongkan minyak', q: 'Klik plag minyak di bawah sump untuk mengeluarkan minyak lama.', hint: 'Plag logam di bawah enjin.',
      focus: { target: V(-1.2, 0.9, 0), radius: 11, beta: 1.2 },
      targets: { plug: { msg: 'Minyak lama mengalir ke besen. Tunggu hingga habis.' } },
      wrong: { filter: 'Kosongkan minyak dahulu melalui plag, baru tukar penapis.', start: 'Jangan hidupkan enjin dengan sump kosong.' },
      onOk: l => {
        const px = plug.position.x; plug.setEnabled(false); stream.setEnabled(true); oil.setEnabled(true); stream.position.set(px, 1.0, 0); stream.scaling.y = 1.1;
        drip(px, 1.55, 0.45, 3000);
        l.anim(3000, t => { oil.scaling.y = Math.max(0.01, t); oil.position.y = 0.12 + 0.15 * t; stream.scaling.y = 1.1 * (1 - t * 0.5); }, () => { stream.setEnabled(false); });
      }, after: 3600 },
    { short: 'Penapis', type: 'pick', title: 'Tanggalkan penapis lama', q: 'Klik penapis minyak untuk membukanya dengan kunci penapis.', hint: 'Silinder oren di sisi enjin.',
      focus: { target: V(0.8, 1.3, 0), radius: 11, beta: 1.15 },
      targets: { filter: { msg: 'Penapis lama ditanggalkan. Bersihkan permukaan sambungan.' } },
      onOk: l => { const y0 = filter.position.y, x0 = filter.position.x; l.anim(1100, t => { filter.rotation.y = t * 14; filter.position.y = y0 - 1.1 * t; filter.position.x = x0 + 2.2 * t; }, () => { filter.setEnabled(false); drip(2.9, 0.9, 0.2, 500); }); }, after: 1900 },
    { short: 'Baru', type: 'choice', title: 'Pasang penapis baru', q: 'Bagaimana memasang penapis baru dengan betul?', hint: 'Getah pengedap perlu licin supaya melekat rapat.',
      focus: { target: V(0.8, 1.3, 0), radius: 11, beta: 1.15 },
      onOk: l => { filter.material = lab.mat('#2f7bd9', { spec: 0.5 }); filter.setEnabled(true); filter.rotation.y = 0; filter.position.set(2.8, 0.3, 0); l.anim(1100, t => { filter.rotation.y = -t * 14; filter.position.set(2.8 - 2.0 * t, 0.3 + 1.1 * t, 0); }); },
      options: [
        { label: 'Sapu minyak nipis pada getah, ketatkan dengan tangan', ok: true, msg: 'Betul. Getah melekat rapat dan tidak bocor. Jangan guna alat untuk ketatkan.' },
        { label: 'Pasang kering dan ketatkan sekuat mungkin dengan kunci', msg: 'Getah koyak atau penapis terlalu ketat, sukar dibuka dan boleh bocor.' },
        { label: 'Pasang tanpa mengisi minyak, tak apa', msg: 'Penapis perlu dibasahkan sedikit supaya aliran minyak awal tidak kering.', pen: 5 }], after: 1900 },
    { short: 'Torque', type: 'gauge', title: 'Ketatkan plag dengan torque wrench', q: 'Tekan untuk mengetatkan. Berhenti bila bacaan berada dalam zon hijau (spesifikasi 22 hingga 28 Nm).', hint: 'Terlalu ketat merosakkan ulir sump. Terlalu longgar, plag boleh tercabut.',
      focus: { target: V(-1.2, 1.2, 0), radius: 10, beta: 1.15 },
      onStart: l => { plug.setEnabled(true); move(wrench, V(-1.2, 1.15, -0.2), 700); },
      max: 60, lo: 22, hi: 28, start: 0, rate: 12, unit: 'Nm', dec: 1, openLabel: '\uD83D\uDD27 Ketatkan', stopLabel: '\u270B Berhenti',
      lowMsg: 'Masih longgar. Sambung ketatkan.', highMsg: 'Terlebih ketat! Ulir sump boleh rosak dan bocor. Anda mesti buka dan ulang.',
      onTick: (l, v) => { if (wrench) wrench.rotation.y = 0.8 - v * 0.06; },
      okMsg: 'Klik! 25 Nm, ikut spesifikasi pengilang.', onOk: l => { l.burst(V(-1.2, 1.2, 0), '#ffffff', 10); setTimeout(() => move(wrench, wrenchHome, 900), 700); } },
    { short: 'Tong', type: 'choice', title: 'Buang minyak terpakai', q: 'Besen berisi minyak enjin lama. Bagaimana menguruskannya?', hint: 'Minyak terpakai mencemarkan air dan tanah.',
      focus: { target: V(5, 1.5, -3.4), radius: 14, beta: 1.1 },
      onOk: l => { const from = basin.position.clone(), to = V(9.2, 3.4, -3.8); l.anim(1600, t => { basin.position.copyFrom(B.Vector3.Lerp(from, to, t)); basin.rotation.z = -0.6 * t; oil.position.copyFrom(basin.position); oil.rotation.z = basin.rotation.z; oil.scaling.y = Math.max(0.01, 1 - t); }, () => { drip(9.6, 3.0, 1.2, 1000); }); },
      options: [good('Tuang ke tong minyak terpakai yang dilabel untuk dikitar semula', 'Betul. Minyak terpakai ialah buangan yang mesti diuruskan dengan betul dan boleh dikitar semula.'),
        bad('Tuang ke longkang', 'Mencemarkan air dan tanah. Minyak terpakai mesti diuruskan sebagai buangan terjadual.', { pen: 20 }),
        bad('Bakar di belakang bengkel', 'Asap beracun dan bahaya kebakaran. Jangan.', { pen: 20 })], after: 3200 },    { short: 'Gred', type: 'choice', title: 'Pilih minyak', q: 'Buku manual kereta ini menyatakan 5W-30. Pilih minyak yang betul.', hint: 'Sentiasa ikut buku manual kereta.',
      focus: { target: V(3.5, 1.0, 0), radius: 11, beta: 1.15 },
      options: [
        { label: 'Minyak enjin 5W-30', ok: true, msg: 'Betul. Ikut spesifikasi pengilang.' },
        { label: 'Minyak gear 80W-90', msg: 'Terlalu pekat untuk enjin. Perlindungan lemah dan enjin boleh rosak.' },
        { label: 'Minyak brek', msg: 'Salah sama sekali. Ia merosakkan getah dan seal dalam enjin.', pen: 15 }] },
    { short: 'Isi', type: 'gauge', title: 'Isi minyak enjin', q: 'Tuang minyak ke dalam enjin. Berhenti bila paras berada antara tanda MIN dan MAX pada dipstick (3.7 hingga 4.3 liter).', hint: 'Kereta ini perlukan lebih kurang 4 liter.',
      focus: { target: V(-0.8, 3.0, 0), radius: 11, beta: 1.15 },
      onStart: l => { move(jug, V(-1.9, 4.9, 1.6), 1000); if (jug) l.anim(1000, t => { jug.rotation.z = -1.0 * t; }); },
      max: 6, lo: 3.7, hi: 4.3, start: 0, rate: 0.9, unit: 'liter', dec: 1, openLabel: '\uD83D\uDEE2\uFE0F Tuang minyak', stopLabel: '\u270B Berhenti',
      lowMsg: 'Paras masih rendah. Sambung tuang.', highMsg: 'Terlebih! Minyak berlebihan berbuih dan merosakkan seal. Kena sedut keluar dan isi semula.',
      onTick: (l, v) => { if (v > 0.01) { lastPour = performance.now(); pour.position.set(-1.9, 4.2, 1.0); pour.scaling.y = 1.2; pour.rotation.x = 0.5; } },
      okMsg: 'Paras tepat antara MIN dan MAX.',
      onOk: l => { if (jug) { lab.anim(900, t => { jug.rotation.z = -1.0 * (1 - t); }); setTimeout(() => move(jug, jugHome, 900), 900); } } },
    { short: 'Uji', type: 'pick', title: 'Hidupkan enjin', q: 'Klik butang START dan semak lampu minyak serta kebocoran.', hint: 'Butang hijau pada papan pemuka.',
      focus: { target: V(-4.0, 1.6, 0), radius: 16, beta: 1.2 },
      targets: { start: { msg: 'Lampu minyak padam. Tiada kebocoran. Servis siap.' } },
      onOk: l => { l.burst(V(-7.6, 1.5, -0.4), '#aef2c8', 14); l.anim(1800, t => { car.position.x = Math.sin(t * 90) * 0.02 * (1 - t); lamp.material.emissiveColor = new B.Color3(1 - t, 0.18 * (1 - t), 0.18 * (1 - t)); }, () => { car.position.x = 0; }); smoke(V(5.6, 1.1, 0.8), 14); }, after: 2600 }
  ];
  lab.start(steps);
})();
