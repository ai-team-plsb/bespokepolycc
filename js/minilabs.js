/* Practical modules mapped to the real programme outlines:
   SKR (Sijil Servis Kenderaan Ringan): wheels, engine electrical system, engine overhaul, vehicle checks.
   SKE (Sijil Teknologi Elektrik): single-phase installation, electrical machines, solar PV.
   SPU (Penyejukan dan Penyamanan Udara): indoor unit service, unit types. */
const PI = Math.PI;
const good = (label, msg, extra) => Object.assign({ label, msg, ok: true }, extra);
const bad = (label, msg, extra) => Object.assign({ label, msg }, extra);
const info = (q) => ({ short: 'Mula', type: 'info', title: 'Pengenalan', q });
const MINI = {};

/* ---------- AUTOMOTIF ---------- */
MINI.busi = {
  id: 'busi', title: 'Servis Kenderaan Ringan: Tukar Palam Pencucuh', radius: 15, target: [0, 2.8, 0],
  objects: [
    { id: 'stand', pos: [0, 0, 0], bottom: true, box: [6.4, 0.8, 3.4], color: '#566074' },
    { id: 'engine', model: 'four-cylinder-car-engine', size: 4.2, bottom: true, pos: [0, 0.8, 0], box: [3.8, 4, 2.2], color: '#6b7585', label: 'Enjin 4 silinder', lw: 3 },
    { id: 'coil', pos: [-0.9, 5.3, 0.4], box: [0.8, 0.7, 0.8], color: '#e0a31a', pick: true, label: 'Gegelung (coil)' },
    { id: 'oldplug', model: 'sparkplug', size: 1.6, pos: [-0.9, 5.0, 0.4], box: [0.5, 1.6, 0.5], color: '#c8ccd2', pick: true, hidden: true, label: 'Palam lama' },
    { id: 'newplug', model: 'sparkplug', size: 1.6, bottom: true, pos: [4.8, 0, 2.4], box: [0.5, 1.6, 0.5], color: '#e8ecf2', label: 'Palam baru' },
    { id: 'wrench', model: 'wrench', size: 1.8, bottom: true, pos: [-5.2, 1.4, 2.2], box: [1.6, 0.3, 0.5], color: '#8d99aa', label: 'Sepana soket', lw: 2 },
    { id: 'toolbox', model: 'toolbox', size: 2.1, bottom: true, pos: [-5.2, 0, 2.2], box: [2, 1.4, 1], color: '#c9382f', label: 'Kotak alat', lw: 1.6 }
  ],
  steps: [
    info('Enjin kereta pelanggan sukar hidup. Tukar palam pencucuh (spark plug) ikut prosedur servis. Ini sebahagian kerja "penyelenggaraan sistem elektrik enjin".'),
    { short: 'Sedia', type: 'choice', title: 'Keadaan enjin', q: 'Apa keadaan enjin dan bateri sebelum kerja?', hint: 'Bahagian berputar dan voltan tinggi.', focus: { target: [0, 2.8, 0], radius: 12 },
      options: [good('Enjin sejuk dan terminal negatif bateri dicabut', 'Betul. Selamat daripada bahagian panas dan litar pencucuh.'),
        bad('Enjin sedang hidup', 'Bahaya! Bahagian berputar dan voltan tinggi pada kabel palam.', { pen: 15 }),
        bad('Enjin panas supaya mudah dibuka', 'Kepala silinder aluminium mengembang bila panas. Ulir mudah rosak. Tunggu sejuk.')] },
    { short: 'Coil', type: 'pick', title: 'Tanggalkan gegelung', q: 'Klik gegelung pencucuh (kotak kuning) untuk menanggalkannya.', hint: 'Kotak kuning di atas enjin.',
      targets: { coil: { msg: 'Gegelung ditanggalkan. Tempat palam kelihatan.' } }, run: [['move', 'coil', [-0.9, 7.0, 2.2], 700], ['show', 'oldplug']] },
    { short: 'Alat', type: 'choice', title: 'Pilih alat', q: 'Pilih alat untuk mengeluarkan palam.', hint: 'Alat yang melindungi porselin palam.',
      options: [good('Soket palam pencucuh dengan sambungan', 'Betul. Soket khas ada span getah yang memegang porselin dan tidak memecahkannya.', { run: [['move', 'wrench', [-2.4, 6.2, 1.8], 800]] }),
        bad('Playar', 'Playar memecahkan porselin dan tidak boleh memusing lurus.'),
        bad('Sepana biasa 17 mm', 'Tidak muat. Ia akan tergelincir dan merosakkan palam.')] , after: 1800 },
    { short: 'Cabut', type: 'pick', title: 'Cabut palam lama', q: 'Klik palam lama untuk mengeluarkannya.', hint: 'Palam kelabu di dalam lubang.',
      targets: { oldplug: { msg: 'Palam lama keluar. Periksa hujungnya.' } }, run: [['move', 'oldplug', [-3.0, 0.8, 3.2], 900], ['spin', 'oldplug', 'y', 2, 900]], after: 1800 },
    { short: 'Periksa', type: 'choice', title: 'Periksa palam lama', q: 'Hujung palam lama berwarna hitam dan berjelaga. Apa maksudnya?', hint: 'Palam yang sihat berwarna perang cair.',
      options: [good('Campuran bahan api terlalu kaya atau pembakaran tidak sempurna', 'Betul. Perlu semak sistem bahan api dan penapis udara juga.'),
        bad('Enjin terlalu panas', 'Enjin terlalu panas memberi hujung putih dan melepuh, bukan hitam.'),
        bad('Normal, itulah warna palam yang baik', 'Palam yang sihat berwarna perang cair. Hitam berjelaga menunjukkan masalah.')] },
    { short: 'Gap', type: 'choice', title: 'Jarak elektrod', q: 'Sebelum dipasang, bagaimana menetapkan jarak elektrod (gap)?', hint: 'Guna alat ukur yang betul.',
      options: [good('Ukur dengan feeler gauge ikut spesifikasi buku manual', 'Betul. Jarak mesti tepat supaya percikan kuat.'),
        bad('Agak-agak dengan mata', 'Gap yang salah menyebabkan enjin tersentak dan boros.'),
        bad('Terus pasang, gap tidak penting', 'Gap penting. Terlalu besar atau kecil, percikan lemah.')] },
    { short: 'Torque', type: 'gauge', title: 'Ketatkan palam', q: 'Tekan untuk mengetatkan. Berhenti antara 20 dan 25 Nm (nilai contoh, ikut buku manual).', hint: 'Terlalu ketat merosakkan ulir kepala silinder.',
      begin: [['move', 'newplug', [-0.9, 5.0, 0.4], 900], ['move', 'wrench', [-0.9, 6.4, 1.2], 900]],
      max: 50, lo: 20, hi: 25, start: 0, rate: 9, unit: 'Nm', dec: 1, openLabel: '\uD83D\uDD27 Ketatkan', stopLabel: '\u270B Berhenti', spin: { id: 'wrench', axis: 'y', k: -0.05 },
      lowMsg: 'Masih longgar. Sambung ketatkan.', highMsg: 'Terlebih ketat! Ulir kepala silinder boleh rosak. Ulang.', okMsg: 'Klik! Tepat ikut spesifikasi.', run: [['burst', [-0.9, 5.8, 0.4], '#ffffff', 12]] },
    { short: 'Siap', type: 'pick', title: 'Pasang semula gegelung', q: 'Klik gegelung untuk memasangnya semula.', hint: 'Kotak kuning yang tadi ditanggalkan.',
      targets: { coil: { msg: 'Gegelung dipasang. Hidupkan enjin untuk menguji. Servis siap.' } }, run: [['move', 'coil', [-0.9, 5.3, 0.4], 800], ['burst', [-0.9, 5.8, 0.4], '#9dffb8', 16]], after: 2000 }
  ]
};

