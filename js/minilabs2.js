/* Tukar minyak enjin on the two-post lift. The lift model is one mesh, so it is cut at load time into a fixed part
   (posts, base plate) and two moving parts (front and rear swing arms) with clip planes. The arms slide in under the car,
   then rise WITH the car. The engine, sump, plug and filter ride on the car. Every object in the bay is used. */
const OC = { ly: 0, armsF: null, armsR: null, inF: 0.9, inR: 0.9, body: [], cut: 0.5, band: 0.55 };
function cutLift(m, h) {
  const sc = m.lab.scene, src = h.getChildMeshes()[0]; if (!src) return;
  const P = (a, b, c, d) => new B.Plane(a, b, c, d);
  const parts = [];
  const mk = (name, planes) => { const c = name === 'top' ? src : src.clone('lift_' + name); parts.push({ c, planes }); return c; };
  mk('top', () => [P(0, -1, 0, OC.cut)]);                                                     // keep y > cut
  mk('base', () => [P(0, 1, 0, -OC.cut), P(0, 0, -1, -OC.band), P(0, 0, 1, -OC.band)]);     // keep y < cut, |z| < band
  const F = mk('front', () => [P(0, 1, 0, -(OC.cut + OC.ly)), P(0, 0, -1, OC.band + OC.inF)]);   // keep y < cut+ly, z > band+off
  const R = mk('rear', () => [P(0, 1, 0, -(OC.cut + OC.ly)), P(0, 0, 1, OC.band + OC.inR)]);    // keep y < cut+ly, z < -(band+off)
  OC.armsF = new B.TransformNode('armsF', sc); OC.armsR = new B.TransformNode('armsR', sc);
  F.setParent(OC.armsF); R.setParent(OC.armsR);
  const keys = ['clipPlane', 'clipPlane2', 'clipPlane3'];
  parts.forEach(p => {
    m.lab.sg.removeShadowCaster(p.c);
    p.c.onBeforeRenderObservable.add(() => { const pl = p.planes(); keys.forEach((k, i) => { sc[k] = pl[i] || null; }); });
    p.c.onAfterRenderObservable.add(() => keys.forEach(k => { sc[k] = null; }));
  });
  setArms(0.9, 0.9);
}
function setArms(f, r) { OC.inF = f; OC.inR = r; if (OC.armsF) { OC.armsF.position.z = f; OC.armsR.position.z = -r; } }
function setLift(m, y) {
  OC.ly = y; if (OC.armsF) { OC.armsF.position.y = y; OC.armsR.position.y = y; }
  m.O.car.g.position.y = Math.max(0, y - 0.08);
}
function fadeBody(a) { OC.body.forEach(x => { if (x.material) { x.material.alpha = a; x.material.transparencyMode = a < 1 ? 2 : 0; } }); }
const CZ = -12;                                   // car starts outside the bay, on the camera side
const onCar = (id, x, y, z, box, color, extra) => Object.assign({ id, pos: [x, y, z + CZ], box, color }, extra || {});

