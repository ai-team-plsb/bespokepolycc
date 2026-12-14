(function () {
  const lab = new Lab({ id: 'elektrik', title: 'Teknologi Elektrik: Pasang Plag 3-Pin pada Pemanas 1000W', radius: 16, beta: 0.85, target: V(2.6, 0.3, -1.2) });
  const sc = lab.scene;
  const table = B.MeshBuilder.CreateBox('table', { width: 26, height: 0.4, depth: 16 }, sc);
  table.position.y = -0.2; table.material = lab.mat('#dbe6f3'); table.isPickable = false;
  const root = new B.TransformNode('plug', sc);
  const P = (m, x, y, z) => { m.position.set(x, y, z); m.parent = root; return m; };
  const box = (n, w, h, d, x, y, z, col, pick) => { const m = B.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, sc); P(m, x, y, z).material = lab.mat(col); m.isPickable = !!pick; return m; };

  // plug shell (open)
  box('base', 3.6, 0.3, 4.8, 0, 0.15, 0, '#f4f0e6');
  box('wl', 0.2, 0.7, 4.8, -1.8, 0.5, 0, '#e9e3d4');
  box('wr', 0.2, 0.7, 4.8, 1.8, 0.5, 0, '#e9e3d4');
  box('wt', 3.6, 0.7, 0.2, 0, 0.5, 2.4, '#e9e3d4');

  // terminals
  const T = {};
  [['E', 0, 1.5, 'E  Bumi'], ['L', 1.1, -0.8, 'L  Api'], ['N', -1.1, -0.8, 'N  Neutral']].forEach(([k, x, z, name]) => {
    const m = B.MeshBuilder.CreateCylinder('term_' + k, { diameter: 0.6, height: 0.45 }, sc);
    P(m, x, 0.52, z).material = lab.mat('#c9a227', { spec: 0.6 }); lab.pk(m, 'term_' + k); T[k] = m;
    lab.label(name, V(x, 1.5, z), { parent: root, w: 1.9, h: 0.5 });
  });

  // fuse
  box('fuseholder', 0.7, 0.45, 1.5, 1.1, 0.45, 0.5, '#d9d2c3');
  const fuse = B.MeshBuilder.CreateCylinder('fusetube', { diameter: 0.32, height: 1.1 }, sc);
  P(fuse, 1.1, 0.8, 0.5).material = lab.mat('#b9d7f5', { alpha: 0.85 }); fuse.rotation.x = Math.PI / 2; fuse.isPickable = false;

  // cable
  const cab = B.MeshBuilder.CreateCylinder('cable', { diameter: 0.8, height: 4.6 }, sc);
  P(cab, 0, 0.5, -4.6).material = lab.mat('#2b2f36'); cab.rotation.x = Math.PI / 2; cab.isPickable = false;

  // cable grip (starts loose beside the plug)
  const grip = box('grip', 1.9, 0.5, 0.6, -4.2, 0.3, -1.5, '#9aa3ad', true);
  grip.material = lab.mat('#9aa3ad', { spec: 0.6 }); lab.pk(grip, 'grip');
  lab.label('Pengepit kabel', V(-4.2, 1.3, -1.5), { parent: root, w: 2.2, h: 0.5 });

  // wires (hidden until the sheath is stripped)
  const gy = lab.stripeMat('#2fa84f', '#f2d21b');
  const W = {};
  [['brown', '#8a4b1e', 'L', -0.6, 'Coklat'], ['blue', '#1f6fd6', 'N', 0, 'Biru'], ['gy', null, 'E', 0.6, 'Hijau-kuning']].forEach(([n, c, right, x]) => {
    const S = V(x * 0.8, 0.5, -2.3), F = V(x * 1.7, 0.42, -0.9 - (n === 'blue' ? 0.3 : 0));
    const w = lab.makeCable('wire_' + n, 0.1, S, F, 0.25, c ? lab.mat(c) : gy);
    w.mesh.parent = root; w.right = right; w.F = F; w.done = false; w.mesh.setEnabled(false); W['wire_' + n] = w;
  });

  // wall socket + lamp (far right)
  const socket = B.MeshBuilder.CreateBox('socket', { width: 0.7, height: 2.4, depth: 2.8 }, sc);
  socket.position.set(7.2, 1.2, -0.4); socket.material = lab.mat('#f7f7f7'); lab.pk(socket, 'socket');
  const sh = B.MeshBuilder.CreateBox('sockethole', { width: 0.1, height: 1.2, depth: 1.8 }, sc);
  sh.position.set(6.85, 1.2, -0.4); sh.material = lab.mat('#2b2f36'); sh.isPickable = false;
  lab.label('Soket dinding', V(7.2, 3.1, -0.4), { w: 2.2, h: 0.5 });
  const stand = B.MeshBuilder.CreateCylinder('stand', { diameter: 0.3, height: 2.0 }, sc);
  stand.position.set(6.6, 1.0, 3.4); stand.material = lab.mat('#555e6b'); stand.isPickable = false;
  const bulb = B.MeshBuilder.CreateSphere('bulb', { diameter: 1.4 }, sc);
  bulb.position.set(6.6, 2.5, 3.4); const bm = lab.mat('#e8e2c8'); bulb.material = bm; bulb.isPickable = false;
  const bl = new B.PointLight('bl', V(6.6, 3, 3.4), sc); bl.intensity = 0; bl.diffuse = new B.Color3(1, 0.85, 0.4);
  const wireToPlug = lab.makeCable('mains', 0.06, V(6.85, 1.0, -0.9), V(6.6, 0.3, 3.2), 0.1, lab.mat('#2b2f36')); wireToPlug.mesh.isPickable = false; wireToPlug.mesh.metadata = null;

  let bulbM = null;
  lab.model('bulb', { size: 1.9, bottom: true, pos: V(6.6, 2.0, 3.4) }).then(h => { if (!h) return; bulb.setEnabled(false); bulbM = h; lab.glow(h, false); });
  lab.model('multimeter', { size: 2.6, bottom: true, pos: V(-4.2, 0, -4.4), rotY: 0.4 });
  lab.model('pliers', { size: 2.6, bottom: true, pos: V(-6.5, 0, 2.2), rotX: Math.PI / 2, rotY: 0.6 });

  const WRONG = {
    'brown>E': 'Wayar api (coklat) pada terminal bumi. Badan peralatan jadi hidup dan boleh menyebabkan kejutan elektrik maut.',
    'brown>N': 'Wayar api pada terminal neutral. Polariti terbalik. Peralatan masih hidup walaupun suis dimatikan.',
    'blue>L': 'Wayar neutral pada terminal api. Polariti terbalik. Bahagian dalam peralatan kekal hidup walaupun suis OFF.',
    'blue>E': 'Wayar neutral pada terminal bumi. Perlindungan bumi hilang. Kebocoran arus tidak dapat disalurkan.',
    'gy>L': 'Wayar bumi pada terminal api. Badan logam peralatan jadi hidup. Fius putus atau orang terkena renjatan.',
    'gy>N': 'Wayar bumi pada terminal neutral. Perlindungan bumi hilang dan litar tidak betul.'
  };
  const GOOD = { L: 'Coklat ke L (Api / Live). Betul.', N: 'Biru ke N (Neutral). Betul.', E: 'Hijau-kuning ke E (Bumi / Earth). Betul.' };

  const steps = [
    { short: 'Mula', type: 'info', title: 'Pengenalan', q: 'Anda akan pasang plag 3-pin (BS 1363) pada pemanas 1000W 240V. Ikut urutan kerja sebenar. Langkah salah ada akibatnya, macam di bengkel.' },
    { short: 'Potong', type: 'choice', title: 'Potong kabel', q: 'Pilih alat untuk memotong kabel ikut panjang yang diperlukan.', hint: 'Alat tukang elektrik untuk wayar kuprum.',
      options: [
        { label: '\u2702\uFE0F Pemotong wayar (side cutter)', ok: true, msg: 'Betul. Potongan bersih dan selamat untuk kabel kuprum.' },
        { label: '\uD83D\uDCCE Gunting kertas', msg: 'Gunting kertas tak sesuai. Mata rosak dan hujung kabel renyuk, sambungan tak kemas.' },
        { label: '\uD83E\uDE9A Gergaji besi', msg: 'Terlalu kasar. Serpihan kuprum bertaburan dan penebat boleh koyak.' }] },
    { short: 'Kupas', type: 'choice', title: 'Kupas selongsong kabel', q: 'Pilih alat untuk mengupas penebat tanpa mencalar teras kuprum.', hint: 'Alat yang ada saiz lubang ikut saiz wayar.',
      onOk: l => { Object.values(W).forEach(w => w.mesh.setEnabled(true)); l.burst(V(0, 0.8, -2.3), '#ffffff', 10); },
      options: [
        { label: '\uD83E\uDDF0 Pengupas wayar (wire stripper)', ok: true, msg: 'Betul. Penebat terkupas, teras kuprum tidak tercalar. Tiga wayar kini kelihatan.' },
        { label: '\uD83D\uDD2A Pisau tajam', msg: 'Pisau mudah mencalar teras kuprum. Wayar mudah putus dan jadi panas pada tempat calar.' },
        { label: '\uD83E\uDDB7 Gigit dengan gigi', msg: 'Bahaya dan tak bersih. Jangan sekali-kali buat begini.' }] },
    { short: 'Sambung', type: 'custom', title: 'Sambung wayar ke terminal', q: 'Klik satu wayar, kemudian klik terminal yang betul. Ulang untuk ketiga-tiga wayar.', hint: 'Coklat = Api (L). Biru = Neutral (N). Hijau-kuning = Bumi (E).',
      run: (l, s) => {
        let sel = null, n = 0;
        l.say('Klik wayar dahulu.', 'info');
        l.onPick = id => {
          if (id.startsWith('wire_')) { const w = W[id]; if (w.done) return; sel = id; l.select(w.mesh); l.say('Wayar dipilih. Sekarang klik terminal.', 'info'); }
          else if (id.startsWith('term_')) {
            if (!sel) { l.say('Pilih wayar dahulu, kemudian terminal.', 'warn'); return; }
            const w = W[sel], term = id.slice(5), tp = T[term].position.add(V(0, 0.28, 0)), name = sel.slice(5);
            l.locked = true; l.select(null);
            if (term === w.right) {
              l.cableMove(w, w.F, tp, 600, () => { w.done = true; l.locked = false; sel = null; n++; l.ok(GOOD[term]); if (n === 3) { l.onPick = null; l.advance(1200); } });
            } else {
              l.cableMove(w, w.F, tp, 450, () => {
                l.burst(l.wpos(tp, root), '#ffd24a', 40);
                l.bad(WRONG[name + '>' + term] || 'Sambungan salah.', 15);
                l.cableMove(w, tp, w.F, 450, () => { l.locked = false; sel = null; });
              });
            }
          }
        };
      } },
    { short: 'Fius', type: 'choice', title: 'Pilih fius', q: 'Pemanas 1000W pada 240V menarik arus kira-kira 4.2A (I = P / V). Pilih fius yang sesuai.', hint: 'Fius mesti lebih sedikit daripada arus kerja, tetapi cukup rendah untuk melindungi wayar.',
      onOk: () => { fuse.material = lab.mat('#7be3a0', { alpha: 0.9 }); },
      options: [
        { label: '1 A', msg: 'Terlalu kecil. Arus 4.2A melebihi 1A, fius putus sebaik pemanas dihidupkan.' },
        { label: '5 A', ok: true, msg: 'Betul. 4.2A muat dalam 5A, dan fius akan putus bila ada litar pintas.' },
        { label: '13 A', msg: 'Terlalu besar. Jika ada litar pintas, fius lambat putus dan wayar nipis boleh terbakar.' }] },
    { short: 'Kepit', type: 'pick', title: 'Pasang pengepit kabel', q: 'Klik pengepit kabel untuk menahan kabel supaya wayar tidak tertarik keluar dari terminal.', hint: 'Cari objek kelabu di sebelah kiri plag.',
      targets: { grip: { msg: 'Betul. Pengepit menahan kabel. Tarikan tidak sampai ke terminal.' } },
      wrong: { term_L: 'Wayar sudah disambung. Sekarang pasang pengepit kabel.', term_N: 'Wayar sudah disambung. Sekarang pasang pengepit kabel.', term_E: 'Wayar sudah disambung. Sekarang pasang pengepit kabel.' },
      onOk: l => { l.anim(800, t => { grip.position.set(-4.2 * (1 - t), 0.3 + 0.55 * t, -1.5 + (-2.75 + 1.5) * t); }); } },
    { short: 'Uji', type: 'pick', title: 'Uji pemanas', q: 'Tolak plag ke dalam soket dinding. Klik soket.', hint: 'Soket putih di sebelah kanan.',
      targets: { socket: { msg: 'Lulus. Lampu menyala. Semua sambungan betul dan selamat.' } },
      onOk: l => {
        l.anim(1100, t => { root.position.x = 4.6 * t; }, () => {
          bm.emissiveColor = new B.Color3(1, 0.9, 0.35); bl.intensity = 1.3; if (bulbM) lab.glow(bulbM, true); l.burst(V(6.6, 2.5, 3.4), '#fff3a0', 20);
        });
      }, after: 2000 }
  ];
  lab.start(steps);
})();