const fadeCar = (h, a) => h.getChildMeshes().filter(x => /Cube\.012/.test(x.name)).forEach(x => { if (x.material) { x.material = x.material.clone(x.material.name + '_f'); x.material.alpha = a; x.material.transparencyMode = 2; } });
MINI.bateri = {
  id: 'bateri', title: 'Servis Kenderaan Ringan: Jump-Start dan Semak Bateri', radius: 12, beta: 0.95, target: [0, 1, 3.6],
  objects: [
    { id: 'car1', model: 'car', size: 6.5, bottom: true, pos: [-4, 0, 3.6], rot: [0, PI / 2, 0], box: [6.5, 2, 2.6], color: '#4a78b5', onLoad: (m, r, h) => fadeCar(h, 0.35) },
    { id: 'car2', model: 'car', size: 6.5, bottom: true, pos: [4, 0, 3.6], rot: [0, -PI / 2, 0], box: [6.5, 2, 2.6], color: '#2f9e6a', onLoad: (m, r, h) => fadeCar(h, 0.35) },
    { id: 'deadbat', model: 'carbattery', size: 0.9, bottom: true, pos: [-1.9, 0.35, 3.2], box: [0.9, 0.7, 0.55], color: '#333' },
    { id: 'goodbat', model: 'carbattery', size: 0.9, bottom: true, pos: [1.9, 0.35, 3.2], box: [0.9, 0.7, 0.55], color: '#333' },
    { id: 'tagL', pos: [-4.2, 0.02, 2.0], box: [0.01, 0.01, 0.01], color: '#ffffff', label: 'Kereta rosak', lw: 1.8 },
    { id: 'tagR', pos: [4.2, 0.02, 2.0], box: [0.01, 0.01, 0.01], color: '#ffffff', label: 'Kereta penderma', lw: 2.2 },
    { id: 'dp', shape: 'cyl', pos: [-2.15, 1.18, 3.2], box: [0.26, 0.18, 0.26], color: '#ff2a2a', pick: true, label: '+ lemah', lw: 1.6 },
    { id: 'gp', shape: 'cyl', pos: [1.65, 1.18, 3.2], box: [0.26, 0.18, 0.26], color: '#ff2a2a', pick: true, label: '+', lw: 0.8 },
    { id: 'gn', shape: 'cyl', pos: [2.15, 1.18, 3.2], box: [0.26, 0.18, 0.26], color: '#111111', pick: true, label: '\u2212', lw: 0.8 },
    { id: 'dg', pos: [-2.7, 0.95, 4.0], box: [0.34, 0.34, 0.34], color: '#c0c8d2', pick: true, label: 'Bolt enjin', lw: 1.8 },
    { id: 'jumper', model: 'jumper', size: 2.4, bottom: true, pos: [0, 0, 1.0], box: [2.4, 0.2, 1], color: '#d63b3b', label: 'Kabel jumper', lw: 1.8 },
    { id: 'meter', model: 'multimeter', size: 1.4, bottom: true, pos: [-4.2, 0, 1.0], box: [0.6, 1.4, 0.3], color: '#e0a31a', label: 'Multimeter', lw: 1.8 }
  ],
  steps: [
    info('Kereta pelanggan tidak boleh hidup kerana bateri lemah. Bonet kedua-dua kereta dibuka. Ukur bateri, kemudian jump-start dengan kabel jumper ikut urutan yang selamat.'),
    { short: 'Ukur', type: 'choice', title: 'Ukur voltan bateri', q: 'Prob multimeter diletak pada terminal bateri lemah (enjin mati). Bacaan 11.4 V. Apa maksudnya?', hint: 'Bateri penuh kira-kira 12.6 V.', focus: { target: [-1.9, 1, 3.2], radius: 6 },
      begin: [['move', 'meter', [-2.9, 0, 1.9], 900], ['fn', m => { m.act(['cable', 'pr', [-2.9, 0.9, 1.9], [-2.15, 1.18, 3.2], '#d63b3b', -0.2, 0.03]); m.act(['cable', 'pb', [-2.85, 0.9, 1.9], [-1.65, 1.18, 3.2], '#222', -0.2, 0.03]); m.act(['text', 'meter', '11.4 V']); }]],
      options: [good('Bateri lemah, perlu di-jump atau dicas', 'Betul. 11.4 V jauh di bawah 12.6 V.', { run: [['uncable', 'pr'], ['uncable', 'pb'], ['move', 'meter', [-4.2, 0, 1.0], 800]] }),
        bad('Bateri penuh, masalah di tempat lain', 'Bateri penuh kira-kira 12.6 V. 11.4 V sudah lemah.'),
        bad('Bateri rosak, buang segera', 'Belum tentu. Bateri lemah boleh di-jump atau dicas dahulu.')] },
    { short: 'Sedia', type: 'choice', title: 'Sebelum sambung', q: 'Sebelum menyambung kabel jumper:', hint: 'Elak percikan.', focus: { target: [0, 1, 3.4], radius: 9 },
      options: [good('Matikan enjin kedua-dua kereta, pastikan klem merah dan hitam tidak bersentuhan', 'Betul.', { run: [['move', 'jumper', [0, 0, 1.8], 700]] }),
        bad('Hidupkan enjin kedua-duanya dahulu', 'Risiko percikan dan lonjakan arus.'),
        bad('Sambung sesuka hati asalkan merah dan hitam', 'Urutan penting. Salah urutan boleh mencetus letupan gas hidrogen.', { pen: 15 })] },
    { short: 'Sambung', type: 'seq', title: 'Sambung kabel jumper', q: 'Klik ikut urutan: (1) + bateri lemah, (2) + bateri penderma, (3) \u2212 bateri penderma, (4) bolt enjin kereta rosak.', hint: 'Merah ke positif dahulu. Hitam terakhir ke logam, bukan ke \u2212 bateri lemah.',
      order: ['dp', 'gp', 'gn', 'dg'], wrong: 'Urutan salah: + lemah, + penderma, \u2212 penderma, kemudian bolt enjin kereta rosak.',
      msgs: { dp: 'Klem merah pada + bateri lemah.', gp: 'Kabel merah disambung ke + bateri penderma.', gn: 'Klem hitam pada \u2212 bateri penderma.', dg: 'Kabel hitam ke bolt enjin. Percikan terakhir jauh dari bateri.' },
      on: { gp: [['hide', 'jumper'], ['cable', 'red', [-2.15, 1.18, 3.2], [1.65, 1.18, 3.2], '#d63b3b', -0.9, 0.06]], dg: [['cable', 'blk', [2.15, 1.18, 3.2], [-2.7, 0.95, 4.2], '#222', -0.9, 0.06]] } },
    { short: 'Tunggu', type: 'choice', title: 'Urutan hidupkan', q: 'Apa urutan menghidupkan kereta?', hint: 'Beri masa bateri lemah mengecas.',
      options: [good('Hidupkan kereta penderma, tunggu beberapa minit, kemudian hidupkan kereta rosak', 'Betul.', { run: [['shake', 'car2', 1200], ['flow', ['red', 'blk'], '#ffb347']] }),
        bad('Terus hidupkan kereta rosak', 'Bateri penderma sahaja tidak cukup. Hidupkan enjin penderma dahulu.'),
        bad('Pecut enjin penderma sekuat mungkin', 'Tidak perlu. Boleh merosakkan alternator.')], after: 1600 },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan kereta rosak', q: 'Klik bateri lemah untuk mencuba menghidupkan kereta rosak.', hint: 'Bateri di kiri.',
      targets: { dp: { msg: 'Enjin kereta rosak hidup.' } }, run: [['shake', 'car1', 1400], ['burst', [-4, 1.6, 3.6], '#aef2c8', 16]], after: 2000 },
    { short: 'Cabut', type: 'seq', title: 'Cabut kabel', q: 'Cabut kabel mengikut urutan terbalik.', hint: 'Mula dari bolt enjin.',
      order: ['dg', 'gn', 'gp', 'dp'], wrong: 'Urutan terbalik: bolt enjin, \u2212 penderma, + penderma, + lemah.',
      msgs: { dg: 'Klem hitam dari bolt enjin.', gn: 'Klem hitam dari \u2212 penderma.', gp: 'Klem merah dari + penderma.', dp: 'Klem merah dari + lemah. Selesai.' },
      on: { gn: [['uncable', 'blk']], dp: [['uncable', 'red'], ['show', 'jumper']] } },
    { short: 'Cas', type: 'choice', title: 'Semak pengecasan', q: 'Enjin hidup. Multimeter pada bateri menunjukkan 13.9 V. Apa maksudnya?', hint: 'Alternator mengecas bateri.',
      begin: [['text', 'meter', '13.9 V']],
      options: [good('Alternator mengecas dengan betul (kira-kira 13.8 hingga 14.4 V)', 'Betul. Servis siap.'),
        bad('Bateri terlebih cas', 'Terlebih cas bermula kira-kira 14.8 V.'),
        bad('Alternator rosak', 'Alternator rosak memberi kira-kira 12 V atau kurang.')] }
  ]
};

/* Tayar: one continuous scene. The wheel that comes off is the car's OWN front wheel mesh (split from car.glb at runtime). */
const T = { W: null, car: null, lift: 1.1 };
const STAR = ['n1', 'n3', 'n5', 'n2', 'n4'];
const bbox = mesh => { mesh.computeWorldMatrix(true); return mesh.getBoundingInfo().boundingBox; };
const toLocal = (mesh, wd) => B.Vector3.TransformNormal(wd, mesh.parent.getWorldMatrix().clone().invert());
function partMove(lab, mesh, wd, ms, done) { const ld = toLocal(mesh, wd), p0 = mesh.position.clone(); lab.anim(ms, e => mesh.position.copyFrom(p0.add(ld.scale(e))), done); }
function partSpin(lab, mesh, turns, ms) { const ax = toLocal(mesh, V(0, 0, 1)).normalize(); let last = 0; lab.anim(ms, e => { const a = e * turns * 2 * PI; mesh.rotate(ax, a - last, B.Space.LOCAL); last = a; }); }
const nutPos = (id) => T.mini.O[id].g.getAbsolutePosition();
const wrenchTo = (id) => ['fn', m => { const n = nutPos(id); m.act(['move', 'wrench', [n.x - 0.4, n.y - 0.1, n.z - 0.9], 450]); m.act(['spin', id, 'z', 0.5, 450]); }];