MINI.automotif = {
  id: 'automotif', title: 'Teknologi Automotif: Tukar Minyak Enjin & Penapis (Lif Dua Tiang)', radius: 19, beta: 1.15, target: [0, 1.6, -3],
  objects: [
    { id: 'lift', model: 'two-post-car-lift', size: 7.2, bottom: true, pos: [0, 0, 0], box: [0.5, 0.5, 0.5], color: '#2e6fd6', onLoad: (m, rec, h) => cutLift(m, h) },
    { id: 'ctrl', pos: [3.9, 1.5, -0.6], box: [0.4, 0.7, 0.35], color: '#f2c14e', pick: true, label: 'Kawalan lif', lw: 1.6 },
    { id: 'armF', pos: [0, 0.45, 2.2], box: [5.6, 0.5, 1.6], color: '#2e6fd6', pick: true, ghost: true },
    { id: 'armR', pos: [0, 0.45, -2.2], box: [5.6, 0.5, 1.6], color: '#2e6fd6', pick: true, ghost: true },
    { id: 'car', model: 'car', size: 7.4, bottom: true, pos: [0, 0, CZ], box: [3, 2, 7.4], color: '#4a78b5', pick: true,
      onLoad: (m, rec, h) => { OC.body = h.getChildMeshes().filter(x => /Cube\.012/.test(x.name)); } },
    onCar('engine', 0, 0.36, 2.4, [0.9, 0.7, 0.7], '#6b7585', { model: 'four-cylinder-car-engine', size: 0.85, bottom: true }),
    onCar('cap', -0.12, 1.02, 2.35, [0.22, 0.1, 0.22], '#f2c14e', { shape: 'cyl', pick: true }),
    onCar('sump', 0, 0.3, 2.4, [0.8, 0.16, 0.6], '#3b4452'),
    onCar('plug', 0, 0.16, 2.55, [0.3, 0.14, 0.3], '#e5e9ef', { shape: 'cyl', pick: true }),
    onCar('filter', 0.42, 0.34, 2.15, [0.34, 0.4, 0.34], '#e8832a', { shape: 'cyl', pick: true }),
    { id: 'drainer', shape: 'cyl', pos: [4.6, 0, -2.6], bottom: true, box: [0.9, 1.0, 0.9], color: '#c9382f', pick: true, label: 'Penadah minyak', lw: 2 },
    { id: 'toolbox', model: 'toolbox', size: 1.6, bottom: true, pos: [5.2, 0, -3.6], rot: [0, -0.6, 0], box: [1.6, 1.1, 0.8], color: '#c9382f', label: 'Kotak alat', lw: 1.6 },
    { id: 'wrench', model: 'wrench', size: 1.1, bottom: true, pos: [5.2, 1.1, -3.6], box: [1, 0.2, 0.4], color: '#8d99aa' },
    { id: 'newfilter', shape: 'cyl', pos: [4.3, 0, -4.4], bottom: true, box: [0.26, 0.34, 0.26], color: '#2f7bd9', label: 'Penapis baru', lw: 1.8 },
    { id: 'oilcan', model: 'oil-can', size: 1.1, bottom: true, pos: [3.4, 0, -4.6], box: [0.7, 1, 0.5], color: '#6a1f1f', label: 'Minyak 5W-30', lw: 1.8 },
    { id: 'drum', model: 'red-oil-drum', size: 2, bottom: true, pos: [6.6, 0, 3.6], box: [1.2, 2, 1.2], color: '#c9382f', label: 'Tong minyak terpakai', lw: 2.6 }
  ],
  steps: [
    { short: 'Mula', type: 'info', title: 'Pengenalan', button: 'Mula amali',
      begin: [['fn', m => {
        m.lab.cam.upperBetaLimit = 2.2; m.lab.cam.alpha = -PI / 2 - 0.7;
        ['engine', 'cap', 'sump', 'plug', 'filter'].forEach(id => m.O[id].g.setParent(m.O.car.g));
      }]],
      q: 'Kereta pelanggan perlu servis minyak enjin. Pandu ke lif dua tiang, tolak lengan lif ke titik angkat, angkat kereta dan kerja dari bawah, kemudian isi minyak dari bonet. Setiap alat di bengkel ini digunakan.' },
    { short: 'Pandu', type: 'pick', title: 'Pandu kereta ke lif', q: 'Klik kereta untuk memandunya perlahan ke tengah antara dua tiang.', hint: 'Kereta biru di hadapan lif.',
      targets: { car: { msg: 'Kereta di tengah lif. Enjin dimatikan dan brek tangan ditarik.' } },
      run: [['move', 'car', [0, 0, 0], 2400], ['fn', m => m.lab.focus({ target: V(0, 1.2, 0), radius: 15, beta: 1.05 })]], after: 2800 },
    { short: 'Lengan', type: 'seq', title: 'Tolak lengan lif ke titik angkat', q: 'Klik lengan hadapan, kemudian lengan belakang, untuk menolak pad ke bawah titik angkat kereta.', hint: 'Lengan biru di lantai, di hadapan dan belakang tiang.',
      focus: { target: [0, 0.3, 0], radius: 10, beta: 0.75 },
      order: ['armF', 'armR'], wrong: 'Hadapan dahulu, kemudian belakang.',
      msgs: { armF: 'Pad hadapan di bawah titik angkat hadapan.', armR: 'Pad belakang di bawah titik angkat belakang.' },
      on: { armF: [['fn', m => m.lab.anim(700, e => setArms(0.9 * (1 - e), OC.inR))]], armR: [['fn', m => m.lab.anim(700, e => setArms(OC.inF, 0.9 * (1 - e)))]] } },
    { short: 'Uji', type: 'choice', title: 'Angkat sedikit dan uji', q: 'Pad sudah menyentuh kereta. Apa dibuat sebelum mengangkat tinggi?', hint: 'Pastikan kereta stabil.', focus: { target: [0, 1, 0], radius: 14, beta: 1.1 },
      options: [good('Angkat kira-kira 15 cm, goyang kereta sedikit, semak pad tidak tergelincir', 'Betul. Kereta stabil di atas pad.', { run: [['fn', m => m.lab.anim(900, e => setLift(m, 0.23 * e))]] }),
        bad('Terus angkat ke paras paling tinggi', 'Jika pad tidak tepat, kereta boleh tergelincir dan jatuh.', { pen: 20 }),
        bad('Biar seseorang duduk dalam kereta', 'Dilarang. Tiada sesiapa dalam kereta semasa diangkat.', { pen: 20 })], after: 1500 },
    { short: 'Naik', type: 'gauge', title: 'Angkat kereta', q: 'Tekan untuk mengangkat. Berhenti bila bawah kereta pada paras kerja, antara 1.6 dan 1.9 m.', hint: 'Paras kepala, selesa untuk berdiri di bawah kereta.',
      max: 2.6, lo: 1.6, hi: 1.9, start: 0.23, rate: 0.35, unit: 'm', dec: 2, openLabel: '\u2B06\uFE0F Naikkan lif', stopLabel: '\u270B Berhenti',
      tick: (m, v) => setLift(m, v), lowMsg: 'Masih rendah.', highMsg: 'Terlalu tinggi untuk kerja selesa. Ulang.', okMsg: 'Paras kerja dicapai.' },
    { short: 'Kunci', type: 'choice', title: 'Kunci keselamatan', q: 'Sebelum masuk ke bawah kereta, apa dibuat?', hint: 'Hidraulik boleh bocor.',
      options: [good('Turunkan sedikit hingga kunci mekanikal lif terkunci (bunyi klik)', 'Betul. Kunci mekanikal menanggung beban.', { run: [['fn', m => { const y = OC.ly; m.lab.anim(500, e => setLift(m, y - 0.05 * e)); m.lab.burst(V(-3.3, y + 0.6, 0), '#ffffff', 10); m.lab.burst(V(3.3, y + 0.6, 0), '#ffffff', 10); }]] }),
        bad('Terus masuk, hidraulik cukup kuat', 'Hidraulik boleh bocor. Mesti guna kunci mekanikal.', { pen: 20 })], after: 1400 },
    { short: 'Penadah', type: 'pick', title: 'Letak penadah minyak', q: 'Klik penadah untuk menolaknya ke bawah plag minyak.', hint: 'Penadah merah di lantai.',
      focus: { target: [0, 1.5, 2.4], radius: 4.6, beta: 1.75, alpha: PI / 2 - 0.25 },
      targets: { drainer: { msg: 'Penadah di bawah plag.' } },
      run: [['move', 'drainer', [0, 0, 2.55], 1500], ['fn', m => { const L = m.O.drainer.label; if (L) { m.lab.hintMeshes.splice(m.lab.hintMeshes.indexOf(L), 1); L.dispose(); m.O.drainer.label = null; } }]], after: 1900 },
    { short: 'Alat', type: 'choice', title: 'Pilih alat', q: 'Plag minyak berkepala 17 mm. Ambil alat dari kotak alat.', hint: 'Alat yang muat tepat.',
      options: [good('Sepana 17 mm', 'Betul. Muat tepat.', { run: [['fn', m => { const p = m.O.plug.g.getAbsolutePosition(); m.act(['move', 'wrench', [p.x + 0.4, p.y - 0.12, p.z], 1300]); }]] }),
        bad('Playar', 'Playar membulatkan kepala plag.'), bad('Penukul dan pahat', 'Merosakkan sump.', { pen: 15 })], after: 1800 },
    { short: 'Buang', type: 'pick', title: 'Buka plag', q: 'Klik plag untuk membukanya. Minyak lama mengalir ke penadah.', hint: 'Plag putih di bawah sump.',
      targets: { plug: { msg: 'Minyak lama mengalir ke penadah.' } },
      run: [['fn', m => { const p = m.O.plug.g.getAbsolutePosition(); m.act(['spin', 'plug', 'y', 3, 800]); m.act(['spin', 'wrench', 'y', 1, 800]); setTimeout(() => m.act(['hide', 'plug']), 820); m.drip(p, 1.0, 3200); }]], after: 3800 },
    { short: 'Penapis', type: 'pick', title: 'Tanggalkan penapis lama', q: 'Klik penapis untuk memulasnya keluar.', hint: 'Silinder oren di sisi enjin.',
      targets: { filter: { msg: 'Penapis lama keluar. Sisa minyak menitis.' } },
      run: [['fn', m => { const g = m.O.filter.g, y0 = g.position.y; m.act(['spin', 'filter', 'y', -4, 1100]); m.lab.anim(1100, e => { g.position.y = y0 - 0.4 * e; }, () => { g.setEnabled(false); m.drip(g.getAbsolutePosition(), 1.0, 900); }); }]], after: 2200 },
    { short: 'Baru', type: 'choice', title: 'Pasang penapis baru', q: 'Bagaimana memasang penapis baru?', hint: 'Getah pengedap perlu licin.',
      options: [good('Sapu minyak nipis pada getah, pulas dengan tangan hingga rapat', 'Betul.', { run: [['fn', m => { const f = m.O.filter.g; f.position.y += 0.4; const to = f.getAbsolutePosition(), nf = m.O.newfilter.g, from = nf.position.clone(); m.lab.anim(1400, e => { nf.position.copyFrom(B.Vector3.Lerp(from, to.add(V(0, -0.17, 0)), e)); nf.rotation.y = e * 12; }, () => nf.setParent(m.O.car.g)); }]] }),
        bad('Pasang kering dan ketatkan sekuat mungkin', 'Getah koyak dan boleh bocor.'), bad('Guna penapis lama semula', 'Penapis lama sudah tersumbat.')], after: 1900 },
    { short: 'Torque', type: 'gauge', title: 'Pasang dan ketatkan plag', q: 'Plag dipasang dengan gasket baru. Ketatkan antara 22 dan 28 Nm (nilai contoh).', hint: 'Terlalu ketat merosakkan ulir sump.',
      begin: [['show', 'plug']], max: 60, lo: 22, hi: 28, start: 0, rate: 12, unit: 'Nm', dec: 1, openLabel: '\uD83D\uDD27 Ketatkan', stopLabel: '\u270B Berhenti', spin: { id: 'wrench', axis: 'y', k: -0.06 },
      lowMsg: 'Masih longgar.', highMsg: 'Terlebih ketat! Ulang.', okMsg: 'Klik! Tepat.', run: [['move', 'wrench', [5.2, 1.1, -3.6], 1200]] },
    { short: 'Turun', type: 'pick', title: 'Turunkan lif', q: 'Klik kawalan lif untuk melepaskan kunci dan menurunkan kereta.', hint: 'Kotak kuning pada tiang.',
      begin: [['move', 'drainer', [4.6, 0, -2.6], 1300]], focus: { target: [0, 1.2, 0], radius: 15, beta: 1.1 },
      targets: { ctrl: { msg: 'Kereta turun. Lengan ditarik keluar.' } },
      run: [['fn', m => { const y = OC.ly; m.lab.anim(2400, e => setLift(m, y * (1 - e)), () => m.lab.anim(700, e => setArms(0.9 * e, 0.9 * e))); }]], after: 3400 },
    { short: 'Bonet', type: 'pick', title: 'Buka bonet', q: 'Klik kereta untuk membuka bonet.', hint: 'Kereta biru.', focus: { target: [0, 1.0, 2.4], radius: 6.5, beta: 0.85, alpha: PI / 2 - 0.3 },
      targets: { car: { msg: 'Bonet dibuka. Penutup isi minyak (kuning) di atas enjin.' } },
      run: [['fn', m => m.lab.anim(700, e => fadeBody(1 - 0.75 * e))]] },
    { short: 'Gred', type: 'choice', title: 'Pilih minyak', q: 'Buku manual menyatakan 5W-30.', hint: 'Ikut buku manual.',
      options: [good('Minyak enjin 5W-30', 'Betul.'), bad('Minyak gear 80W-90', 'Terlalu pekat untuk enjin.'), bad('Minyak brek', 'Merosakkan seal.', { pen: 15 })] },
    { short: 'Isi', type: 'gauge', title: 'Isi minyak', q: 'Tuang minyak. Berhenti antara MIN dan MAX (3.7 hingga 4.3 liter).', hint: 'Lebih kurang 4 liter.',
      begin: [['fn', m => { const p = m.O.cap.g.getAbsolutePosition(); m.act(['move', 'oilcan', [p.x + 0.45, p.y + 0.4, p.z], 1200]); m.act(['rot', 'oilcan', [0, 0, 1.0], 1200]); }]],
      max: 6, lo: 3.7, hi: 4.3, start: 0, rate: 0.9, unit: 'liter', dec: 1, openLabel: '\uD83D\uDEE2\uFE0F Tuang', stopLabel: '\u270B Berhenti',
      tick: (m, v) => { if (v > 0.05 && !OC.pour) { OC.pour = 1; const p = m.O.cap.g.getAbsolutePosition(); m.drip(V(p.x + 0.1, p.y + 0.45, p.z), p.y, 6000); } },
      lowMsg: 'Masih rendah.', highMsg: 'Terlebih! Ulang.', okMsg: 'Paras tepat.', run: [['rot', 'oilcan', [0, 0, 0], 800], ['move', 'oilcan', [3.4, 0, -4.6], 1200]] },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan dan semak', q: 'Tutup bonet. Klik kereta untuk menghidupkan enjin dan semak kebocoran.', hint: 'Kereta biru.',
      begin: [['fn', m => m.lab.anim(600, e => fadeBody(0.25 + 0.75 * e))]], focus: { target: [0, 1.2, 0], radius: 15, beta: 1.1, alpha: -PI / 2 - 0.7 },
      targets: { car: { msg: 'Enjin hidup. Lampu minyak padam. Tiada kebocoran.' } }, run: [['shake', 'car', 1600], ['burst', [0.5, 0.5, -3.6], '#9aa2ad', 18]], after: 2200 },
    { short: 'Tong', type: 'choice', title: 'Uruskan minyak terpakai', q: 'Penadah berisi minyak lama. Bagaimana menguruskannya?', hint: 'Minyak terpakai mencemarkan alam.', focus: { target: [5.6, 1, 3], radius: 10, beta: 1.1 },
      options: [good('Tuang ke tong minyak terpakai untuk dikitar semula', 'Betul. Servis siap.', { run: [['move', 'drainer', [6.0, 1.6, 3.4], 1300], ['rot', 'drainer', [0, 0, 0.9], 1300], ['drip', [6.5, 2.2, 3.5], 1.6, 1500]] }),
        bad('Tuang ke longkang', 'Mencemarkan air dan tanah.', { pen: 20 }), bad('Bakar di belakang bengkel', 'Asap beracun.', { pen: 20 })], after: 2800 }
  ]
};
