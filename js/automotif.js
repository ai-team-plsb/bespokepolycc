(function () {
  const lab = new Lab({ id: 'automotif', title: 'Teknologi Automotif: Tukar Minyak Enjin & Penapis', radius: 17, beta: 1.2, target: V(0.5, 1.4, 0) });
  const sc = lab.scene;
  const floor = B.MeshBuilder.CreateBox('floor', { width: 30, height: 0.4, depth: 16 }, sc);
  floor.position.y = -0.2; floor.material = lab.mat('#cfd9e6'); floor.isPickable = false;
  const mk = (n, w, h, d, x, y, z, col, parent) => { const m = B.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, sc); m.position.set(x, y, z); m.material = lab.mat(col); m.isPickable = false; if (parent) m.parent = parent; return m; };
  const cyl = (n, dia, h, x, y, z, col, parent) => { const m = B.MeshBuilder.CreateCylinder(n, { diameter: dia, height: h }, sc); m.position.set(x, y, z); m.material = lab.mat(col, { spec: 0.4 }); m.isPickable = false; if (parent) m.parent = parent; return m; };

  const car = new B.TransformNode('car', sc);
  mk('railA', 9.5, 0.3, 0.3, -0.2, 0.9, -1.7, '#8d99aa', car); mk('railB', 9.5, 0.3, 0.3, -0.2, 0.9, 1.7, '#8d99aa', car);
  mk('shell', 9.5, 1.6, 3.6, -0.2, 1.9, 0, '#3f78c4', car).material = lab.mat('#3f78c4', { alpha: 0.18 });
  [[-3.4, -1.9], [-3.4, 1.9], [2.6, -1.9], [2.6, 1.9]].forEach(([x, z], k) => { const w = cyl('wheel' + k, 1.7, 0.6, x, 0.85, z, '#22262d', car); w.rotation.x = Math.PI / 2; lab.model('tire', { size: 1.8, pos: V(x, 0.85, z), parent: car, rotY: Math.PI / 2 }).then(h => { if (h) w.setEnabled(false); }); });
  mk('block', 3.2, 1.5, 2.0, -1.2, 2.1, 0, '#5b6676', car);
  mk('sump', 3.0, 0.5, 1.8, -1.2, 1.15, 0, '#3b4452', car);
  const plug = cyl('plug', 0.42, 0.3, -1.2, 0.75, 0, '#e5e9ef', car); lab.pk(plug, 'plug'); plug.isPickable = true;
  const filter = cyl('filter', 0.95, 1.2, 0.8, 1.4, 0, '#e8832a', car); lab.pk(filter, 'filter'); filter.isPickable = true;
  lab.label('Plag minyak', V(-1.2, 0.45, -1.2), { w: 1.9, h: 0.5 });
  lab.label('Penapis minyak', V(0.8, 2.6, -1.2), { w: 2.3, h: 0.5 });
  const shellM = car.getChildren().find(m => m.name === 'shell'); shellM.isPickable = false;

  lab.model('carbattery', { size: 1.1, bottom: true, pos: V(1.9, 1.3, 0.8), parent: car });
  lab.model('toolbox', { size: 1.9, bottom: true, pos: V(-5.2, 0, -2.6), rotY: 0.3 });
  lab.model('wrench', { size: 1.6, bottom: true, pos: V(-3.4, 0, -3.6), rotY: 0.8 });

  // jack + stands
  const jackBase = mk('jackbase', 1.6, 0.35, 1.1, 4.4, 0.18, -2.6, '#c9382f');
  const ram = cyl('ram', 0.35, 1.0, 4.4, 0.8, -2.6, '#9aa3ad'); ram.scaling.y = 0.5; ram.position.y = 0.55;
  const stands = [-3.9, 3.0].map((x, k) => { const s = cyl('stand' + k, 0.5, 1.7, x, 0.85, -2.4, '#e0a31a'); s.setEnabled(false); return s; });

  // basin and oil
  const basin = cyl('basin', 2.3, 0.4, 7.2, 0.2, -3, '#4d5968');
  const oil = cyl('oil', 2.0, 0.3, 7.2, 0.12, -3, '#d9981b'); oil.scaling.y = 0.01; oil.setEnabled(false);
  const stream = cyl('stream', 0.14, 1.0, -1.2, 0.0, 0, '#d9981b'); stream.setEnabled(false);
  const puddle = B.MeshBuilder.CreateDisc('puddle', { radius: 1.3, tessellation: 32 }, sc); puddle.rotation.x = Math.PI / 2; puddle.position.set(-1.2, 0.03, 0); puddle.material = lab.mat('#b07a12'); puddle.setEnabled(false); puddle.isPickable = false;

  // dashboard + start
  mk('dash', 2.6, 1.9, 0.4, -6.6, 2.0, 0, '#2a303a');
  const lamp = B.MeshBuilder.CreateDisc('lamp', { radius: 0.35 }, sc); lamp.position.set(-6.6, 2.5, -0.22); lamp.material = lab.mat('#000', { em: '#ff2d2d' }); lamp.isPickable = false;
  lab.label('Lampu minyak', V(-6.6, 3.4, -0.3), { w: 2.2, h: 0.5 });
  const startBtn = cyl('start', 0.8, 0.25, -6.6, 1.5, -0.3, '#22b86a'); startBtn.rotation.x = Math.PI / 2; startBtn.isPickable = true; lab.pk(startBtn, 'start');
  lab.label('START', V(-6.6, 0.8, -0.4), { w: 1.4, h: 0.45 });

  let drained = false, filterOff = false;
  const steps = [
    { short: 'Mula', type: 'info', title: 'Pengenalan', q: 'Kereta pelanggan sampai untuk servis. Tukar minyak enjin dan penapis minyak ikut prosedur bengkel. Tiap langkah ada risiko jika salah.' },
    { short: 'Naik', type: 'choice', title: 'Naikkan kereta', q: 'Bagaimana cara selamat untuk kerja di bawah kereta?', hint: 'Jek hanya untuk mengangkat. Ia bukan untuk menyokong.',
      onOk: l => { l.anim(1400, t => { car.position.y = 0.9 * t; ram.scaling.y = 0.5 + 0.9 * t; ram.position.y = 0.55 + 0.45 * t; }, () => stands.forEach(s => s.setEnabled(true))); },
      options: [
        { label: 'Naikkan dengan jek, terus kerja di bawah', msg: 'Bahaya! Jek boleh gagal dan kereta jatuh. Jangan sekali-kali bergantung pada jek sahaja.', pen: 20, fx: l => { l.burst(V(-1.2, 0.5, -2.5), '#ff8a3a', 30); l.anim(900, t => { car.position.y = 0.9 * Math.sin(t * 3.14); }); } },
        { label: 'Naikkan dengan jek, letak jack stand di titik angkat, turunkan sedikit ke stand', ok: true, msg: 'Betul. Jack stand menyokong beban. Kereta stabil untuk kerja.' },
        { label: 'Sokong dengan timbunan bata', msg: 'Bata boleh pecah di bawah beban. Guna jack stand sahaja.', pen: 15 }] },
    { short: 'Besen', type: 'choice', title: 'Sediakan besen minyak', q: 'Apa dibuat sebelum membuka plag minyak?', hint: 'Minyak lama akan mengalir sebaik plag dibuka.',
      onOk: l => { puddle.setEnabled(false); const from = basin.position.clone(); l.anim(900, t => { basin.position.x = from.x + (-1.2 - from.x) * t; basin.position.z = from.z + (0 - from.z) * t; oil.position.x = basin.position.x; oil.position.z = basin.position.z; }); },
      options: [
        { label: 'Letak besen di bawah plag minyak', ok: true, msg: 'Betul. Minyak lama akan ditadah dan tidak mencemari lantai.' },
        { label: 'Buka plag dahulu, besen kemudian', msg: 'Minyak tumpah ke lantai! Lantai licin dan mencemarkan alam sekitar.', fx: l => { puddle.setEnabled(true); stream.setEnabled(true); stream.scaling.y = 1.5; stream.position.y = 0.3; setTimeout(() => stream.setEnabled(false), 900); } }] },
    { short: 'Alat', type: 'choice', title: 'Pilih alat untuk plag', q: 'Plag minyak berkepala 17 mm. Pilih alat yang betul.', hint: 'Alat yang muat tepat pada kepala bolt.',
      options: [
        { label: 'Sepana soket 17 mm', ok: true, msg: 'Betul. Muat tepat. Kepala plag tidak rosak.' },
        { label: 'Playar', msg: 'Playar membulatkan kepala plag. Nanti plag tak boleh dibuka atau diketatkan.' },
        { label: 'Penukul dan pahat', msg: 'Merosakkan sump enjin. Jangan.', pen: 15 }] },
    { short: 'Buang', type: 'pick', title: 'Buka plag, kosongkan minyak', q: 'Klik plag minyak di bawah sump untuk mengeluarkan minyak lama.', hint: 'Plag logam di bawah enjin.',
      targets: { plug: { msg: 'Minyak lama mengalir ke besen. Tunggu hingga habis.' } },
      wrong: { filter: 'Kosongkan minyak dahulu melalui plag, baru tukar penapis.', start: 'Jangan hidupkan enjin dengan sump kosong.' },
      onOk: l => {
        const w = plug.getAbsolutePosition(); stream.setEnabled(true); oil.setEnabled(true); stream.position.set(-1.2, 0.9 + 0.0, 0); stream.scaling.y = 1.0; plug.setEnabled(false);
        l.anim(2800, t => { oil.scaling.y = Math.max(0.01, t); oil.position.y = 0.12 + 0.15 * t; }, () => { stream.setEnabled(false); drained = true; });
      }, after: 3300 },
    { short: 'Penapis', type: 'pick', title: 'Tanggalkan penapis lama', q: 'Klik penapis minyak untuk membukanya dengan kunci penapis.', hint: 'Silinder oren di sisi enjin.',
      targets: { filter: { msg: 'Penapis lama ditanggalkan. Bersihkan permukaan sambungan.' } },
      onOk: l => { l.anim(700, t => { filter.position.y = 1.4 - 1.1 * t; filter.position.x = 0.8 + 2.0 * t; }, () => { filter.setEnabled(false); filterOff = true; }); } },
    { short: 'Baru', type: 'choice', title: 'Pasang penapis baru', q: 'Bagaimana memasang penapis baru dengan betul?', hint: 'Getah pengedap perlu licin supaya melekat rapat.',
      onOk: l => { filter.material = lab.mat('#2f7bd9', { spec: 0.4 }); filter.position.set(0.8, 1.4, 0); filter.setEnabled(true); },
      options: [
        { label: 'Sapu minyak nipis pada getah, ketatkan dengan tangan', ok: true, msg: 'Betul. Getah melekat rapat dan tidak bocor. Jangan guna alat untuk ketatkan.' },
        { label: 'Pasang kering dan ketatkan sekuat mungkin dengan kunci', msg: 'Getah koyak atau penapis terlalu ketat, sukar dibuka dan boleh bocor.' },
        { label: 'Pasang tanpa mengisi minyak, tak apa', msg: 'Penapis perlu dibasahkan sedikit supaya aliran minyak awal tidak kering.', pen: 5 }] },
    { short: 'Torque', type: 'gauge', title: 'Ketatkan plag dengan torque wrench', q: 'Tekan untuk mengetatkan. Berhenti bila bacaan berada dalam zon hijau (spesifikasi 22 hingga 28 Nm).', hint: 'Terlalu ketat merosakkan ulir sump. Terlalu longgar, plag boleh tercabut.',
      max: 60, lo: 22, hi: 28, start: 0, rate: 12, unit: 'Nm', dec: 1, openLabel: '\uD83D\uDD27 Ketatkan', stopLabel: '\u270B Berhenti',
      lowMsg: 'Masih longgar. Sambung ketatkan.', highMsg: 'Terlebih ketat! Ulir sump boleh rosak dan bocor. Anda mesti buka dan ulang.',
      okMsg: 'Klik! 25 Nm, ikut spesifikasi pengilang.', onOk: l => { plug.setEnabled(true); } },
    { short: 'Gred', type: 'choice', title: 'Pilih minyak', q: 'Buku manual kereta ini menyatakan 5W-30. Pilih minyak yang betul.', hint: 'Sentiasa ikut buku manual kereta.',
      options: [
        { label: 'Minyak enjin 5W-30', ok: true, msg: 'Betul. Ikut spesifikasi pengilang.' },
        { label: 'Minyak gear 80W-90', msg: 'Terlalu pekat untuk enjin. Perlindungan lemah dan enjin boleh rosak.' },
        { label: 'Minyak brek', msg: 'Salah sama sekali. Ia merosakkan getah dan seal dalam enjin.', pen: 15 }] },
    { short: 'Isi', type: 'gauge', title: 'Isi minyak enjin', q: 'Tuang minyak ke dalam enjin. Berhenti bila paras berada antara tanda MIN dan MAX pada dipstick (3.7 hingga 4.3 liter).', hint: 'Kereta ini perlukan lebih kurang 4 liter.',
      max: 6, lo: 3.7, hi: 4.3, start: 0, rate: 0.9, unit: 'liter', dec: 1, openLabel: '\uD83D\uDEE2\uFE0F Tuang minyak', stopLabel: '\u270B Berhenti',
      lowMsg: 'Paras masih rendah. Sambung tuang.', highMsg: 'Terlebih! Minyak berlebihan berbuih dan merosakkan seal. Kena sedut keluar dan isi semula.',
      okMsg: 'Paras tepat antara MIN dan MAX.' },
    { short: 'Uji', type: 'pick', title: 'Hidupkan enjin', q: 'Klik butang START dan semak lampu minyak serta kebocoran.', hint: 'Butang hijau pada papan pemuka.',
      targets: { start: { msg: 'Lampu minyak padam. Tiada kebocoran. Servis siap.' } },
      onOk: l => { lamp.material = lab.mat('#222'); l.burst(V(-6.6, 1.5, -0.3), '#aef2c8', 14); }, after: 1800 }
  ];
  lab.start(steps);
})();