MINI.tayar = {
  id: 'tayar', title: 'Servis Kenderaan Ringan: Selenggara Roda (Tukar Tayar)', radius: 11, beta: 1.1, target: [0, 1.2, 2],
  objects: [
    { id: 'car', model: 'car', size: 8.6, bottom: true, pos: [0, 0, 3.0], rot: [0, PI / 2, 0], box: [8.6, 2.2, 3.4], color: '#4a78b5',
      onLoad: (m, rec, h) => {
        T.mini = m; T.car = rec;
        [rec.g, h].concat(h.getDescendants(false)).forEach(n => n.computeWorldMatrix && n.computeWorldMatrix(true));
        const cand = h.getChildMeshes().filter(x => /FrontLeft|FrontRight/.test(x.name));
        const pick = cand.map(x => ({ mesh: x, bb: bbox(x) })).sort((a, b) => B.Vector3.Distance(a.bb.centerWorld, m.lab.cam.position) - B.Vector3.Distance(b.bb.centerWorld, m.lab.cam.position))[0];
        const bb = pick.bb, c = bb.centerWorld.clone(), ext = bb.extendSizeWorld.clone();
        pick.mesh.setPivotPoint(bb.center);
        const R = Math.max(ext.x, ext.y), zf = c.z - ext.z - 0.2;
        T.W = { mesh: pick.mesh, c, R, half: ext.z };
        const pts = [90, 18, -54, -126, 162].map(a => [c.x + Math.cos(a * PI / 180) * R * 0.34, c.y + Math.sin(a * PI / 180) * R * 0.34]);
        pts.forEach((q, k) => { const r = m.add({ id: 'n' + (k + 1), shape: 'cyl', pos: [q[0], q[1], zf], box: [R * 0.2, R * 0.2, R * 0.2], color: '#e3b52c', pick: true }); r.g.rotation.x = -PI / 2; r.g.setParent(rec.g); const a = [90, 18, -54, -126, 162][k] * PI / 180; r.label = m.lab.label(String(k + 1), V(Math.cos(a) * R * 0.3, 0.25, Math.sin(a) * R * 0.3), { w: 0.26, h: 0.24, parent: r.g }); r.label.rotation.x = 0; });
        const base = pick.mesh.name.replace(/_primitive\d+$/, ''); cand.filter(x => x.name.indexOf(base) === 0).forEach(x => x.setEnabled(false)); const g = m.add({ id: 'oldwheel', model: 'tire', size: R * 2.05, pos: [c.x, c.y, c.z], rot: [0, PI / 2, 0], box: [R * 2, R * 2, ext.z * 2], pick: true, color: '#222' }); g.g.setParent(rec.g);
        m.add({ id: 'newtire', model: 'tire', size: R * 2.1, pos: [c.x + 3.4, R, c.z - 3.2], rot: [0, PI / 2, 0], box: [R * 2, R * 2, 0.7], color: '#222', pick: true, label: 'Tayar baru', lw: 1.5 });
        m.add({ id: 'jack', pos: [c.x - 3.2, 0, c.z + 1.4], bottom: true, box: [1.6, 0.4, 1.0], color: '#c9382f', pick: true, label: 'Jek troli', lw: 1.4 });
        m.add({ id: 'ram', pos: [c.x - 3.2, 0.4, c.z + 1.4], bottom: true, box: [0.3, 0.3, 0.3], color: '#c5ccd6', hidden: true });
        m.add({ id: 'stand', shape: 'cyl', pos: [c.x - 1.6, 0, c.z + 1.7], bottom: true, box: [0.5, 0.9, 0.5], color: '#e0a31a', hidden: true, pick: true, label: 'Jack stand', lw: 1.6 });
        m.add({ id: 'wrench', model: 'wrench', size: 2.4, bottom: true, pos: [c.x + 2.4, 0, c.z - 2.4], box: [2, 0.3, 0.6], color: '#8d99aa', label: 'Sepana roda', lw: 1.5 });
        m.lab.focus({ target: c.clone(), radius: 11, beta: 1.15 });
      } }
  ],
  steps: [
    { short: 'Mula', type: 'info', title: 'Pengenalan', q: 'Tayar hadapan kiri kereta pelanggan haus di tepi sahaja. Tukar tayar itu, di atas kereta yang sama, ikut prosedur "selenggara roda". Semua dilakukan pada roda sebenar kereta.' },
    { short: 'Sedia', type: 'choice', title: 'Letak kereta', q: 'Sebelum sebarang kerja, bagaimana kereta diletakkan?', hint: 'Kereta tidak boleh bergolek.',
      options: [good('Tanah rata dan keras, brek tangan ditarik, gear di P atau 1, penghalang pada roda bertentangan', 'Betul. Kereta tidak boleh bergolek semasa diangkat.'),
        bad('Di cerun supaya mudah naikkan jek', 'Bahaya. Kereta boleh bergolek turun dan jatuh daripada jek.', { pen: 20 }),
        bad('Di tepi jalan raya dengan enjin hidup', 'Bahaya daripada kenderaan lain dan bahagian enjin yang berputar.', { pen: 15 })] },
    { short: 'Longgar', type: 'seq', title: 'Longgarkan nat (tayar masih di tanah)', q: 'Longgarkan nat dengan corak bintang: 1, 3, 5, 2, 4. Hanya separuh pusingan, tayar masih di atas tanah.', hint: 'Tayar di tanah memegang roda supaya tidak berpusing.',
      begin: [['fn', m => m.lab.focus({ target: T.W.c.clone(), radius: 8, beta: 1.15 })]],
      order: STAR, wrong: 'Ikut corak bintang 1, 3, 5, 2, 4.', msgs: { n1: 'Nat 1 dilonggarkan.', n3: 'Nat 3 dilonggarkan.', n5: 'Nat 5 dilonggarkan.', n2: 'Nat 2 dilonggarkan.', n4: 'Nat 4 dilonggarkan. Semua longgar separuh pusingan.' },
      on: { n1: [wrenchTo('n1')], n3: [wrenchTo('n3')], n5: [wrenchTo('n5')], n2: [wrenchTo('n2')], n4: [wrenchTo('n4')] } },
    { short: 'Titik jek', type: 'choice', title: 'Titik letak jek', q: 'Di mana jek diletakkan di bawah kereta?', hint: 'Ikut tanda pengilang di bawah sill.',
      options: [good('Titik angkat pada rel atau sill yang ditanda pengilang, berdekatan roda', 'Betul. Titik ini kuat dan tidak rosak.', { run: [['fn', m => { const c = T.W.c; m.act(['move', 'jack', [c.x - 0.9, 0, c.z + 1.3], 900]); m.act(['show', 'ram']); m.act(['move', 'ram', [c.x - 0.9, 0.4, c.z + 1.3], 900]); m.lab.focus({ target: V(c.x, 0.9, c.z), radius: 9, beta: 1.2 }); }]] }),
        bad('Di bawah sump enjin', 'Sump nipis dan boleh kemik atau bocor. Jangan angkat di situ.', { pen: 15 }),
        bad('Di bawah bumper plastik', 'Bumper pecah. Ia tidak menanggung berat kereta.', { pen: 15 })], after: 1800 },
    { short: 'Angkat', type: 'pick', title: 'Angkat kereta', q: 'Klik jek untuk mengepam dan mengangkat kereta sehingga tayar tidak lagi menyentuh tanah.', hint: 'Jek merah di bawah kereta.',
      targets: { jack: { msg: 'Kereta terangkat. Jangan masuk ke bawah hanya dengan jek.' } },
      run: [['fn', m => { const car = T.car.g, y0 = car.position.y, ram = m.O.ram.g; m.lab.anim(1800, e => { car.position.y = y0 + T.lift * e; ram.scaling.y = 1 + 5 * e; }); }]], after: 2400 },
    { short: 'Stand', type: 'pick', title: 'Letak jack stand', q: 'Letak jack stand di bawah kereta sebelum menanggalkan roda. Klik jack stand.', hint: 'Jack stand kuning di sebelah jek.',
      begin: [['show', 'stand']],
      targets: { stand: { msg: 'Jack stand menyokong kereta. Jek hanyalah tambahan.' } },
      run: [['fn', m => { const c = T.W.c; m.act(['move', 'stand', [c.x - 1.6, 0, c.z + 1.3], 700]); m.act(['scale', 'stand', [1, 1.6, 1], 700]); }]] },
    { short: 'Buka', type: 'seq', title: 'Tanggalkan nat', q: 'Klik nat 1 hingga 5 untuk menanggalkannya sepenuhnya.', hint: 'Nombor di atas setiap nat.',
      focus: null, order: ['n1', 'n2', 'n3', 'n4', 'n5'], wrong: 'Buka satu demi satu ikut nombor.',
      msgs: { n1: 'Nat 1.', n2: 'Nat 2.', n3: 'Nat 3.', n4: 'Nat 4.', n5: 'Semua nat dikeluarkan. Simpan dalam dulang.' },
      on: { n1: [wrenchTo('n1'), ['hide', 'n1']], n2: [wrenchTo('n2'), ['hide', 'n2']], n3: [wrenchTo('n3'), ['hide', 'n3']], n4: [wrenchTo('n4'), ['hide', 'n4']], n5: [wrenchTo('n5'), ['hide', 'n5']] } },
    { short: 'Cabut', type: 'pick', title: 'Tarik tayar keluar', q: 'Klik tayar pada kereta untuk menariknya keluar dari hab.', hint: 'Tayar hitam pada kereta.',
      targets: { oldwheel: { msg: 'Tayar lama keluar dari hab. Ia tayar yang sama pada kereta tadi.' } },
      run: [['fn', m => { const w = T.W, g = m.O.oldwheel.g; g.setParent(null); const p0 = g.position.clone(), p1 = p0.add(V(0, 0, -2.0)), p2 = V(w.c.x - 2.2, w.R, w.c.z - 3.0); m.lab.anim(900, e => g.position.copyFrom(B.Vector3.Lerp(p0, p1, e)), () => m.lab.anim(900, e => { g.position.copyFrom(B.Vector3.Lerp(p1, p2, e)); g.rotation.z = e * 0.4; })); }]], after: 2600 },
    { short: 'Periksa', type: 'choice', title: 'Periksa tayar lama', q: 'Tayar lama haus di tepi sahaja. Apa puncanya?', hint: 'Fikir tekanan angin dan penjajaran.', focus: { target: [-1.5, 1.2, 1], radius: 9 },
      options: [good('Tekanan angin rendah atau penjajaran roda bermasalah', 'Betul. Semak tekanan dan buat penjajaran roda.'),
        bad('Tayar jenama murah sahaja', 'Jenama tidak menyebabkan haus di tepi sahaja.'),
        bad('Pemandu terlalu laju', 'Kelajuan tidak menyebabkan haus hanya di tepi.')] },
    { short: 'Pasang', type: 'pick', title: 'Pasang tayar baru', q: 'Klik tayar baru untuk menaikkannya ke hab yang sama pada kereta.', hint: 'Tayar hitam di kanan lantai.', focus: { target: [0, 1.4, 1], radius: 9 },
      targets: { newtire: { msg: 'Tayar baru dipasang pada hab.' } },
      run: [['fn', m => { const w = T.W, g = m.O.newtire.g; const to = V(w.c.x, w.c.y + T.lift, w.c.z), from = g.position.clone(); m.lab.anim(1300, e => { g.position.copyFrom(B.Vector3.Lerp(from, to, e)); g.position.y += Math.sin(e * PI) * 0.8; }, () => { g.setParent(T.car.g); const L = m.O.newtire.label; if (L) { m.lab.hintMeshes.splice(m.lab.hintMeshes.indexOf(L), 1); L.dispose(); } ['n1', 'n2', 'n3', 'n4', 'n5'].forEach(id => { m.act(['show', id]); m.act(['color', id, '#d4a92a']); }); }); }]], after: 2200 },
    { short: 'Bintang', type: 'seq', title: 'Pasang nat dengan corak bintang', q: 'Ketatkan nat dengan tangan ikut corak bintang: 1, 3, 5, 2, 4.', hint: 'Corak bintang menjadikan tayar duduk sekata.',
      order: STAR, wrong: 'Ikut corak bintang 1, 3, 5, 2, 4 supaya tayar duduk sekata.',
      msgs: { n1: 'Nat 1.', n3: 'Nat 3.', n5: 'Nat 5.', n2: 'Nat 2.', n4: 'Nat 4. Corak bintang siap.' },
      on: { n1: [['color', 'n1', '#22b86a'], wrenchTo('n1')], n3: [['color', 'n3', '#22b86a'], wrenchTo('n3')], n5: [['color', 'n5', '#22b86a'], wrenchTo('n5')], n2: [['color', 'n2', '#22b86a'], wrenchTo('n2')], n4: [['color', 'n4', '#22b86a'], wrenchTo('n4')] } },
    { short: 'Turun', type: 'pick', title: 'Turunkan kereta', q: 'Alihkan jack stand, kemudian klik jek untuk melepaskan tekanan dan menurunkan kereta ke tanah.', hint: 'Jek merah.', focus: { target: [0, 1.0, 2.5], radius: 11 },
      begin: [['hide', 'stand']],
      targets: { jack: { msg: 'Kereta diturunkan perlahan ke tanah.' } },
      run: [['fn', m => { const car = T.car.g, y0 = car.position.y, ram = m.O.ram.g; if (T.W.pulled) partMove(m.lab, T.W.mesh, V(0, T.lift, 0), 1600); m.lab.anim(1600, e => { car.position.y = y0 - T.lift * e; ram.scaling.y = 6 - 5 * e; }); }]], after: 2200 },
    { short: 'Torque', type: 'gauge', title: 'Torque wrench', q: 'Ketatkan nat dengan torque wrench antara 100 dan 120 Nm (nilai contoh, ikut buku manual).', hint: 'Terlebih ketat boleh patahkan stud.',
      begin: [['fn', m => m.lab.focus({ target: T.W.c.clone(), radius: 8, beta: 1.15 })]],
      max: 180, lo: 100, hi: 120, start: 0, rate: 28, unit: 'Nm', openLabel: '\uD83D\uDD27 Ketatkan', stopLabel: '\u270B Berhenti',
      lowMsg: 'Masih longgar. Sambung.', highMsg: 'Terlebih ketat! Stud boleh patah. Ulang.', okMsg: 'Tepat ikut spesifikasi.', run: [wrenchTo('n1')] },
    { short: 'Angin', type: 'gauge', title: 'Isi angin tayar', q: 'Isi angin ikut pelekat di pintu kereta (contoh 32 psi). Berhenti antara 30 dan 34 psi.', hint: 'Tayar kurang angin boros dan haus di tepi.',
      max: 50, lo: 30, hi: 34, start: 18, rate: 5, unit: 'psi', openLabel: '\uD83D\uDCA8 Isi angin', stopLabel: '\u270B Berhenti',
      lowMsg: 'Masih kurang. Sambung isi.', highMsg: 'Terlebih angin. Tayar keras dan kurang cengkaman. Ulang.', okMsg: 'Tekanan betul.' },
    { short: 'Semak', type: 'choice', title: 'Selepas memandu', q: 'Selepas memandu kira-kira 50 hingga 100 km dengan tayar baru, apa dibuat?', hint: 'Nat boleh menjadi longgar sedikit.',
      options: [good('Semak semula torque nat', 'Betul. Nat boleh longgar sedikit selepas tayar duduk. Servis roda siap.'),
        bad('Tidak perlu, sudah diketatkan', 'Nat tetap perlu disemak semula untuk keselamatan.'),
        bad('Longgarkan sedikit supaya tayar boleh bernafas', 'Salah dan bahaya. Nat longgar menyebabkan roda tertanggal.', { pen: 20 })] }
  ]
};

