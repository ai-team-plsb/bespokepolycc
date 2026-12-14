(function () {
  const lab = new Lab({ id: 'aircond', title: 'Penyejukan & Penyamanan Udara: Semak dan Tambah Gas', radius: 14, beta: 1.2, target: V(1, 2.2, 1) });
  const sc = lab.scene;
  const floor = B.MeshBuilder.CreateBox('floor', { width: 30, height: 0.4, depth: 16 }, sc);
  floor.position.set(0, -0.2, -1); floor.material = lab.mat('#d6e0ec'); floor.isPickable = false;
  const wall = B.MeshBuilder.CreateBox('wall', { width: 30, height: 12, depth: 0.4 }, sc);
  wall.position.set(0, 6, 3.2); wall.material = lab.mat('#f1f5fa'); wall.isPickable = false;
  const box = (n, w, h, d, x, y, z, col, pick) => { const m = B.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, sc); m.position.set(x, y, z); m.material = lab.mat(col); m.isPickable = !!pick; return m; };

  // outdoor unit
  const outdoor = box('outdoor', 4.2, 3.2, 1.8, 3.4, 1.6, 1.9, '#e6ebf2'); outdoor.__y = 1.6; let outdoorModel = null;
  const guard = B.MeshBuilder.CreateCylinder('guard', { diameter: 2.5, height: 0.08 }, sc);
  guard.rotation.x = Math.PI / 2; guard.position.set(2.5, 1.8, 0.98); guard.material = lab.mat('#3a4452'); guard.isPickable = false;
  const fan = new B.TransformNode('fan', sc); fan.position.set(2.5, 1.8, 0.92);
  for (let k = 0; k < 3; k++) { const bl = B.MeshBuilder.CreateBox('bl' + k, { width: 0.4, height: 1.0, depth: 0.04 }, sc); bl.material = lab.mat('#9fb0c4'); bl.parent = fan; bl.position.y = 0.5; const piv = new B.TransformNode('p' + k, sc); piv.parent = fan; piv.rotation.z = k * 2.094; bl.parent = piv; bl.isPickable = false; }
  let fanSpeed = 0; lab.tickers.push(dt => { fan.rotation.z -= fanSpeed * dt; });
  const portL = B.MeshBuilder.CreateCylinder('port_low', { diameter: 0.55, height: 0.4 }, sc);
  portL.rotation.x = Math.PI / 2; portL.position.set(4.7, 0.8, 0.3); portL.material = lab.mat('#2a62c9', { spec: 0.5 }); lab.pk(portL, 'port_low');
  const portH = B.MeshBuilder.CreateCylinder('port_high', { diameter: 0.38, height: 0.4 }, sc);
  portH.rotation.x = Math.PI / 2; portH.position.set(4.7, 1.7, 0.3); portH.material = lab.mat('#c92a2a', { spec: 0.5 }); lab.pk(portH, 'port_high');
  lab.label('Port RENDAH (paip tebal)', V(4.7, 0.2, -0.3), { w: 3.0, h: 0.5 });
  lab.label('Port TINGGI (paip nipis)', V(4.7, 2.5, 0.0), { w: 3.0, h: 0.5 });

  // isolator
  box('isobox', 0.9, 1.2, 0.35, 7.6, 2.2, 2.85, '#cfd6df');
  const handle = box('isohandle', 0.25, 0.55, 0.2, 7.6, 2.45, 2.6, '#2fbf6e', true); lab.pk(handle, 'isolator');
  const isoLbl = lab.label('Isolator (suis kuasa)', V(7.6, 3.3, 2.5), { w: 2.6, h: 0.5 });
  let power = true;
  const setPower = on => { power = on; handle.position.y = on ? 2.45 : 1.95; handle.material = lab.mat(on ? '#2fbf6e' : '#d63b3b'); };

  // manifold gauge
  box('manifold', 4.6, 2.0, 0.7, -3.0, 1.3, 1.0, '#33415c');
  function dial(name, x, label, maxV, zl, zh) {
    const d = B.MeshBuilder.CreateDisc(name, { radius: 0.85, tessellation: 48 }, sc); d.position.set(x, 1.5, 0.63);
    const t = new B.DynamicTexture('dt' + name, { width: 256, height: 256 }, sc, false), g = t.getContext();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    const ang = f => (Math.PI * 0.75) + f * Math.PI * 1.5;
    g.lineWidth = 16; g.strokeStyle = '#27b36a'; g.beginPath(); g.arc(128, 128, 100, ang(zl / maxV), ang(zh / maxV)); g.stroke();
    g.strokeStyle = '#223'; g.lineWidth = 3; g.fillStyle = '#223'; g.font = 'bold 15px Arial'; g.textAlign = 'center';
    for (let k = 0; k <= 10; k++) { const a = ang(k / 10); g.beginPath(); g.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); g.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124); g.stroke(); }
    g.font = 'bold 22px Arial'; g.fillText(label, 128, 190); g.font = '14px Arial'; g.fillText('psi', 128, 212);
    t.vScale = -1; t.vOffset = 1; t.update();
    const m = new B.StandardMaterial('dm' + name, sc); m.emissiveTexture = t; m.disableLighting = true; m.backFaceCulling = false; d.material = m; d.isPickable = false;
    const piv = new B.TransformNode('np' + name, sc); piv.position.set(x, 1.5, 0.6);
    const n = B.MeshBuilder.CreateBox('nd' + name, { width: 0.07, height: 0.7, depth: 0.03 }, sc); n.parent = piv; n.position.y = 0.3; n.material = lab.mat('#c01818'); n.isPickable = false;
    return { piv, max: maxV };
  }
  const dl = dial('dlow', -4.0, 'RENDAH', 200, 110, 130), dh = dial('dhigh', -2.0, 'TINGGI', 500, 250, 350);
  const setNeedle = (d, v) => { d.base = (135 - 270 * Math.min(1, v / d.max)) * Math.PI / 180; d.piv.rotation.z = d.base; };
  setNeedle(dl, 0); setNeedle(dh, 0);

  // hoses
  const hl = lab.makeCable('hose_low', 0.12, V(-4.0, 0.4, 0.9), V(-1.6, 0.2, -1.8), 0.35, lab.mat('#2a62c9')); hl.right = 'port_low'; hl.F = V(-1.6, 0.2, -1.8);
  const hh = lab.makeCable('hose_high', 0.12, V(-2.0, 0.4, 0.9), V(0.2, 0.2, -1.8), 0.35, lab.mat('#c92a2a')); hh.right = 'port_high'; hh.F = V(0.2, 0.2, -1.8);
  const HOSE = { hose_low: hl, hose_high: hh };
  lab.label('Hos biru', V(-1.6, 0.9, -1.8), { w: 1.4, h: 0.45 }); lab.label('Hos merah', V(0.2, 0.9, -1.8), { w: 1.6, h: 0.45 });

  // indoor unit with display
  const indoorBox = box('indoor', 6, 1.3, 0.9, -3.0, 5.4, 2.6, '#f4f6f9');
  lab.model('ac1', { size: 6, pos: V(-3.0, 5.4, 2.55) }).then(h => { if (h) indoorBox.setEnabled(false); });
  const disp = B.MeshBuilder.CreatePlane('disp', { width: 1.5, height: 0.6 }, sc); disp.position.set(-1.1, 5.4, 2.1); disp.isPickable = false;
  const dtx = new B.DynamicTexture('dtx', { width: 256, height: 100 }, sc, false);
  const showTemp = t => { const g = dtx.getContext(); g.fillStyle = '#0b1a2b'; g.fillRect(0, 0, 256, 100); g.fillStyle = t < 22 ? '#59d1ff' : '#ff9a4a'; g.font = 'bold 64px Arial'; g.textAlign = 'center'; g.fillText(Math.round(t) + '\u00B0C', 128, 72); dtx.update(); };
  showTemp(30);
  const dmat = new B.StandardMaterial('dmat', sc); dmat.emissiveTexture = dtx; dmat.disableLighting = true; dmat.backFaceCulling = false; disp.material = dmat;

  lab.model('outdoor-ac-condenser', { size: 4.4, bottom: true, pos: V(3.4, 0, 1.2) }).then(h => { if (!h) return; outdoor.setEnabled(false); guard.setEnabled(false); fan.setEnabled(false); outdoorModel = h; h.__y = h.position.y; });
  // remote: used at the end to set cooling mode
  lab.model('remote', { size: 1.1, bottom: true, pos: V(-6.0, 0, -1.6), rotY: -0.5 });
  const remotePick = B.MeshBuilder.CreateBox('remotePick', { width: 1.2, height: 0.5, depth: 1.2 }, sc); remotePick.position.set(-6.0, 0.25, -1.6); remotePick.visibility = 0.001; lab.pk(remotePick, 'remote');
  lab.label('Remote', V(-6.0, 1.0, -1.6), { w: 1.4, h: 0.45 });
  // refrigerant cylinder on the yellow charging hose: gas comes from here when charging
  const tank = B.MeshBuilder.CreateCylinder('tank', { diameter: 1.1, height: 2.0 }, sc); tank.position.set(-6.6, 1.0, 0.6); tank.material = lab.mat('#e58fb0', { spec: 0.4 }); tank.isPickable = false;
  const tankTop = B.MeshBuilder.CreateCylinder('tankTop', { diameter: 0.5, height: 0.4 }, sc); tankTop.position.set(-6.6, 2.2, 0.6); tankTop.material = lab.mat('#8d99aa'); tankTop.isPickable = false;
  lab.label('Tong gas R410A', V(-6.6, 3.0, 0.6), { w: 2.4, h: 0.5 });
  const yh = lab.makeCable('hose_yellow', 0.1, V(-3.0, 0.4, 0.9), V(-6.6, 2.4, 0.6), -0.8, lab.mat('#f2c14e')); yh.mesh.isPickable = false; yh.mesh.metadata = null;
  const gasMat = lab.mat('#000', { em: '#ff9ac0' }); let gasOn = false;
  for (let k = 0; k < 5; k++) { const d = B.MeshBuilder.CreateSphere('flow', { diameter: 0.16 }, sc); d.material = gasMat; d.isPickable = false; d.setEnabled(false); let t = k / 5; const pts = lab.cpath(V(-6.6, 2.4, 0.6), V(-3.0, 0.4, 0.9), -0.8); lab.tickers.push(dt => { d.setEnabled(gasOn); if (!gasOn) return; t = (t + dt * 0.5) % 1; d.position.copyFrom(pts[Math.floor(t * (pts.length - 1))]); }); }
  const mistMat = lab.mat('#dff3ff', { alpha: 0.35, em: '#bfe6ff' });
  const puff = (p, s = 0.25, dy = 0.9, dx = 0.3) => {
    const m = B.MeshBuilder.CreateSphere('mist', { diameter: s }, sc); m.material = mistMat; m.position.copyFrom(p); m.isPickable = false; let life = 1.1;
    lab.tickers.push(dt => { life -= dt; m.position.y += dt * dy; m.position.x += dt * dx; m.scaling.setAll(1 + (1.1 - life) * 3); m.visibility = Math.max(0, life / 1.1); if (life <= 0) { m.dispose(); return false; } });
  };
  let cooling = false, tt = 0;
  lab.tickers.push(dt => {
    tt += dt;
    if (cooling && Math.random() < 0.5) puff(V(-4.5 + Math.random() * 4.5, 4.6, 2.0), 0.3, -0.9, 0.1);
    { const n = outdoorModel || outdoor; if (fanSpeed > 0) n.position.y = n.__y + Math.sin(tt * 55) * 0.006; }
    [dl, dh].forEach(d => { d.piv.rotation.z = d.base + (fanSpeed > 0 ? Math.sin(tt * 32 + d.max) * 0.012 : 0); });
  });
  const sleep = ms => (window.BOTSLEEP ? window.BOTSLEEP(ms) : lab.wait(ms));
  const READ = { lowStart: 45, highStart: 215 };
  const steps = [
    { short: 'Mula', type: 'info', title: 'Pengenalan', q: 'Aircond rumah tidak sejuk. Anda perlu semak tekanan gas (R410A) dengan manifold gauge, cari puncanya, dan tambah gas dengan selamat.' },
    { short: 'PPE', type: 'choice', title: 'Peralatan keselamatan', q: 'Apa yang perlu dipakai sebelum membuka paip gas?', hint: 'Gas penyejuk boleh menyebabkan luka beku dan cedera mata.',
      options: [
        { label: '\uD83E\uDD7D Gogal keselamatan + sarung tangan', ok: true, msg: 'Betul. Gas bertekanan boleh menyembur dan menyebabkan luka beku.' },
        { label: '\uD83D\uDE0E Cermin mata hitam sahaja', msg: 'Tidak cukup. Sarung tangan perlu untuk elak luka beku, dan gogal perlu untuk lindungi mata dari semburan.' },
        { label: '\u23E9 Tak perlu, kerja sekejap sahaja', msg: 'Salah. Kemalangan berlaku dalam sekelip mata. PPE wajib setiap kali.', pen: 15 }] },
    { short: 'Padam', focus: { target: V(6.5, 2.2, 2), radius: 9, beta: 1.2 }, type: 'pick', title: 'Matikan kuasa', q: 'Matikan bekalan kuasa sebelum menyambung hos. Klik isolator.', hint: 'Suis hijau di dinding sebelah kanan.',
      targets: { isolator: { msg: 'Betul. Kuasa dimatikan dahulu sebelum menyentuh sambungan.' } },
      wrong: { port_low: 'Matikan kuasa dahulu di isolator.', port_high: 'Matikan kuasa dahulu di isolator.', hose_low: 'Matikan kuasa dahulu di isolator.', hose_high: 'Matikan kuasa dahulu di isolator.' },
      onOk: () => setPower(false) },
    { short: 'Hos', want: ['hose_low', 'hose_high', 'port_low', 'port_high'], focus: { target: V(0.5, 1.2, 0), radius: 11, beta: 1.15 }, bot: async l => { const pairs = new URLSearchParams(location.search).has('wrong') ? [['hose_high', 'port_low']] : []; pairs.push(['hose_low', 'port_low'], ['hose_high', 'port_high']); for (const [h, pt] of pairs) { window.BOTCLICK(h); await sleep(200); window.BOTCLICK(pt); await sleep(2200); } }, type: 'custom', title: 'Sambung hos tolok', q: 'Klik hos, kemudian klik port yang betul. Ulang untuk kedua-dua hos.', hint: 'Biru ke port tekanan RENDAH. Merah ke port tekanan TINGGI.',
      run: (l, s) => {
        let sel = null, n = 0; l.say('Klik hos dahulu.', 'info');
        l.onPick = id => {
          if (id.startsWith('hose_')) { const h = HOSE[id]; if (h.done) return; sel = id; l.select(h.mesh); l.say('Hos dipilih. Klik port pada unit luar.', 'info'); }
          else if (id.startsWith('port_')) {
            if (!sel) { l.say('Pilih hos dahulu, kemudian port.', 'warn'); return; }
            const h = HOSE[sel], tp = (id === 'port_low' ? portL : portH).position.add(V(0, 0, -0.35)); l.locked = true; l.select(null);
            if (id === h.right) { l.cableMove(h, h.F, tp, 700, () => { h.done = true; l.locked = false; sel = null; n++; l.ok(id === 'port_low' ? 'Hos biru pada port rendah. Betul.' : 'Hos merah pada port tinggi. Betul.'); if (n === 2) { l.onPick = null; l.advance(1200); } }); }
            else { l.cableMove(h, h.F, tp, 500, () => { l.burst(tp, '#9fe3ff', 30); l.bad(sel === 'hose_high' ? 'Hos tekanan tinggi pada port rendah. Tolok rendah tidak tahan tekanan ini dan boleh pecah.' : 'Hos tolok rendah pada port tekanan tinggi. Tolok biru boleh rosak dan menyembur.', 15); l.cableMove(h, tp, h.F, 500, () => { l.locked = false; sel = null; }); }); }
          }
        };
      } },
    { short: 'Hidup', focus: { target: V(0, 1.6, 0.6), radius: 11, beta: 1.2 }, type: 'pick', title: 'Hidupkan unit', q: 'Hidupkan semula kuasa untuk baca tekanan semasa unit berjalan. Klik isolator.', hint: 'Suis merah di dinding.',
      targets: { isolator: { msg: 'Unit berjalan. Lihat bacaan pada kedua-dua tolok.' } },
      onOk: l => { setPower(true); fanSpeed = 14; l.anim(1500, t => { setNeedle(dl, READ.lowStart * t); setNeedle(dh, READ.highStart * t); }); }, after: 2200 },
    { short: 'Diagnos', focus: { target: V(-2, 1.5, 0.8), radius: 8, beta: 1.25 }, type: 'choice', title: 'Apa masalahnya?', q: 'Tekanan rendah: 45 psi (normal 110-130). Tekanan tinggi: 215 psi (normal 250-350). Kedua-duanya rendah. Apa puncanya?', hint: 'Ingat: dua-dua rendah bermaksud gas tak cukup dalam sistem.',
      options: [
        { label: 'Gas kurang (bocor kecil)', ok: true, msg: 'Betul. Tekanan rendah pada kedua-dua sisi menunjukkan gas kurang.' },
        { label: 'Gas terlalu banyak', msg: 'Salah. Gas berlebihan akan menaikkan tekanan, bukan menurunkannya.' },
        { label: 'Kipas unit luar rosak', msg: 'Salah. Kipas rosak menaikkan tekanan tinggi, bukan menurunkannya. Lagipun kipas sedang berputar.' }] },
    { short: 'Isi gas', focus: { target: V(0.5, 1.5, 0.5), radius: 11, beta: 1.2 }, type: 'gauge', title: 'Tambah gas', q: 'Buka injap dan isi gas. Tutup injap tepat bila jarum tolok rendah masuk zon hijau (110-130 psi).', hint: 'Jangan lepas zon hijau. Tekanan terlalu tinggi merosakkan pemampat.',
      max: 190, lo: 110, hi: 130, start: 45, rate: 16, unit: 'psi', openLabel: '\uD83D\uDFE2 Buka injap gas', stopLabel: '\uD83D\uDD34 Tutup injap',
      lowMsg: 'Masih rendah. Buka injap dan sambung isi.', highMsg: 'Terlalu tinggi! Pemampat boleh rosak. Gas dilepas dan anda mesti isi semula.',
      okMsg: 'Tepat. Tekanan dalam julat betul.',
      onTick: (l, v) => { gasOn = v > 45.5; if (v > 45 && Math.random() < 0.25) puff(V(4.7, 0.8, 0.1), 0.2, 0.7, 0.2); setNeedle(dl, v); setNeedle(dh, READ.highStart + (v - 45) * 0.9); },
      onFail: l => { l.burst(V(4.5, 0.7, 0.4), '#bfe9ff', 30); } },
    { short: 'Remote', focus: { target: V(-4, 2.2, 0), radius: 13, beta: 1.2 }, type: 'pick', title: 'Tetapkan mod sejuk', q: 'Injap tong gas ditutup. Klik remote untuk menetapkan mod sejuk 24\u00B0C.', hint: 'Remote di lantai sebelah kiri.',
      targets: { remote: { msg: 'Mod sejuk 24\u00B0C ditetapkan.' } }, onOk: l => { gasOn = false; l.burst(V(-6.0, 0.6, -1.6), '#ffffff', 8); } },
    { short: 'Sejuk', focus: { target: V(-2, 3.6, 1.5), radius: 13, beta: 1.3 }, type: 'custom', title: 'Uji penyejukan', q: 'Tunggu suhu bilik turun...',
      run: l => { cooling = true; l.say('Pemampat berjalan. Suhu bilik turun.', 'info'); l.anim(4000, t => { showTemp(30 - 14 * t); }, () => { l.ok('Suhu turun ke 16\u00B0C. Aircond sejuk semula.'); l.advance(1800); }); } }
  ];
  lab.start(steps);
})();