MINI.enjin = {
  id: 'enjin', title: 'Servis Kenderaan Ringan: Rombak Rawat Enjin', radius: 23, beta: 1.1, target: [3.5, 1.8, -0.5],
  objects: [
    { id: 'stand', pos: [1, 0, 0], bottom: true, box: [5, 0.4, 3], color: '#566074' },
    { id: 'engine', model: 'four-cylinder-car-engine', size: 4.4, bottom: true, pos: [1, 0.4, 0], box: [4, 2.6, 2], color: '#6b7585', label: 'Enjin', lw: 1.6 },
    { id: 'hoist', model: 'engine-hoist-crane', size: 7, bottom: true, pos: [-4.5, 0, 2], box: [3, 6, 3], color: '#c9382f', label: 'Kren enjin', lw: 2 },
    { id: 'lp', pos: [1, 3.3, 0], box: [0.5, 0.3, 0.5], color: '#e0a31a', pick: true, label: 'Titik angkat', lw: 2.2 },
    { id: 'crank', model: 'engine-crankshaft', size: 2.8, bottom: true, pos: [4.5, 0, -3.2], box: [2.8, 1, 1], color: '#8d99aa', pick: true, label: 'A', lw: 0.8 },
    { id: 'piston', model: 'engine-piston-assembly', size: 2.4, bottom: true, pos: [7, 0, -3.2], box: [2, 1.6, 1.4], color: '#8d99aa', pick: true, label: 'B', lw: 0.8 },
    { id: 'cutaway', model: 'four-stroke-engine-cutaway', size: 3, bottom: true, pos: [9.6, 0, -3.2], box: [3, 3, 2], color: '#8d99aa', pick: true, label: 'C', lw: 0.8 },
    { id: 'v8', model: 'v8-engine-block', size: 3, bottom: true, pos: [12.4, 0, -3.2], box: [3, 2, 2], color: '#8d99aa', pick: true, label: 'D', lw: 0.8 }
  ],
  steps: [
    info('Enjin perlu dirombak rawat. Cabut enjin dari kenderaan dengan kren, kemudian kenal pasti bahagian utamanya. Ini sebahagian "merombak rawat enjin".'),
    { short: 'Sedia', type: 'choice', title: 'Sebelum cabut enjin', q: 'Apa disediakan sebelum enjin diangkat?', hint: 'Semua sambungan mesti diputuskan.', focus: { target: [0, 2, 0], radius: 14 },
      options: [good('Kosongkan minyak dan penyejuk, cabut bateri, tanda dan cabut semua wayar dan hos', 'Betul. Tiada apa yang masih bersambung.'),
        bad('Terus angkat, wayar dan hos akan putus sendiri', 'Wayar dan hos yang masih bersambung boleh merosakkan enjin dan mencederakan orang.', { pen: 15 }),
        bad('Cabut penyejuk selepas enjin terangkat', 'Cecair tertumpah dan lantai licin. Kosongkan dahulu.')] },
    { short: 'Rantai', type: 'choice', title: 'Pautan kren', q: 'Rantai kren dipasang pada bahagian mana?', hint: 'Bahagian yang ditetapkan pengilang.',
      options: [good('Titik angkat enjin yang ditetapkan', 'Betul. Titik ini direka menahan berat enjin.'),
        bad('Manifold ambil masuk', 'Manifold nipis dan boleh patah. Enjin jatuh.', { pen: 15 }),
        bad('Wayar pendawaian', 'Wayar tidak mampu menahan berat enjin.')] },
    { short: 'Angkat', type: 'pick', title: 'Angkat enjin', q: 'Klik titik angkat (kotak kuning) untuk menyambung rantai. Kren akan mengangkat enjin.', hint: 'Kotak kuning di atas enjin.',
      targets: { lp: { msg: 'Rantai disambung. Kren mengangkat enjin perlahan-lahan.' } }, run: [['move', 'engine', [1, 2.6, 0], 1800], ['move', 'lp', [1, 5.5, 0], 1800]], after: 2600 },
    { short: 'Kenal 1', type: 'pick', title: 'Kenal pasti bahagian (1)', q: 'Klik bahagian yang menukar gerakan lurus omboh kepada putaran.', hint: 'Ia ialah aci engkol (crankshaft).', focus: { target: [8.5, 1.5, -3], radius: 13 },
      targets: { crank: { msg: 'Betul. Crankshaft (aci engkol) menukar gerakan lurus kepada putaran.' } }, wrong: { piston: 'Itu omboh (piston). Ia yang bergerak naik turun.', cutaway: 'Itu keratan enjin empat lejang.', v8: 'Itu blok enjin V8.' }, run: [['shake', 'crank', 700]] },
    { short: 'Kenal 2', type: 'pick', title: 'Kenal pasti bahagian (2)', q: 'Klik bahagian yang bergerak naik turun dalam silinder.', hint: 'Omboh (piston).',
      targets: { piston: { msg: 'Betul. Omboh bergerak naik turun akibat pembakaran.' } }, wrong: { crank: 'Itu aci engkol. Ia berputar.', cutaway: 'Itu keratan enjin empat lejang.', v8: 'Itu blok enjin V8.' }, run: [['shake', 'piston', 700]] },
    { short: 'Kenal 3', type: 'pick', title: 'Kenal pasti bahagian (3)', q: 'Klik model yang menunjukkan empat lejang: sedut, mampat, kuasa dan buang.', hint: 'Model keratan dalam enjin.',
      targets: { cutaway: { msg: 'Betul. Keratan enjin menunjukkan kitaran empat lejang.' } }, wrong: { crank: 'Itu aci engkol.', piston: 'Itu omboh sahaja.', v8: 'Itu blok enjin V8.' }, run: [['shake', 'cutaway', 700]] },
    { short: 'Kenal 4', type: 'pick', title: 'Kenal pasti bahagian (4)', q: 'Klik blok enjin V8 (lapan silinder).', hint: 'Blok paling besar dengan dua barisan silinder.',
      targets: { v8: { msg: 'Betul. V8 ada lapan silinder dalam dua barisan. Rombak rawat selesai.' } }, wrong: { crank: 'Itu aci engkol.', piston: 'Itu omboh.', cutaway: 'Itu keratan enjin empat lejang.' }, run: [['shake', 'v8', 700]], after: 1800 }
  ]
};

MINI.dashboard = {
  id: 'dashboard', title: 'Servis Kenderaan Ringan: Pemeriksaan Sistem dan Pandu Uji', radius: 11, beta: 1.15, target: [0, 1.8, 0], floor: '#cfd9e6',
  objects: [
    { id: 'panel', pos: [0, 0, 1.4], bottom: true, box: [10, 3.2, 0.5], color: '#2a303a' },
    { id: 'speedo', model: 'speedo', size: 3.0, pos: [3, 1.9, 0.9], rot: [-PI / 2, 0, 0], box: [3, 3, 0.4], color: '#d9e1ea', label: 'Meter laju', lw: 1.8 },
    { id: 'needle', pos: [3, 1.9, 0.55], offset: [0, 0.6, 0], box: [0.08, 1.2, 0.05], color: '#e03030' },
    { id: 'steering', model: 'steering', size: 3.8, pos: [-2.6, 1.6, -0.5], rot: [-0.6, 0, 0], box: [3.8, 3.2, 1.2], color: '#222', pick: true, label: 'Stereng', lw: 1.4 },
    { id: 'key', pos: [0.4, 1.0, 1.1], box: [0.3, 0.5, 0.2], color: '#d4a92a', pick: true, label: 'Kunci', lw: 1 },
    { id: 'oil', shape: 'cyl', pos: [-0.8, 2.9, 1.1], box: [0.4, 0.16, 0.4], color: '#552222', pick: true, label: 'Minyak', lw: 1.3 },
    { id: 'batt', shape: 'cyl', pos: [0.2, 2.9, 1.1], box: [0.4, 0.16, 0.4], color: '#552222', pick: true, label: 'Bateri', lw: 1.3 },
    { id: 'temp', shape: 'cyl', pos: [1.2, 2.9, 1.1], box: [0.4, 0.16, 0.4], color: '#552222', pick: true, label: 'Suhu', lw: 1.3 }
  ],
  steps: [
    { short: 'Mula', type: 'info', title: 'Pengenalan', q: 'Selepas servis, mekanik memeriksa papan pemuka dan memandu uji kereta sebelum diserahkan kepada pelanggan.',
      begin: [['fn', m => { m.O.needle.g.rotation.z = 2.2; }]] },
    { short: 'Kunci', type: 'pick', title: 'Pusing kunci ke ON', q: 'Klik kunci untuk memusingnya ke ON (tanpa menghidupkan enjin). Semua lampu amaran sepatutnya menyala sebagai ujian.', hint: 'Kunci kuning.', focus: { target: [0, 2, 0.8], radius: 8 },
      targets: { key: { msg: 'Kunci ON. Lampu amaran menyala untuk ujian mentol.' } }, run: [['rot', 'key', [0, 0, -0.8], 400], ['color', 'oil', '#ff3b3b'], ['color', 'batt', '#ff3b3b'], ['color', 'temp', '#ff3b3b']] },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan enjin', q: 'Klik kunci sekali lagi untuk menghidupkan enjin, kemudian perhatikan lampu mana yang masih menyala.', hint: 'Kunci kuning.',
      targets: { key: { msg: 'Enjin hidup. Lampu bateri dan suhu padam. Lampu minyak masih menyala!' } }, run: [['rot', 'key', [0, 0, -1.4], 300], ['color', 'batt', '#552222'], ['color', 'temp', '#552222']] },
    { short: 'Lampu', type: 'pick', title: 'Lampu yang masih menyala', q: 'Klik lampu amaran yang masih menyala.', hint: 'Lampu merah.',
      targets: { oil: { msg: 'Betul. Lampu tekanan minyak.' } }, wrong: { batt: 'Lampu bateri sudah padam.', temp: 'Lampu suhu sudah padam.' } },
    { short: 'Tindak', type: 'choice', title: 'Tindakan', q: 'Lampu minyak menyala selepas tukar minyak. Apa tindakan?', hint: 'Enjin tanpa tekanan minyak rosak dengan cepat.',
      options: [good('Matikan enjin segera, semak paras minyak dan kebocoran di plag atau penapis', 'Betul. Penapis rupanya longgar. Ia diketatkan dan paras ditambah.', { run: [['rot', 'key', [0, 0, 0], 300], ['color', 'oil', '#552222']] }),
        bad('Terus pandu uji', 'Enjin boleh rosak dalam beberapa minit.', { pen: 20 }), bad('Abaikan, lampu itu rosak', 'Jangan anggap lampu rosak tanpa memeriksa.', { pen: 15 })] },
    { short: 'Pandu', type: 'gauge', title: 'Pandu uji', q: 'Enjin dihidupkan semula. Tekan untuk memecut dan berhenti pada 55 hingga 65 km/j di jalan ujian.', hint: 'Perhatikan jarum meter laju.', focus: { target: [1, 2, 0.5], radius: 10 },
      max: 140, lo: 55, hi: 65, start: 0, rate: 16, unit: 'km/j', openLabel: '\uD83D\uDE97 Pecut', stopLabel: '\u270B Kekal laju',
      tick: (m, v) => { m.O.needle.g.rotation.z = 2.2 - v / 140 * 4.4; }, lowMsg: 'Masih perlahan.', highMsg: 'Terlalu laju untuk jalan ujian. Perlahankan dan ulang.', okMsg: 'Laju stabil.' },
    { short: 'Getar', type: 'pick', title: 'Rasa stereng', q: 'Pada 100 km/j di lebuh raya, stereng bergegar. Klik stereng untuk merasa getaran.', hint: 'Stereng di kiri.',
      begin: [['fn', m => { m.O.needle.g.rotation.z = 2.2 - 100 / 140 * 4.4; }]],
      targets: { steering: { msg: 'Stereng bergegar di tangan.' } }, run: [['shake', 'steering', 1400]] },
    { short: 'Punca', type: 'choice', title: 'Punca getaran', q: 'Stereng bergegar hanya pada kelajuan tinggi. Punca paling mungkin?', hint: 'Fikir roda.',
      options: [good('Roda tidak seimbang (perlu wheel balancing)', 'Betul. Kereta dihantar untuk imbangan roda. Pemeriksaan selesai.'),
        bad('Minyak enjin kurang', 'Tidak menggegarkan stereng.'), bad('Bateri lemah', 'Tidak berkaitan.')] }
  ]
};
/* Suis: a real training board. Fuse box, switch, lamp and socket sit on ONE board, joined by the cables the student lays. */
const S = { wires: {}, flow: [] };
const BZ = 1.25;
function route(a, b, trunkY) { return [V(a[0], a[1], BZ), V(a[0], trunkY, BZ), V(b[0], trunkY, BZ), V(b[0], b[1], BZ)]; }
function sample(pts, n) {
  const seg = [], L = []; let tot = 0;
  for (let i = 0; i < pts.length - 1; i++) { const d = B.Vector3.Distance(pts[i], pts[i + 1]); seg.push(d); tot += d; }
  const out = [];
  for (let k = 0; k <= n; k++) {
    let s = tot * k / n, i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; }
    out.push(B.Vector3.Lerp(pts[i], pts[i + 1], Math.min(1, s / (seg[i] || 1))));
  }
  return out;
}
function layWire(m, id, a, b, trunkY, color, done) {
  const full = sample(route(a, b, trunkY), 48), sc = m.lab.scene, mat = m.lab.mat(color, { spec: 0.4 });
  const path = full.map(() => full[0].clone());
  const tube = B.MeshBuilder.CreateTube('w_' + id, { path, radius: 0.07, tessellation: 8, updatable: true }, sc); tube.material = mat; tube.isPickable = false;
  m.lab.anim(900, e => { const n = Math.floor(e * (full.length - 1)); for (let i = 0; i < full.length; i++) path[i] = full[Math.min(i, n)]; B.MeshBuilder.CreateTube(null, { path, instance: tube }); }, () => { S.wires[id] = full; m.lab.burst(full[full.length - 1], '#ffd24a', 6); if (done) done(); });
}
function startFlow(m, ids, color) {
  const sc = m.lab.scene, mat = m.lab.mat('#000', { em: color });
  ids.forEach(id => { const p = S.wires[id]; if (!p) return; for (let k = 0; k < 4; k++) { const d = B.MeshBuilder.CreateSphere('flow', { diameter: 0.16 }, sc); d.material = mat; d.isPickable = false; let t = k / 4; m.lab.tickers.push(dt => { t = (t + dt * 0.45) % 1; d.position.copyFrom(p[Math.floor(t * (p.length - 1))]); }); } });
}
const TP = { dbL: [-5.4, 2.6], dbN: [-4.6, 2.6], swC: [-0.6, 3.6], swL1: [-0.6, 4.6], lpL: [3.6, 5.6], lpN: [4.4, 5.6], sk: [7.0, 3.2] };
const term = (id, label, col) => ({ id, shape: 'cyl', pos: [TP[id][0], TP[id][1], 1.05], box: [0.32, 0.22, 0.32], color: col || '#d4a92a', pick: true, label, lw: label.length > 6 ? 2.2 : 1.4 });

MINI.suis = {
  id: 'suis', title: 'Teknologi Elektrik: Litar Lampu Satu Suis (Fasa Tunggal)', radius: 16, beta: 1.35, target: [1, 4, 1.2],
  objects: [
    { id: 'board', pos: [1, 0, 1.55], bottom: true, box: [17, 8.4, 0.3], color: '#d9bc8c' },
    { id: 'trunk1', pos: [-2.2, 2.0, 1.32], box: [7.4, 0.25, 0.15], color: '#f2f4f7' },
    { id: 'trunk2', pos: [2.1, 6.4, 1.32], box: [6, 0.25, 0.15], color: '#f2f4f7' },
    { id: 'fusebox', model: 'fusebox', size: 3.4, pos: [-5, 5.0, 1.25], box: [2.6, 3.2, 0.6], color: '#6b7585', label: 'Kotak fius (DB)', lw: 2.4 },
    { id: 'mcb', pos: [-5.25, 5.1, 0.85], box: [0.5, 0.75, 0.3], color: '#22b86a', pick: true, label: 'MCB 6A lampu', lw: 2.2 },
    { id: 'sw', model: 'switch', size: 1.6, pos: [-0.6, 4.1, 1.3], rot: [0, -PI / 2, 0], box: [1, 1.6, 0.2], color: '#f2f4f7', label: 'Suis sehala', lw: 2.0 },
    { id: 'lever', pos: [-0.6, 4.1, 1.05], box: [0.22, 0.45, 0.12], color: '#ffffff', pick: true },
    { id: 'rose', shape: 'cyl', pos: [4, 6.6, 1.2], box: [0.9, 0.35, 0.9], color: '#f2f4f7' },
    { id: 'bulb', model: 'bulb', size: 1.8, pos: [4, 7.6, 1.0], rot: [0, 0, PI], box: [1, 1.8, 1], color: '#cfd6df', label: 'Lampu', lw: 1.4 },
    { id: 'outlet', model: 'ukoutlet', size: 1.6, pos: [7.0, 4.1, 1.3], rot: [0, -PI / 2, 0], box: [1.2, 1.4, 0.2], color: '#f2f4f7', label: 'Soket 13A', lw: 1.8 },
    { id: 'meter', model: 'multimeter', size: 2.2, bottom: true, pos: [-7.8, 0, -1.2], box: [1, 2.2, 0.5], color: '#e0a31a', label: 'Multimeter', lw: 1.8 },
    term('dbL', 'L', '#8a4b1e'), term('dbN', 'N', '#1f6fd6'), term('swC', 'COM'), term('swL1', 'L1'), term('lpL', 'L'), term('lpN', 'N')
  ],
  steps: [
    info('Papan latihan bengkel: kotak fius, suis sehala, lampu dan soket pada satu papan. Pasang litar lampu satu suis. Wayar yang anda pasang akan muncul pada papan, dan arus mengalir hanya jika litar betul.'),
    { short: 'Isolasi', type: 'pick', title: 'Matikan MCB', q: 'Matikan MCB litar lampu di kotak fius. Klik MCB (hijau).', hint: 'Kotak hijau pada kotak fius.', focus: { target: [-5, 4.6, 1], radius: 8 },
      targets: { mcb: { msg: 'MCB OFF. Letak tanda amaran "JANGAN HIDUPKAN".' } }, run: [['color', 'mcb', '#d63b3b'], ['text', 'mcb', 'OFF']] },
    { short: 'Uji', type: 'choice', title: 'Uji ketiadaan voltan', q: 'Sebelum menyentuh terminal, apa dibuat?', hint: 'Jangan percaya semata-mata pada suis.',
      options: [good('Uji dengan multimeter di terminal L dan N bahawa tiada voltan', 'Betul. 0 V. Selamat untuk bekerja.', { run: [['move', 'meter', [-5, 0, -0.4], 900], ['text', 'meter', '0 V']] }),
        bad('Percaya MCB sudah OFF dan terus sentuh wayar', 'Mungkin tersilap MCB. Sentiasa uji dengan alat.', { pen: 15 }),
        bad('Sentuh wayar dengan belakang tangan', 'Jangan sekali-kali. Guna alat uji.', { pen: 15 })], after: 1600 },
    { short: 'Kabel', type: 'choice', title: 'Pilih kabel', q: 'Kabel apa untuk litar lampu ini?', hint: 'Litar lampu arusnya kecil (nilai biasa, sahkan dengan pensyarah).',
      options: [good('1.5 mm\u00B2 PVC: coklat (L), biru (N), hijau-kuning (E)', 'Betul. Saiz biasa untuk litar lampu.'),
        bad('0.5 mm\u00B2 wayar speaker', 'Terlalu kecil dan bukan untuk pendawaian rumah.'),
        bad('Semua wayar warna sama', 'Warna menunjukkan fungsi wayar. Wajib ikut kod warna.')] },
    { short: 'Pendawaian', type: 'seq', title: 'Pasang wayar pada papan', q: 'Pasang wayar dengan klik terminal mengikut urutan: L di DB \u2192 COM suis, kemudian L1 suis \u2192 L lampu, kemudian N di DB \u2192 N lampu.', hint: 'Api (coklat) mesti melalui suis dahulu. Neutral (biru) terus ke lampu.',
      focus: { target: [0, 4.2, 1.2], radius: 15, beta: 1.4 },
      order: ['dbL', 'swC', 'swL1', 'lpL', 'dbN', 'lpN'],
      wrong: 'Salah sambung. Api dari DB mesti ke COM suis dahulu, kemudian L1 suis ke lampu. Neutral terus dari DB ke lampu.',
      msgs: { dbL: 'Mula dari terminal L di DB.', swC: 'Wayar coklat dari DB ke COM suis.', swL1: 'Mula dari L1 suis.', lpL: 'Wayar coklat (api bersuis) ke L lampu.', dbN: 'Mula dari terminal N di DB.', lpN: 'Wayar biru terus ke N lampu. Litar lengkap.' },
      on: { swC: [['fn', m => layWire(m, 'L', TP.dbL, TP.swC, 2.0, '#8a4b1e')]], lpL: [['fn', m => layWire(m, 'SL', TP.swL1, TP.lpL, 6.4, '#8a4b1e')]], lpN: [['fn', m => layWire(m, 'N', TP.dbN, TP.lpN, 1.7, '#1f6fd6')]] } },
    { short: 'Teruji', type: 'choice', title: 'Uji kesinambungan', q: 'MCB masih OFF. Multimeter mod kesinambungan antara L di DB dan L lampu, dengan suis ON. Ia berbunyi bip. Bila suis OFF, tiada bip. Apa maksudnya?', hint: 'Suis memutuskan wayar api.',
      begin: [['move', 'meter', [0, 0, -0.6], 900], ['text', 'meter', 'BIP']],
      options: [good('Suis memutus wayar api dengan betul', 'Betul. Litar sedia untuk dihidupkan.'),
        bad('Litar pintas', 'Litar pintas berbunyi bip sentiasa, tidak bergantung pada suis.'),
        bad('Wayar putus', 'Wayar putus tidak berbunyi bip langsung.')] },
    { short: 'Hidup', type: 'seq', title: 'Hidupkan litar', q: 'Hidupkan MCB, kemudian tekan suis lampu.', hint: 'MCB dahulu, suis kemudian.', focus: { target: [0, 4.6, 1.2], radius: 15, beta: 1.4 },
      order: ['mcb', 'lever'], wrong: 'MCB dahulu, kemudian suis.',
      msgs: { mcb: 'MCB ON. Wayar dari DB ke COM suis kini berkuasa.', lever: 'Suis ON. Arus mengalir melalui suis ke lampu, dan kembali melalui neutral. Lampu menyala.' },
      on: { mcb: [['color', 'mcb', '#22b86a'], ['text', 'mcb', 'ON'], ['fn', m => startFlow(m, ['L'], '#ffb347')]],
        lever: [['rot', 'lever', [0.5, 0, 0], 250], ['fn', m => { startFlow(m, ['SL'], '#ffb347'); startFlow(m, ['N'], '#6fb6ff'); m.act(['glow', 'bulb', true]); const pl = new B.PointLight('lamp', V(4, 7, 0), m.lab.scene); pl.intensity = 0; pl.diffuse = new B.Color3(1, 0.85, 0.45); m.lab.anim(700, e => { pl.intensity = 1.2 * e; }); }], ['burst', [4, 7.6, 0.8], '#fff3a0', 22]] } }
  ]
};

MINI.penjana = {
  id: 'penjana', title: 'Teknologi Elektrik: Penjana dan Sambungan Bekalan', radius: 20, beta: 1.0, target: [-2, 1.6, 0.8],
  objects: [
    { id: 'fusebox', model: 'fusebox', size: 4.2, bottom: true, pos: [-9, 0, 2], box: [3, 4, 0.8], color: '#6b7585', label: 'Kotak fius rumah', lw: 2.6 },
    { id: 'main', pos: [-9.3, 2.3, 1.3], box: [0.7, 0.8, 0.3], color: '#22b86a', pick: true, label: 'Suis utama TNB', lw: 2.4 },
    { id: 'change', model: 'powerbox', size: 3, bottom: true, pos: [-3.5, 0, 1.5], box: [1.6, 3, 1.4], color: '#6b7585', pick: true, label: 'Suis tukar', lw: 1.8 },
    { id: 'gen', model: 'generator', size: 4, bottom: true, pos: [5, 0, 0], box: [3.6, 2.6, 2.6], color: '#556b3b', pick: true, label: 'Penjana', lw: 1.6 },
    { id: 'can', model: 'gascan', size: 1.8, bottom: true, pos: [9.5, 0, 2.2], box: [1.2, 1.8, 0.8], color: '#6a1f1f', label: 'Petrol', lw: 1.4 },
    { id: 'bulb', model: 'bulb', size: 2.2, bottom: true, pos: [-6.2, 0, -1.6], box: [1.2, 2.2, 1.2], color: '#cfd6df', label: 'Beban rumah', lw: 2 }
  ],
  steps: [
    info('Bekalan TNB terputus. Sambung penjana ke rumah dengan selamat melalui suis tukar. Ini modul "Pemasangan dan Kawalan Mesin Elektrik". Kabel muncul bila anda menyambungnya.'),
    { short: 'Lokasi', type: 'choice', title: 'Letak penjana', q: 'Di mana penjana diletakkan?', hint: 'Enjin penjana mengeluarkan gas berbahaya.', focus: { target: [5, 1.5, 0], radius: 14 },
      options: [good('Di luar rumah, berudara dan jauh dari tingkap', 'Betul. Karbon monoksida tidak berbau tetapi boleh membunuh.'),
        bad('Di dalam bilik tertutup', 'Karbon monoksida terkumpul dan boleh membunuh.', { pen: 20 }),
        bad('Di garaj dengan pintu ditutup', 'Gas tetap terkumpul.', { pen: 20 })] },
    { short: 'Minyak', type: 'choice', title: 'Isi bahan api', q: 'Cara mengisi petrol ke dalam penjana?', hint: 'Bahagian enjin panas.',
      options: [good('Enjin mati dan sejuk dahulu', 'Betul.', { run: [['move', 'can', [6.6, 2.0, 0.4], 900], ['rot', 'can', [0, 0, 1.0], 900], ['drip', [6.1, 2.4, 0.4], 2.2, 1200]] }),
        bad('Isi sementara enjin hidup', 'Petrol pada bahagian panas boleh terbakar.', { pen: 15 }),
        bad('Isi dekat api untuk nampak jelas', 'Jangan sekali-kali.', { pen: 20 })], after: 2000 },
    { short: 'Kabel', type: 'seq', title: 'Pasang kabel', q: 'Sambung kabel: klik penjana, kemudian suis tukar, kemudian kotak fius rumah.', hint: 'Penjana \u2192 suis tukar \u2192 kotak fius.', focus: { target: [-2, 1.5, 1], radius: 18 },
      order: ['gen', 'change', 'main'], wrong: 'Penjana mesti melalui suis tukar dahulu, bukan terus ke rumah.',
      msgs: { gen: 'Mula dari soket keluaran penjana.', change: 'Kabel penjana ke suis tukar.', main: 'Kabel suis tukar ke kotak fius rumah.' },
      on: { change: [['cable', 'g1', [3.4, 1.3, 0], [-2.8, 1.1, 1.0], '#222', -0.6, 0.09], ['move', 'can', [9.5, 0, 2.2], 800], ['rot', 'can', [0, 0, 0], 800]], main: [['cable', 'g2', [-4.3, 1.6, 1.2], [-7.6, 1.6, 1.6], '#222', -0.4, 0.09], ['cable', 'g3', [-8.6, 0.6, 1.6], [-6.2, 0.3, -1.6], '#8a4b1e', -0.1, 0.05]] } },
    { short: 'Isolasi', type: 'seq', title: 'Asingkan dari talian', q: 'Klik suis utama TNB untuk dimatikan, kemudian suis tukar ke penjana.', hint: 'Putuskan bekalan utama dahulu.',
      order: ['main', 'change'], wrong: 'Putuskan bekalan utama dahulu. Jika tidak, elektrik balik ke talian (back-feed) dan boleh membunuh juruteknik TNB.',
      msgs: { main: 'Suis utama OFF.', change: 'Suis tukar pada kedudukan PENJANA.' }, on: { main: [['color', 'main', '#d63b3b'], ['text', 'main', 'OFF']], change: [['color', 'change', '#22b86a']] } },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan penjana', q: 'Klik penjana untuk menarik tali dan menghidupkannya.', hint: 'Penjana hijau.', focus: { target: [4, 1.5, 0], radius: 12 },
      targets: { gen: { msg: 'Penjana hidup.' } }, run: [['shake', 'gen', 1800], ['burst', [5, 2.8, 0], '#9aa2ad', 18]], after: 2200 },
    { short: 'Voltan', type: 'gauge', title: 'Laras voltan', q: 'Laras pendikit hingga voltan keluaran 230 hingga 250 V.', hint: 'Voltan rumah kira-kira 240 V.', focus: { target: [-2, 1.5, 0.5], radius: 20 },
      max: 300, lo: 230, hi: 250, start: 0, rate: 55, unit: 'V', openLabel: '\u2699\uFE0F Tambah pendikit', stopLabel: '\u270B Berhenti',
      lowMsg: 'Masih rendah.', highMsg: 'Terlalu tinggi! Peralatan boleh rosak. Ulang.', okMsg: 'Voltan stabil. Arus mengalir ke rumah.',
      run: [['flow', ['g1', 'g2', 'g3'], '#ffb347'], ['glow', 'bulb', true], ['burst', [-6.2, 2.4, -1.6], '#fff3a0', 20]] }
  ]
};
MINI.solar = {
  id: 'solar', title: 'Teknologi Elektrik: Pemasangan Sistem Solar PV', radius: 19, beta: 0.85, target: [3, 1.6, 0],
  objects: [
    { id: 'panel', model: 'solar', size: 5.5, bottom: true, pos: [-1, 0, 0], box: [5, 0.4, 3], color: '#2a4f8f', pick: true, label: 'Panel solar', lw: 2 },
    { id: 'plus', shape: 'cyl', pos: [-2.2, 2.6, -1.9], box: [0.4, 0.3, 0.4], color: '#d63b3b', pick: true, label: '+', lw: 0.8 },
    { id: 'minus', shape: 'cyl', pos: [0.2, 2.6, -1.9], box: [0.4, 0.3, 0.4], color: '#222', pick: true, label: '\u2212', lw: 0.8 },
    { id: 'meter', model: 'multimeter', size: 2.2, bottom: true, pos: [4, 0, -3], box: [1, 2.2, 0.5], color: '#e0a31a', label: 'Multimeter', lw: 2 },
    { id: 'iso', model: 'powerbox', size: 3, bottom: true, pos: [7.5, 0, 1.5], box: [1.6, 3, 1.4], color: '#6b7585', pick: true, label: 'Isolator DC', lw: 2.2 },
    { id: 'bulb', model: 'bulb', size: 2.2, bottom: true, pos: [11, 0, 1.5], box: [1.2, 2.2, 1.2], color: '#cfd6df', label: 'Beban', lw: 1.6 }
  ],
  steps: [
    info('Pasang panel solar fotovoltan (PV) dan sambung ke beban melalui isolator DC. Modul ini berkait dengan Diploma Teknologi Solar Fotovoltan.'),
    { short: 'Lokasi', type: 'choice', title: 'Pilih lokasi', q: 'Lokasi terbaik untuk panel?', hint: 'Bayang menurunkan output.', focus: { target: [0, 2, 0], radius: 14 },
      options: [good('Kawasan terbuka tanpa bayang sepanjang hari', 'Betul.'), bad('Di bawah pokok supaya sejuk', 'Bayang menurunkan output seluruh rentetan.'), bad('Menghala ke dinding', 'Panel perlu menghadap langit terbuka.')] },
    { short: 'Condong', type: 'gauge', title: 'Sudut condong', q: 'Laras sudut condong panel antara 10 dan 15 darjah (contoh, sahkan dengan pensyarah).', hint: 'Malaysia dekat khatulistiwa.',
      max: 45, lo: 10, hi: 15, start: 0, rate: 7, unit: '\u00B0', openLabel: '\u2197\uFE0F Condongkan', stopLabel: '\u270B Berhenti', spin: { id: 'panel', axis: 'x', k: 0.0175 },
      lowMsg: 'Masih rata.', highMsg: 'Terlalu curam. Ulang.', okMsg: 'Sudut sesuai.' },
    { short: 'Ukur', type: 'pick', title: 'Ukur voltan panel', q: 'Klik terminal + panel untuk mengukur voltan litar terbuka (Voc).', hint: 'Terminal merah.', focus: { target: [0, 2, -1.5], radius: 10 },
      targets: { plus: { msg: 'Voc kira-kira 21.8 V. Sepadan dengan label panel.' } },
      run: [['move', 'meter', [-1, 0, -3.2], 900], ['cable', 'm1', [-1.2, 1.6, -3.2], [-2.2, 2.7, -1.9], '#d63b3b', -0.3, 0.03], ['cable', 'm2', [-0.8, 1.6, -3.2], [0.2, 2.7, -1.9], '#222', -0.3, 0.03], ['text', 'meter', 'Voc 21.8 V']], after: 1800 },
    { short: 'Isolator', type: 'choice', title: 'Keselamatan DC', q: 'Sebelum menyambung kabel panel ke isolator:', hint: 'Panel berkuasa bila kena cahaya.',
      options: [good('Pastikan isolator DC OFF', 'Betul.', { run: [['uncable', 'm1'], ['uncable', 'm2'], ['move', 'meter', [4, 0, -3], 900]] }),
        bad('Sambung terus, panel tiada arus', 'Panel berkuasa bila kena cahaya.', { pen: 15 }), bad('Tutup panel dengan kain', 'Tidak boleh dipercayai.')] },
    { short: 'Kutub', type: 'seq', title: 'Sambung kutub', q: 'Klik + panel, kemudian \u2212 panel, untuk menyambung kabel ke isolator.', hint: 'Merah ke +, hitam ke \u2212.', focus: { target: [3, 1.6, 0], radius: 15 },
      order: ['plus', 'minus'], wrong: 'Positif dahulu, kemudian negatif.',
      msgs: { plus: 'Kabel merah dari + panel ke isolator.', minus: 'Kabel hitam dari \u2212 panel ke isolator.' },
      on: { plus: [['cable', 'sp', [-2.2, 2.7, -1.9], [6.9, 1.6, 0.9], '#d63b3b', -1.8, 0.06]], minus: [['cable', 'sn', [0.2, 2.7, -1.9], [7.1, 1.3, 0.9], '#222', -1.8, 0.06]] } },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan isolator', q: 'Klik isolator DC untuk menghidupkan sistem.', hint: 'Kotak kelabu.', focus: { target: [5, 1.6, 0.5], radius: 18 },
      targets: { iso: { msg: 'Sistem solar berfungsi. Arus mengalir ke beban dan lampu menyala.' } },
      run: [['color', 'iso', '#22b86a'], ['cable', 'sl', [8.2, 1.4, 1.5], [10.8, 0.3, 1.5], '#d63b3b', -0.2, 0.05], ['fn', m => setTimeout(() => { m.act(['flow', ['sp', 'sn', 'sl'], '#ffd24a']); m.act(['glow', 'bulb', true]); m.act(['burst', [11, 2.6, 1.5], '#fff3a0', 22]); }, 900)]], after: 2400 }
  ]
};
MINI.filter = {
  id: 'filter', title: 'Penyejukan dan Penyamanan Udara: Servis Unit Dalaman', radius: 13, beta: 1.2, target: [0, 3.6, 1],
  objects: [
    { id: 'wall', pos: [0, 0, 3.0], bottom: true, box: [20, 8, 0.3], color: '#f1f5fa' },
    { id: 'ac', model: 'ac1', size: 7, pos: [0, 5.2, 2.4], box: [7, 1.5, 1], color: '#e6ebf2', pick: true, label: 'Unit dalaman', lw: 2.2 },
    { id: 'blower', pos: [0, 4.95, 2.3], box: [5.4, 0.42, 0.42], color: '#4a5563', pick: true, hidden: true, label: 'Kipas blower', lw: 2 },
    { id: 'filter', pos: [0, 4.4, 1.8], box: [5.6, 0.1, 0.9], color: '#9aa9b9', pick: true, hidden: true, label: 'Penapis udara', lw: 2.2 },
    { id: 'iso', pos: [-6, 2.4, 2.75], box: [0.9, 1.2, 0.3], color: '#2fbf6e', pick: true, label: 'Isolator', lw: 1.4 },
    { id: 'remote', model: 'remote', size: 1.4, bottom: true, pos: [-3.2, 0.9, -0.4], rot: [0, 0.3, 0], box: [0.5, 0.3, 1.4], color: '#222', pick: true, label: 'Remote', lw: 1.4 },
    { id: 'table', pos: [-3.2, 0, -0.4], bottom: true, box: [2.4, 0.9, 1.4], color: '#b58a5a' },
    { id: 'sink', pos: [4.5, 0, -0.6], bottom: true, box: [2.4, 1.0, 1.4], color: '#cfd6df', label: 'Sinki', lw: 1.2 },
    { id: 'vent', model: 'vent', size: 2.4, pos: [0, 4.4, 1.9], rot: [0, PI / 2, 0], box: [2.4, 0.4, 0.4], color: '#cfd6df', pick: true, label: 'Bilah aliran udara', lw: 2.6 }
  ],
  steps: [
    info('Aircond rumah kurang sejuk dan berbau. Servis unit dalaman: matikan, cuci penapis, periksa kipas blower, pasang semula dan uji aliran.'),
    { short: 'Remote', type: 'pick', title: 'Matikan unit', q: 'Matikan aircond dengan remote. Klik remote.', hint: 'Remote di atas meja.', focus: { target: [-2, 2.5, 0.5], radius: 11 },
      targets: { remote: { msg: 'Unit dimatikan.' } }, run: [['burst', [-3.2, 1.3, -0.4], '#ffffff', 8], ['text', 'ac', 'OFF']] },
    { short: 'Isolator', type: 'pick', title: 'Putuskan kuasa', q: 'Matikan isolator di dinding sebelum membuka panel.', hint: 'Kotak hijau di dinding.', focus: { target: [-4, 3, 2], radius: 10 },
      targets: { iso: { msg: 'Kuasa diputuskan.' } }, run: [['color', 'iso', '#d63b3b']] },
    { short: 'Panel', type: 'pick', title: 'Buka panel', q: 'Klik unit dalaman untuk mengangkat panel hadapan.', hint: 'Unit putih.', focus: { target: [0, 4.6, 1.5], radius: 8 },
      targets: { ac: { msg: 'Panel diangkat. Penapis dan kipas blower kelihatan.' } }, run: [['rot', 'ac', [-0.25, 0, 0], 700], ['show', 'filter'], ['show', 'blower']] },
    { short: 'Penapis', type: 'pick', title: 'Keluarkan penapis', q: 'Klik penapis udara untuk mengeluarkannya.', hint: 'Jaring kelabu.',
      targets: { filter: { msg: 'Penapis dikeluarkan. Ia berhabuk tebal.' } }, run: [['move', 'filter', [4.5, 1.3, -0.6], 1300]], after: 1800 },
    { short: 'Cuci', type: 'choice', title: 'Cuci penapis', q: 'Penapis di sinki. Bagaimana membersihkannya?', hint: 'Jaring plastik halus.', focus: { target: [4.5, 1.2, -0.6], radius: 8 },
      options: [good('Air suam dan sabun lembut, kering di tempat teduh', 'Betul. Penapis bersih.', { run: [['drip', [4.5, 2.6, -0.6], 1.3, 1500, '#9ad7ff'], ['color', 'filter', '#e6f0fa']] }),
        bad('Air mendidih', 'Haba merosakkan jaring plastik.'), bad('Pam angin bertekanan tinggi', 'Boleh mengoyakkan jaring.')], after: 2000 },
    { short: 'Kipas', type: 'pick', title: 'Periksa kipas blower', q: 'Klik kipas blower untuk memusingnya dengan tangan. Ia berat dan berbunyi.', hint: 'Silinder gelap di dalam unit.', focus: { target: [0, 4.9, 2], radius: 7 },
      targets: { blower: { msg: 'Kipas berat. Kemungkinan habuk melekat pada bilah atau galas haus.' } }, run: [['spin', 'blower', 'x', 1, 1500]] },
    { short: 'Punca', type: 'choice', title: 'Tindakan untuk kipas', q: 'Apa tindakan seterusnya?', hint: 'Bahagian elektrik mesti kering.',
      options: [good('Bersihkan bilah blower dengan berus dan semburan bersalut plastik untuk melindungi papan litar', 'Betul.', { run: [['spin', 'blower', 'x', 3, 1200], ['burst', [0, 4.9, 2.1], '#c9c2b4', 18]] }),
        bad('Siram seluruh unit dengan air termasuk papan litar', 'Papan litar rosak dan litar pintas.', { pen: 15 }), bad('Tambah gas penyejuk', 'Gas tidak berkaitan dengan kipas.')], after: 1600 },
    { short: 'Pasang', type: 'pick', title: 'Pasang penapis', q: 'Klik penapis bersih untuk memasangnya semula. Panel akan ditutup.', hint: 'Penapis di sinki.', focus: { target: [1.5, 3, 0.5], radius: 12 },
      targets: { filter: { msg: 'Penapis dipasang dan panel ditutup.' } }, run: [['move', 'filter', [0, 4.4, 1.8], 1300], ['fn', m => setTimeout(() => { m.act(['hide', 'filter']); m.act(['hide', 'blower']); m.act(['rot', 'ac', [0, 0, 0], 700]); }, 1350)]], after: 2400 },
    { short: 'Hidup', type: 'seq', title: 'Hidupkan dan tetapkan', q: 'Hidupkan isolator, kemudian guna remote untuk mod sejuk 24\u00B0C.', hint: 'Isolator dahulu.', focus: { target: [-2, 3, 1], radius: 12 },
      order: ['iso', 'remote'], wrong: 'Isolator dahulu, kemudian remote.', msgs: { iso: 'Kuasa disambung.', remote: 'Mod sejuk 24\u00B0C.' },
      on: { iso: [['color', 'iso', '#2fbf6e']], remote: [['text', 'ac', '24\u00B0C Sejuk'], ['burst', [-3.2, 1.3, -0.4], '#ffffff', 6]] } },
    { short: 'Aliran', type: 'pick', title: 'Semak aliran udara', q: 'Klik bilah aliran udara untuk merasa udara sejuk.', hint: 'Bilah di bawah unit.', focus: { target: [0, 4, 1], radius: 9 },
      targets: { vent: { msg: 'Udara sejuk dan kuat. Bau hilang. Servis selesai.' } }, run: [['rot', 'vent', [0.5, PI / 2, 0], 700], ['burst', [0, 3.8, 1.5], '#bfe6ff', 30]], after: 2000 }
  ]
};
MINI.unit = {
  id: 'unit', title: 'Penyejukan dan Penyamanan Udara: Pilih dan Pasang Unit Luar', radius: 24, beta: 1.15, target: [-1, 2.6, 1],
  objects: [
    { id: 'house', pos: [-3, 0, 4.2], bottom: true, box: [14, 8, 0.4], color: '#efe6d8' },
    { id: 'ac1', model: 'ac1', size: 5, pos: [-5, 5.6, 3.6], box: [5, 1.2, 0.9], color: '#e6ebf2', label: 'Unit dalaman (bilik)', lw: 2.6 },
    { id: 'bracket', pos: [-0.5, 1.2, 3.6], box: [3.2, 0.15, 1.2], color: '#8d99aa', label: 'Pendakap dinding', lw: 2.2 },
    { id: 'cond', model: 'outdoor-ac-condenser', size: 3.4, bottom: true, pos: [-8, 0, -2], box: [3, 2.6, 1.4], color: '#9aa3ad', pick: true, label: 'A', lw: 0.7 },
    { id: 'ac8', model: 'ac8', size: 3.4, bottom: true, pos: [-3.4, 0, -2], box: [3, 2.6, 1.4], color: '#9aa3ad', pick: true, label: 'B', lw: 0.7 },
    { id: 'ac9', model: 'ac9', size: 3.8, bottom: true, pos: [1.6, 0, -2], box: [3, 2.8, 2.8], color: '#9aa3ad', pick: true, label: 'C', lw: 0.7 },
    { id: 'shop', pos: [9, 0, 2], bottom: true, box: [6, 6, 5], color: '#d7dde6', label: 'Kedai (bumbung rata)', lw: 3 }
  ],
  steps: [
    info('Pelanggan rumah teres mahu aircond split satu bilik. Pilih unit luar yang betul, pasang pada pendakap, dan sambung paip ke unit dalaman.'),
    { short: 'Pilih', type: 'pick', title: 'Pilih unit luar', q: 'Klik unit luar yang sesuai untuk split satu bilik (1 hp).', hint: 'Unit paling kecil.', focus: { target: [-3, 1.6, -2], radius: 15 },
      targets: { cond: { msg: 'Betul. Unit A, kapasiti 1 hp, sesuai untuk satu bilik.' } },
      wrong: { ac8: 'Unit B berkapasiti lebih besar untuk beberapa bilik. Untuk satu bilik pilih A.', ac9: 'Itu unit atas bumbung (rooftop) untuk bangunan komersial seperti kedai.' } },
    { short: 'Tapak', type: 'choice', title: 'Kedudukan unit luar', q: 'Unit luar akan dipasang pada pendakap. Apa syarat kedudukannya?', hint: 'Haba mesti boleh keluar.', focus: { target: [-1, 2, 2], radius: 14 },
      options: [good('Ruang berudara, jarak dari dinding, pada pendakap yang kukuh dan rata', 'Betul.', { run: [['move', 'cond', [-0.5, 1.28, 3.0], 1500]] }),
        bad('Rapat ke dinding dalam ruang sempit tertutup', 'Haba tersekat. Pemampat cepat rosak.'), bad('Dalam almari tertutup', 'Tiada udara. Unit panas berlebihan.')], after: 2000 },
    { short: 'Paip', type: 'pick', title: 'Sambung paip', q: 'Klik unit luar untuk menyambung paip kuprum dan kabel ke unit dalaman.', hint: 'Unit di atas pendakap.',
      targets: { cond: { msg: 'Paip gas dan cecair serta kabel disambung, dan dibalut dengan penebat.' } },
      run: [['cable', 'p1', [0.6, 2.2, 3.2], [-3.2, 5.3, 3.4], '#c98a4a', 0.3, 0.07], ['cable', 'p2', [0.8, 2.0, 3.3], [-3.0, 5.2, 3.5], '#e2e2e2', 0.3, 0.09]] },
    { short: 'Vakum', type: 'choice', title: 'Sebelum buka injap', q: 'Sebelum membuka injap gas, apa dibuat?', hint: 'Udara dan lembapan merosakkan sistem.',
      options: [good('Vakum paip dengan pam vakum dan uji kebocoran', 'Betul. Sistem kering dan bebas udara.'), bad('Terus buka injap', 'Udara dan lembapan masuk ke sistem.', { pen: 15 }), bad('Tiup paip dengan mulut', 'Lembapan masuk. Jangan.')] },
    { short: 'Kedai', type: 'pick', title: 'Untuk kedai pula', q: 'Pelanggan lain ada kedai berbumbung rata. Klik unit yang sesuai untuk dipasang di atas bumbungnya.', hint: 'Unit besar berkotak.', focus: { target: [5, 3, 0], radius: 18 },
      targets: { ac9: { msg: 'Betul. Unit rooftop dinaikkan ke bumbung kedai.' } }, wrong: { ac8: 'Unit itu untuk rumah.', cond: 'Unit itu sudah dipasang.' },
      run: [['move', 'ac9', [9, 6, 2], 1800]], after: 2200 },
    { short: 'Uji', type: 'choice', title: 'Uji sistem rumah', q: 'Sistem rumah dihidupkan. Bagaimana mengesahkan ia berfungsi?', hint: 'Ukur suhu udara.',
      options: [good('Ukur suhu udara keluar unit dalaman, biasanya sekitar 10 hingga 14\u00B0C lebih sejuk dari udara masuk', 'Betul. Pemasangan siap.', { run: [['flow', ['p1'], '#9ad7ff'], ['burst', [-5, 5.0, 3.0], '#bfe6ff', 24]] }),
        bad('Pegang paip sahaja', 'Tidak cukup tepat.'), bad('Tanya pelanggan sejuk atau tidak', 'Perlu ukuran, bukan pendapat.')] }
  ]
};
