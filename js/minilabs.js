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
    { id: 'wrench', model: 'wrench', size: 2.4, bottom: true, pos: [-4.6, 0, 2.6], box: [2, 0.3, 0.6], color: '#8d99aa', label: 'Sepana soket', lw: 2.4 },
    { id: 'toolbox', model: 'toolbox', size: 2.1, bottom: true, pos: [-7, 0, 2.2], box: [2, 1.4, 1], color: '#c9382f' }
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

MINI.bateri = {
  id: 'bateri', title: 'Servis Kenderaan Ringan: Jump-Start dan Semak Bateri', radius: 17, beta: 0.95, target: [0, 1.2, 1],
  objects: [
    { id: 'car1', model: 'car', size: 6.5, bottom: true, pos: [-4, 0, 4.2], rot: [0, PI / 2, 0], box: [6.5, 2, 2.6], color: '#4a78b5', pick: true },
    { id: 'car2', model: 'car', size: 6.5, bottom: true, pos: [4, 0, 4.2], rot: [0, PI / 2, 0], box: [6.5, 2, 2.6], color: '#2f9e6a' },
    { id: 'deadbat', model: 'carbattery', size: 1.5, bottom: true, pos: [-4, 0, 0], box: [1.5, 1.1, 0.9], color: '#333' },
    { id: 'goodbat', model: 'carbattery', size: 1.5, bottom: true, pos: [4, 0, 0], box: [1.5, 1.1, 0.9], color: '#333' },
    { id: 'dp', shape: 'cyl', pos: [-4.5, 1.4, 0], box: [0.35, 0.3, 0.35], color: '#d63b3b', pick: true, label: '+ bateri lemah', lw: 2.4 },
    { id: 'gp', shape: 'cyl', pos: [3.5, 1.4, 0], box: [0.35, 0.3, 0.35], color: '#d63b3b', pick: true, label: '+ bateri baik', lw: 2.4 },
    { id: 'gn', shape: 'cyl', pos: [4.5, 1.4, 0], box: [0.35, 0.3, 0.35], color: '#222', pick: true, label: '- bateri baik', lw: 2.4 },
    { id: 'dg', pos: [-6.6, 1.6, 3.2], box: [0.45, 0.45, 0.45], color: '#8d99aa', pick: true, label: 'Logam kereta rosak', lw: 3.0 },
    { id: 'jumper', model: 'jumper', size: 3.4, bottom: true, pos: [0, 0, -1.2], box: [3.4, 0.2, 1.4], color: '#d63b3b', label: 'Kabel jumper', lw: 2.4 },
    { id: 'meter', model: 'multimeter', size: 2.2, bottom: true, pos: [8.5, 0, -1.6], box: [1, 2.2, 0.5], color: '#e0a31a', label: 'Multimeter', lw: 2.2 }
  ],
  steps: [
    info('Kereta pelanggan tidak boleh hidup kerana bateri lemah. Semak bateri dan jump-start dengan kabel jumper secara selamat.'),
    { short: 'Ukur', type: 'choice', title: 'Ukur voltan bateri', q: 'Multimeter pada terminal bateri menunjukkan 11.4 V (enjin mati). Apa maksudnya?', hint: 'Bateri penuh kira-kira 12.6 V.', focus: { target: [-2, 1, 0], radius: 12 },
      run: [['move', 'meter', [-1.6, 0, -2.0], 900], ['text', 'meter', '11.4 V']],
      options: [good('Bateri lemah, perlu dicas atau di-jump', 'Betul. 11.4 V jauh di bawah 12.6 V penuh.'),
        bad('Bateri penuh, masalah di tempat lain', 'Bateri penuh ialah kira-kira 12.6 V. 11.4 V sudah lemah.'),
        bad('Bateri rosak dan mesti dibuang segera', 'Belum tentu. Bateri lemah boleh di-jump atau dicas dahulu.')] },
    { short: 'Sedia', type: 'choice', title: 'Sebelum sambung', q: 'Sebelum menyambung kabel jumper:', hint: 'Elak percikan.',
      options: [good('Matikan enjin kedua-dua kereta dan pastikan klem tidak bersentuhan', 'Betul. Klem merah dan hitam tidak boleh bersentuhan.'),
        bad('Hidupkan enjin kedua-duanya dahulu', 'Risiko percikan dan lonjakan arus. Matikan dahulu.'),
        bad('Sambung sesuka hati asalkan merah dan hitam', 'Urutan penting. Salah urutan boleh mencetus letupan gas hidrogen dari bateri.', { pen: 15 })] },
    { short: 'Sambung', type: 'seq', title: 'Sambung kabel jumper', q: 'Klik titik sambungan ikut urutan: (1) positif bateri lemah, (2) positif bateri baik, (3) negatif bateri baik, (4) logam kosong pada kereta rosak.', hint: 'Merah ke positif dahulu. Klem hitam terakhir ke logam, bukan terminal negatif bateri lemah.',
      focus: { target: [0, 1.4, 1], radius: 13 }, order: ['dp', 'gp', 'gn', 'dg'],
      msgs: { dp: '(1) Merah ke positif bateri lemah.', gp: '(2) Merah ke positif bateri baik.', gn: '(3) Hitam ke negatif bateri baik.', dg: '(4) Hitam ke logam kosong pada enjin kereta rosak. Ini jauhkan percikan daripada bateri.' },
      wrong: 'Urutan salah. Merah lemah, merah baik, hitam baik, kemudian hitam ke logam kereta rosak.',
      on: { dp: [['color', 'dp', '#ff8a8a']], gp: [['color', 'gp', '#ff8a8a']], gn: [['color', 'gn', '#777']], dg: [['burst', [-6.6, 1.8, 3.2], '#ffe27a', 6]] } },
    { short: 'Tunggu', type: 'choice', title: 'Hidupkan kereta', q: 'Apa urutan menghidupkan kereta?', hint: 'Beri masa bateri lemah mengecas.',
      options: [good('Hidupkan kereta penderma, tunggu beberapa minit, kemudian hidupkan kereta rosak', 'Betul. Bateri lemah dapat sedikit cas dahulu.'),
        bad('Terus hidupkan kereta rosak tanpa menghidupkan penderma', 'Bateri penderma sahaja tidak cukup kuat. Hidupkan enjin penderma untuk bantuan alternator.'),
        bad('Pecut enjin penderma sekuat mungkin', 'Tidak perlu. Kelajuan tinggi boleh merosakkan alternator.')] },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan kereta rosak', q: 'Klik kereta rosak untuk menghidupkannya.', hint: 'Kereta di sebelah kiri.',
      targets: { car1: { msg: 'Enjin hidup.' } }, run: [['shake', 'car1', 1400], ['burst', [-4, 1.6, 4.2], '#aef2c8', 16]], after: 2000 },
    { short: 'Cabut', type: 'seq', title: 'Cabut kabel', q: 'Cabut kabel mengikut urutan terbalik.', hint: 'Cabut hitam dahulu, bermula dari logam kereta rosak.',
      order: ['dg', 'gn', 'gp', 'dp'], msgs: { dg: 'Hitam daripada logam dicabut dahulu.', gn: 'Hitam daripada negatif baik.', gp: 'Merah daripada positif baik.', dp: 'Merah daripada positif lemah. Selesai.' }, wrong: 'Cabut ikut urutan terbalik: logam, negatif baik, positif baik, positif lemah.' },
    { short: 'Cas', type: 'choice', title: 'Semak pengecasan', q: 'Selepas enjin hidup, multimeter menunjukkan 13.9 V pada terminal. Apa maksudnya?', hint: 'Alternator mengecas bateri semasa enjin hidup.',
      options: [good('Alternator mengecas bateri dengan betul (kira-kira 13.8 hingga 14.4 V)', 'Betul. Servis siap.'),
        bad('Bateri terlebih cas', 'Terlebih cas bermula lebih kurang 14.8 V. 13.9 V normal.'),
        bad('Alternator rosak', 'Alternator rosak memberi bacaan kira-kira 12 V atau kurang.')] }
  ]
};

MINI.tayar = {
  id: 'tayar', title: 'Servis Kenderaan Ringan: Selenggara Roda (Tukar Tayar)', radius: 18, beta: 1.05, target: [1, 1.8, 1],
  objects: [
    { id: 'car', model: 'car', size: 7.5, bottom: true, pos: [0, 0, 4.2], rot: [0, PI / 2, 0], box: [7.5, 2, 2.8], color: '#4a78b5', label: 'Kereta', lw: 1.8 },
    { id: 'lift', model: 'two-post-car-lift', size: 7, bottom: true, pos: [8, 0, 3.8], rot: [0, PI / 2, 0], box: [3, 6, 3], color: '#2e6fd6', label: 'Lif dua tiang', lw: 2.4 },
    { id: 'jack', pos: [-7, 0, 1.4], bottom: true, box: [1.8, 0.6, 1.2], color: '#c9382f', label: 'Jek troli', lw: 1.8 },
    { id: 'wheel', model: 'tire', size: 3.2, bottom: true, pos: [0, 0, -1], rot: [0, PI / 2, 0], box: [3.2, 3.2, 1], color: '#222', pick: true, label: 'Tayar', lw: 1.6 },
    { id: 'n1', pos: [0, 2.15, -1.7], box: [0.24, 0.24, 0.24], color: '#d4a92a', pick: true, label: '1', lw: 0.7 },
    { id: 'n2', pos: [0.52, 1.77, -1.7], box: [0.24, 0.24, 0.24], color: '#d4a92a', pick: true, label: '2', lw: 0.7 },
    { id: 'n3', pos: [0.32, 1.16, -1.7], box: [0.24, 0.24, 0.24], color: '#d4a92a', pick: true, label: '3', lw: 0.7 },
    { id: 'n4', pos: [-0.32, 1.16, -1.7], box: [0.24, 0.24, 0.24], color: '#d4a92a', pick: true, label: '4', lw: 0.7 },
    { id: 'n5', pos: [-0.52, 1.77, -1.7], box: [0.24, 0.24, 0.24], color: '#d4a92a', pick: true, label: '5', lw: 0.7 },
    { id: 'wrench', model: 'wrench', size: 2.4, bottom: true, pos: [-4.2, 0, -2.4], box: [2, 0.3, 0.6], color: '#8d99aa', label: 'Sepana roda', lw: 2.2 }
  ],
  steps: [
    info('Tayar kereta pelanggan haus tidak sekata di tepi. Tukar tayar mengikut prosedur "selenggara roda".'),
    { short: 'Longgar', type: 'choice', title: 'Sebelum angkat', q: 'Tayar masih di atas tanah. Apa dibuat dahulu?', hint: 'Roda akan berpusing jika dibuka di udara.', focus: { target: [0, 1.8, 0], radius: 12 },
      options: [good('Longgarkan nat roda separuh pusingan', 'Betul. Tayar tidak berpusing kerana masih menyentuh tanah.', { run: [['move', 'wrench', [-1.6, 1.2, -2.2], 800]] }),
        bad('Naikkan kereta dahulu, kemudian buka nat', 'Tayar akan berpusing bila nat dibuka di udara. Longgarkan dahulu.'),
        bad('Buka semua nat sepenuhnya di atas tanah', 'Terlalu awal. Longgarkan separuh sahaja.')], after: 1600 },
    { short: 'Angkat', type: 'choice', title: 'Angkat kereta', q: 'Cara mengangkat kereta dengan selamat?', hint: 'Jek tidak boleh menjadi penyokong.', focus: { target: [1, 2, 2], radius: 16 },
      options: [good('Jek di titik angkat dan letak jack stand', 'Betul. Jack stand menanggung beban.', { run: [['move', 'jack', [-2.8, 0, 3.0], 700], ['move', 'car', [0, 0.9, 4.2], 1400]] }),
        good('Lif dua tiang, kunci lengan lif dahulu', 'Betul. Lif dengan kunci mekanikal juga selamat.', { run: [['move', 'car', [0, 1.4, 4.2], 1400]] }),
        bad('Jek sahaja dan terus bekerja di bawah', 'Bahaya! Jek boleh gagal. Kereta jatuh.', { pen: 20 })], after: 2400 },
    { short: 'Buka', type: 'seq', title: 'Buka nat roda', q: 'Klik nat 1 hingga 5 mengikut nombor untuk membukanya.', hint: 'Nombor ada di atas setiap nat.', focus: { target: [0, 1.7, -1], radius: 8, beta: 1.2 },
      order: ['n1', 'n2', 'n3', 'n4', 'n5'], wrong: 'Buka satu demi satu ikut nombor.',
      msgs: { n1: 'Nat 1 dibuka.', n2: 'Nat 2 dibuka.', n3: 'Nat 3 dibuka.', n4: 'Nat 4 dibuka.', n5: 'Semua nat dibuka. Tayar diturunkan.' },
      on: { n1: [['hide', 'n1']], n2: [['hide', 'n2']], n3: [['hide', 'n3']], n4: [['hide', 'n4']], n5: [['hide', 'n5'], ['move', 'wheel', [-3.4, 0, -3.4], 1000], ['spin', 'wheel', 'z', 0.5, 1000]] } },
    { short: 'Periksa', type: 'choice', title: 'Periksa tayar lama', q: 'Tayar lama haus di tepi sahaja. Apa puncanya?', hint: 'Fikir tekanan angin dan penjajaran.', focus: { target: [-3, 1.5, -3], radius: 10 },
      options: [good('Tekanan angin rendah atau penjajaran roda bermasalah', 'Betul. Semak tekanan dan buat penjajaran roda.'),
        bad('Tayar jenama murah sahaja', 'Jenama tidak menyebabkan haus di tepi sahaja.'),
        bad('Pemandu terlalu laju', 'Kelajuan tidak menyebabkan haus hanya di tepi.')] },
    { short: 'Pasang', type: 'pick', title: 'Pasang tayar baru', q: 'Klik tayar untuk menaikkannya ke hub dan memasang nat.', hint: 'Tayar di sebelah kiri bawah.', focus: { target: [0, 1.8, -1], radius: 11 },
      targets: { wheel: { msg: 'Tayar dipasang. Pasang nat dengan tangan dahulu.' } }, run: [['move', 'wheel', [0, 0, -1], 1000], ['rot', 'wheel', [0, PI / 2, 0], 800], ['show', 'n1'], ['show', 'n2'], ['show', 'n3'], ['show', 'n4'], ['show', 'n5']], after: 1800 },
    { short: 'Bintang', type: 'seq', title: 'Ketatkan nat', q: 'Ketatkan nat dengan corak bintang: 1, 3, 5, 2, 4.', hint: 'Corak bintang menjadikan tayar duduk sekata.', focus: { target: [0, 1.7, -1], radius: 8, beta: 1.2 },
      order: ['n1', 'n3', 'n5', 'n2', 'n4'], wrong: 'Ikut corak bintang 1, 3, 5, 2, 4 supaya tayar duduk sekata.',
      msgs: { n1: 'Nat 1.', n3: 'Nat 3.', n5: 'Nat 5.', n2: 'Nat 2.', n4: 'Nat 4. Corak bintang siap.' },
      on: { n1: [['color', 'n1', '#22b86a']], n3: [['color', 'n3', '#22b86a']], n5: [['color', 'n5', '#22b86a']], n2: [['color', 'n2', '#22b86a']], n4: [['color', 'n4', '#22b86a']] } },
    { short: 'Torque', type: 'gauge', title: 'Torque wrench', q: 'Turunkan kereta. Ketatkan nat dengan torque wrench antara 100 dan 120 Nm (nilai contoh, ikut buku manual).', hint: 'Terlebih ketat boleh patahkan stud.',
      begin: [['move', 'car', [0, 0, 4.2], 1200], ['move', 'jack', [-7, 0, 1.4], 900]],
      max: 180, lo: 100, hi: 120, start: 0, rate: 28, unit: 'Nm', openLabel: '\uD83D\uDD27 Ketatkan', stopLabel: '\u270B Berhenti',
      lowMsg: 'Masih longgar. Sambung.', highMsg: 'Terlebih ketat! Stud boleh patah. Ulang.', okMsg: 'Tepat ikut spesifikasi.' },
    { short: 'Angin', type: 'gauge', title: 'Isi angin tayar', q: 'Isi angin ikut pelekat di pintu kereta (contoh 32 psi). Berhenti antara 30 dan 34 psi.', hint: 'Tayar kurang angin boros dan haus di tepi.',
      max: 50, lo: 30, hi: 34, start: 18, rate: 5, unit: 'psi', openLabel: '\uD83D\uDCA8 Isi angin', stopLabel: '\u270B Berhenti',
      lowMsg: 'Masih kurang. Sambung isi.', highMsg: 'Terlebih angin. Tayar keras dan kurang cengkaman. Ulang.', okMsg: 'Tekanan betul. Servis roda siap.', run: [['burst', [0, 1.8, -1.6], '#d8f0ff', 14]] }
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
  id: 'dashboard', title: 'Servis Kenderaan Ringan: Pemeriksaan Sistem Kenderaan', radius: 13, beta: 1.1, target: [0, 1.6, 0], floor: '#cfd9e6',
  objects: [
    { id: 'panel', pos: [0, 0, 1.4], bottom: true, box: [10, 3.2, 0.5], color: '#2a303a' },
    { id: 'speedo', model: 'speedo', size: 3.2, pos: [3, 1.9, 0.6], rot: [-PI / 2, 0, 0], box: [3.2, 3.2, 0.5], color: '#d9e1ea', pick: true, label: 'Meter laju', lw: 2 },
    { id: 'steering', model: 'steering', size: 4, pos: [-3, 1.6, -0.6], rot: [-0.6, 0, 0], box: [4, 3.4, 1.2], color: '#222', pick: true, label: 'Stereng', lw: 1.6 },
    { id: 'oil', shape: 'cyl', pos: [-1.2, 3.4, 0.9], box: [0.5, 0.2, 0.5], color: '#d63b3b', pick: true, label: 'Minyak', lw: 1.4 },
    { id: 'batt', shape: 'cyl', pos: [0, 3.4, 0.9], box: [0.5, 0.2, 0.5], color: '#d63b3b', pick: true, label: 'Bateri', lw: 1.4 },
    { id: 'temp', shape: 'cyl', pos: [1.2, 3.4, 0.9], box: [0.5, 0.2, 0.5], color: '#d63b3b', pick: true, label: 'Suhu', lw: 1.4 }
  ],
  steps: [
    info('Pemeriksaan sistem kenderaan: baca papan pemuka dan semak stereng sebelum kereta diserahkan semula kepada pelanggan.'),
    { short: 'Lampu', type: 'pick', title: 'Lampu amaran minyak', q: 'Klik lampu amaran minyak enjin (merah, berlabel "Minyak").', hint: 'Lampu paling kiri.', focus: { target: [0, 2.8, 0.8], radius: 9 },
      targets: { oil: { msg: 'Betul. Lampu minyak menyala bila tekanan minyak enjin rendah.' } }, wrong: { batt: 'Itu lampu bateri (sistem pengecasan).', temp: 'Itu lampu suhu enjin.' }, run: [['burst', [-1.2, 3.6, 0.9], '#ff6b6b', 12]] },
    { short: 'Tindak', type: 'choice', title: 'Tindakan', q: 'Lampu minyak merah menyala semasa memandu. Apa tindakan?', hint: 'Enjin tanpa minyak rosak dalam masa singkat.',
      options: [good('Berhenti di tempat selamat dan matikan enjin', 'Betul. Teruskan memandu boleh memusnahkan enjin dalam beberapa minit.'),
        bad('Terus memandu ke bengkel', 'Tekanan minyak rendah boleh merosakkan enjin dengan cepat.', { pen: 15 }),
        bad('Tambah angin tayar', 'Tidak berkaitan dengan lampu minyak.')] },
    { short: 'Meter', type: 'pick', title: 'Baca meter laju', q: 'Klik meter laju (speedometer) untuk membaca.', hint: 'Meter bulat di kanan.',
      targets: { speedo: { msg: 'Meter laju menunjukkan 90 km/j.' } }, wrong: { steering: 'Itu stereng. Cari meter bulat.' }, run: [['text', 'speedo', '90 km/j'], ['shake', 'speedo', 600]] },
    { short: 'Getar', type: 'choice', title: 'Stereng bergegar', q: 'Stereng bergegar pada 100 km/j. Punca paling mungkin?', hint: 'Fikir roda.',
      options: [good('Roda tidak seimbang (perlu wheel balancing)', 'Betul. Roda tidak seimbang bergegar pada kelajuan tinggi.'),
        bad('Minyak enjin kurang', 'Minyak kurang tidak menggegarkan stereng.'),
        bad('Bateri lemah', 'Bateri tidak berkaitan dengan getaran stereng.')] },
    { short: 'Stereng', type: 'pick', title: 'Periksa permainan stereng', q: 'Klik stereng untuk memeriksa permainan bebas (free play). Lebih kurang 30 mm di bibir stereng ialah had biasa (rujuk buku manual).', hint: 'Stereng di sebelah kiri.',
      targets: { steering: { msg: 'Permainan bebas dalam had. Pemeriksaan selesai.' } }, wrong: { speedo: 'Itu meter laju.' }, run: [['rot', 'steering', [-0.6, 0, 0.4], 500], ['rot', 'steering', [-0.6, 0, 0], 900]], after: 1800 }
  ]
};

/* ---------- ELEKTRIK ---------- */
MINI.suis = {
  id: 'suis', title: 'Teknologi Elektrik: Litar Lampu Satu Suis (Fasa Tunggal)', radius: 18, beta: 1.0, target: [0, 1.8, 0],
  objects: [
    { id: 'fusebox', model: 'fusebox', size: 4.2, bottom: true, pos: [-8, 0, 2], box: [3, 4, 0.8], color: '#6b7585', label: 'Kotak fius', lw: 2 },
    { id: 'mcb', pos: [-8.3, 2.3, 1.3], box: [0.6, 0.8, 0.3], color: '#22b86a', pick: true, label: 'MCB lampu', lw: 1.8 },
    { id: 'meter', model: 'multimeter', size: 2.2, bottom: true, pos: [-5, 0, -2.8], box: [1, 2.2, 0.5], color: '#e0a31a', label: 'Multimeter', lw: 2 },
    { id: 'sw', model: 'switch', size: 1.8, pos: [-1, 1.8, 0], rot: [0, -PI / 2, 0], box: [1.2, 1.8, 0.3], color: '#f2f4f7', pick: true, label: 'Suis lampu', lw: 1.8 },
    { id: 'holder', pos: [4.5, 0, 0], bottom: true, box: [0.3, 2, 0.3], color: '#6b7585' },
    { id: 'bulb', model: 'bulb', size: 2.2, bottom: true, pos: [4.5, 2, 0], box: [1.2, 2.2, 1.2], color: '#cfd6df', label: 'Lampu', lw: 1.6 },
    { id: 'cable', model: 'cablelong', size: 5, bottom: true, pos: [0, 0, -1.2], rot: [0, 0, PI / 2], box: [5, 0.3, 0.8], color: '#2b2f36', label: 'Kabel', lw: 1.4 },
    { id: 'strip', model: 'powerstrip', size: 3.4, bottom: true, pos: [3, 0, -3.4], box: [3.4, 0.4, 0.8], color: '#222', label: 'Power strip 13A', lw: 2.6 },
    { id: 'outlet', model: 'ukoutlet', size: 1.8, pos: [8, 1.6, 0], rot: [0, -PI / 2, 0], box: [1.4, 1.6, 0.3], color: '#f2f4f7', label: 'Soket', lw: 1.6 }
  ],
  steps: [
    info('Pasang litar lampu satu suis di rumah. Ini modul "Pemasangan Elektrik Fasa Tunggal". Ikut urutan keselamatan: isolasi, uji, pasang, hidupkan.'),
    { short: 'Isolasi', type: 'pick', title: 'Matikan MCB', q: 'Matikan MCB litar lampu di kotak fius. Klik MCB (hijau).', hint: 'Kotak hijau pada kotak fius.', focus: { target: [-6, 2.2, 1], radius: 11 },
      targets: { mcb: { msg: 'MCB OFF. Letak tanda amaran "JANGAN HIDUP".' } }, run: [['color', 'mcb', '#d63b3b'], ['text', 'mcb', 'MCB OFF']] },
    { short: 'Uji', type: 'choice', title: 'Uji ketiadaan voltan', q: 'Sebelum menyentuh wayar, apa dibuat?', hint: 'Jangan percaya semata-mata suis.',
      options: [good('Uji dengan multimeter atau penguji voltan bahawa tiada voltan', 'Betul. Sentiasa uji dahulu.', { run: [['move', 'meter', [-1.8, 0, -1.8], 900]] }),
        bad('Percaya MCB sudah off, terus sentuh wayar', 'Mungkin tersilap MCB. Sentiasa uji dengan alat.', { pen: 15 }),
        bad('Sentuh wayar dengan belakang tangan', 'Jangan sekali-kali. Guna alat uji.', { pen: 15 })] },
    { short: 'Suis', type: 'choice', title: 'Kedudukan suis', q: 'Suis lampu mesti dipasang pada wayar yang mana?', hint: 'Bila suis OFF, lampu mesti tidak berkuasa.', focus: { target: [1.5, 1.8, 0], radius: 10 },
      options: [good('Wayar api (live)', 'Betul. Bila suis OFF, lampu tidak lagi berkuasa, jadi selamat menukar mentol.'),
        bad('Wayar neutral', 'Suis OFF tetapi lampu masih bersambung ke api. Menukar mentol boleh menyebabkan renjatan.', { pen: 15 }),
        bad('Wayar bumi', 'Wayar bumi tidak pernah disuis. Ia untuk keselamatan sahaja.')] },
    { short: 'Kabel', type: 'choice', title: 'Saiz kabel', q: 'Saiz kabel untuk litar lampu dan litar soket?', hint: 'Litar soket memikul arus lebih besar (nilai biasa, sahkan dengan pensyarah).',
      options: [good('Lampu 1.5 mm\u00B2, soket 2.5 mm\u00B2', 'Betul. Litar soket menanggung arus lebih besar.'),
        bad('Semua 1.5 mm\u00B2', 'Litar soket memikul beban lebih tinggi. Kabel 1.5 mm\u00B2 boleh panas.'),
        bad('Lampu 4 mm\u00B2, soket 1.5 mm\u00B2', 'Terbalik. Litar soket perlukan kabel lebih besar.')] },
    { short: 'Beban', type: 'choice', title: 'Terlebih beban', q: 'Tiga pemanas 2000 W dipalamkan pada satu power strip 13 A. Boleh?', hint: 'I = P / V, dengan V = 240.', focus: { target: [3, 0.6, -3.4], radius: 9 },
      options: [good('Tidak. 6000 W / 240 V = 25 A, melebihi 13 A', 'Betul. Terlebih beban boleh mencairkan wayar dan mencetus kebakaran.', { run: [['burst', [3, 0.6, -3.4], '#ff9a3a', 20]] }),
        bad('Boleh, power strip kuat', 'Had 13 A. Beban 25 A melebihinya hampir dua kali ganda.', { pen: 15 }),
        bad('Boleh jika guna kabel panjang', 'Kabel panjang tidak menambah had arus.')] },
    { short: 'Hidup', type: 'seq', title: 'Hidupkan litar', q: 'Hidupkan MCB dahulu, kemudian tekan suis lampu.', hint: 'MCB dahulu, suis kemudian.', focus: { target: [0, 2, 0], radius: 18 },
      order: ['mcb', 'sw'], wrong: 'MCB dahulu, kemudian suis.',
      msgs: { mcb: 'MCB ON.', sw: 'Lampu menyala. Litar berfungsi dengan selamat.' },
      on: { mcb: [['color', 'mcb', '#22b86a'], ['text', 'mcb', 'MCB ON']], sw: [['glow', 'bulb', true], ['burst', [4.5, 3.4, 0], '#fff3a0', 22]] } }
  ]
};

MINI.penjana = {
  id: 'penjana', title: 'Teknologi Elektrik: Penjana dan Sambungan Bekalan', radius: 20, beta: 1.0, target: [0, 1.6, 0],
  objects: [
    { id: 'fusebox', model: 'fusebox', size: 4.2, bottom: true, pos: [-9, 0, 2], box: [3, 4, 0.8], color: '#6b7585', label: 'Kotak fius rumah', lw: 2.6 },
    { id: 'main', pos: [-9.3, 2.3, 1.3], box: [0.7, 0.8, 0.3], color: '#22b86a', pick: true, label: 'Suis utama', lw: 1.8 },
    { id: 'change', model: 'powerbox', size: 3, bottom: true, pos: [-3.5, 0, 1.5], box: [1.6, 3, 1.4], color: '#6b7585', pick: true, label: 'Suis tukar (changeover)', lw: 3.4 },
    { id: 'gen', model: 'generator', size: 4, bottom: true, pos: [5, 0, 0], box: [3.6, 2.6, 2.6], color: '#556b3b', pick: true, label: 'Penjana', lw: 1.8 },
    { id: 'can', model: 'gascan', size: 1.8, bottom: true, pos: [9.5, 0, 2.2], box: [1.2, 1.8, 0.8], color: '#6a1f1f', pick: true, label: 'Bekas petrol', lw: 2.2 },
    { id: 'bulb', model: 'bulb', size: 2.2, bottom: true, pos: [0.5, 0, 1.5], box: [1.2, 2.2, 1.2], color: '#cfd6df', label: 'Beban rumah', lw: 2.2 }
  ],
  steps: [
    info('Bekalan elektrik terputus. Sambung penjana ke rumah dengan selamat. Ini modul "Pemasangan dan Kawalan Mesin Elektrik".'),
    { short: 'Lokasi', type: 'choice', title: 'Letak penjana', q: 'Di mana penjana diletakkan?', hint: 'Enjin penjana mengeluarkan gas berbahaya.', focus: { target: [5, 1.5, 0], radius: 14 },
      options: [good('Di luar rumah, tempat berudara dan jauh dari tingkap', 'Betul. Karbon monoksida tidak berwarna dan tidak berbau, tetapi boleh membunuh.'),
        bad('Di dalam bilik tertutup supaya tidak kena hujan', 'Karbon monoksida terkumpul dan boleh membunuh.', { pen: 20 }),
        bad('Di garaj dengan pintu ditutup', 'Gas tetap terkumpul. Mesti di luar dan berudara.', { pen: 20 })] },
    { short: 'Minyak', type: 'choice', title: 'Isi bahan api', q: 'Cara mengisi petrol ke dalam penjana?', hint: 'Bahagian enjin panas.',
      options: [good('Matikan enjin dan biar sejuk dahulu', 'Betul. Petrol tidak terbakar kerana permukaan sejuk.', { run: [['move', 'can', [6.8, 1.6, 0.6], 900], ['rot', 'can', [0, 0, -1.0], 900]] }),
        bad('Isi sementara enjin hidup supaya tidak terhenti', 'Petrol tumpah pada bahagian panas boleh terbakar.', { pen: 15 }),
        bad('Isi dekat api untuk nampak jelas', 'Jangan sekali-kali. Petrol mudah terbakar.', { pen: 20 })], after: 1800 },
    { short: 'Isolasi', type: 'seq', title: 'Sambung ke rumah', q: 'Klik: (1) suis utama TNB untuk dimatikan, kemudian (2) suis tukar ke penjana.', hint: 'Putuskan bekalan utama dahulu.', focus: { target: [-6, 2, 1.5], radius: 12 },
      order: ['main', 'change'], wrong: 'Putuskan bekalan utama dahulu, baru tukar ke penjana. Jika tidak, elektrik balik ke talian (back-feed) dan boleh membunuh juruelektrik.',
      msgs: { main: 'Suis utama OFF.', change: 'Suis tukar ke penjana. Rumah terpisah dari talian utama.' },
      on: { main: [['color', 'main', '#d63b3b'], ['text', 'main', 'OFF']], change: [['color', 'change', '#22b86a']] } },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan penjana', q: 'Klik penjana untuk menarik tali dan menghidupkannya.', hint: 'Penjana hijau di kanan.', focus: { target: [4, 1.5, 0], radius: 12 },
      targets: { gen: { msg: 'Penjana hidup dan berjalan.' } }, run: [['shake', 'gen', 1800], ['burst', [5, 2.8, 0], '#9aa2ad', 18]], after: 2200 },
    { short: 'Voltan', type: 'gauge', title: 'Laras voltan', q: 'Laras pendikit hingga voltan keluaran 230 hingga 250 V.', hint: 'Voltan rumah Malaysia kira-kira 240 V.',
      max: 300, lo: 230, hi: 250, start: 0, rate: 55, unit: 'V', openLabel: '\u2699\uFE0F Tambah pendikit', stopLabel: '\u270B Berhenti',
      lowMsg: 'Voltan masih rendah. Sambung.', highMsg: 'Voltan terlalu tinggi! Peralatan boleh rosak. Ulang.', okMsg: 'Voltan stabil. Lampu rumah menyala.',
      run: [['glow', 'bulb', true], ['burst', [0.5, 2.4, 1.5], '#fff3a0', 20]], focus: { target: [0, 2, 1], radius: 20 } }
  ]
};

MINI.solar = {
  id: 'solar', title: 'Teknologi Elektrik: Pemasangan Sistem Solar PV', radius: 19, beta: 0.8, target: [2, 1.6, 0],
  objects: [
    { id: 'panel', model: 'solar', size: 5.5, bottom: true, pos: [-1, 0, 0], box: [5, 0.4, 3], color: '#2a4f8f', pick: true, label: 'Panel solar', lw: 2 },
    { id: 'sun', shape: 'cyl', pos: [-7, 7, -4], box: [1.6, 0.3, 1.6], color: '#ffd24a', label: 'Matahari', lw: 2 },
    { id: 'plus', shape: 'cyl', pos: [-2.2, 2.6, -1.9], box: [0.4, 0.3, 0.4], color: '#d63b3b', pick: true, label: '+', lw: 0.8 },
    { id: 'minus', shape: 'cyl', pos: [0.2, 2.6, -1.9], box: [0.4, 0.3, 0.4], color: '#222', pick: true, label: '-', lw: 0.8 },
    { id: 'meter', model: 'multimeter', size: 2.2, bottom: true, pos: [4, 0, -3], box: [1, 2.2, 0.5], color: '#e0a31a', label: 'Multimeter', lw: 2 },
    { id: 'iso', model: 'powerbox', size: 3, bottom: true, pos: [7.5, 0, 1.5], box: [1.6, 3, 1.4], color: '#6b7585', pick: true, label: 'Isolator DC', lw: 2.2 },
    { id: 'cable', model: 'cablelong', size: 5, bottom: true, pos: [3.5, 0, 0.5], rot: [0, 0, PI / 2], box: [5, 0.3, 0.8], color: '#2b2f36' },
    { id: 'bulb', model: 'bulb', size: 2.2, bottom: true, pos: [11, 0, 1.5], box: [1.2, 2.2, 1.2], color: '#cfd6df', label: 'Beban', lw: 1.6 }
  ],
  steps: [
    info('Pasang panel solar fotovoltan (PV) di rumah. Modul ini berkait dengan program Diploma Teknologi Solar Fotovoltan di kolej komuniti.'),
    { short: 'Lokasi', type: 'choice', title: 'Pilih lokasi', q: 'Lokasi terbaik untuk panel?', hint: 'Bayang menurunkan output.', focus: { target: [0, 2, 0], radius: 14 },
      options: [good('Kawasan terbuka tanpa bayang pokok atau bangunan sepanjang hari', 'Betul. Bayang walaupun pada satu sel menurunkan output.'),
        bad('Di bawah pokok supaya sejuk', 'Bayang menurunkan output seluruh rentetan panel.'),
        bad('Menghala ke dinding', 'Panel perlu menghadap langit terbuka.')] },
    { short: 'Condong', type: 'gauge', title: 'Sudut condong', q: 'Laras sudut condong panel antara 10 dan 15 darjah. Malaysia dekat khatulistiwa, jadi sudut kecil sesuai (contoh, sahkan dengan pensyarah).', hint: 'Sudut kecil sesuai di Malaysia.',
      max: 45, lo: 10, hi: 15, start: 0, rate: 7, unit: '\u00B0', openLabel: '\u2197\uFE0F Condongkan', stopLabel: '\u270B Berhenti', spin: { id: 'panel', axis: 'x', k: 0.0175 },
      lowMsg: 'Masih terlalu rata. Sambung.', highMsg: 'Terlalu curam. Ulang.', okMsg: 'Sudut sesuai.' },
    { short: 'Ukur', type: 'pick', title: 'Ukur voltan panel', q: 'Klik panel untuk mengukur voltan litar terbuka (Voc) dengan multimeter.', hint: 'Panel biru di tengah.', focus: { target: [1.5, 1.4, -1], radius: 11 },
      targets: { panel: { msg: 'Voc kira-kira 21.8 V. Sepadan dengan label panel.' } }, wrong: { iso: 'Ukur panel dahulu.' }, run: [['move', 'meter', [1.8, 0, -3], 900], ['text', 'meter', 'Voc 21.8 V']], after: 1800 },
    { short: 'Isolator', type: 'choice', title: 'Keselamatan DC', q: 'Sebelum menyambung kabel panel ke inverter:', hint: 'Panel menghasilkan voltan selagi ada cahaya.',
      options: [good('Pastikan isolator DC pada kedudukan OFF', 'Betul. Panel kekal berkuasa bila kena cahaya, jadi isolator OFF mengelakkan renjatan.'),
        bad('Sambung terus, panel tiada arus bila tak disambung', 'Panel berkuasa bila kena cahaya. Voltan DC boleh mencederakan.', { pen: 15 }),
        bad('Tutup panel dengan kain sahaja', 'Tidak boleh dipercayai. Guna isolator.')] },
    { short: 'Kutub', type: 'seq', title: 'Sambung kutub', q: 'Klik terminal positif (+, merah), kemudian terminal negatif (-, hitam).', hint: 'Jangan terbalik.', focus: { target: [-1, 1.2, -1.5], radius: 9 },
      order: ['plus', 'minus'], wrong: 'Positif (+) dahulu, kemudian negatif (-). Jangan terbalik.',
      msgs: { plus: 'Kabel merah ke terminal positif.', minus: 'Kabel hitam ke terminal negatif.' }, on: { plus: [['color', 'plus', '#ff8a8a']], minus: [['color', 'minus', '#777']] } },
    { short: 'Hidup', type: 'pick', title: 'Hidupkan isolator', q: 'Klik isolator DC untuk menghidupkan sistem.', hint: 'Kotak kelabu di kanan.', focus: { target: [4, 2, 0], radius: 19 },
      targets: { iso: { msg: 'Sistem solar berfungsi. Lampu menyala.' } }, run: [['color', 'iso', '#22b86a'], ['glow', 'bulb', true], ['burst', [11, 2.6, 1.5], '#fff3a0', 22]], after: 2200 }
  ]
};

/* ---------- AIRCOND ---------- */
MINI.filter = {
  id: 'filter', title: 'Penyejukan dan Penyamanan Udara: Servis Unit Dalaman', radius: 16, beta: 1.15, target: [0, 3, 1],
  objects: [
    { id: 'ac', model: 'ac1', size: 7, pos: [0, 5.2, 2.4], box: [7, 1.5, 1], color: '#e6ebf2', pick: true, label: 'Unit dalaman', lw: 2.4 },
    { id: 'filter', pos: [0, 4.2, 1.8], box: [5.6, 0.12, 0.9], color: '#bcd0e4', pick: true, hidden: true, label: 'Penapis udara', lw: 2.4 },
    { id: 'iso', pos: [-8, 2.4, 2.4], box: [0.9, 1.2, 0.4], color: '#2fbf6e', pick: true, label: 'Isolator', lw: 1.6 },
    { id: 'remote', model: 'remote', size: 1.6, bottom: true, pos: [-4.2, 0, -1.6], rot: [0, 0.3, 0], box: [0.6, 0.3, 1.6], color: '#222', pick: true, label: 'Remote', lw: 1.6 },
    { id: 'fan', model: 'fan', size: 3.4, bottom: true, pos: [5.5, 0, -1.2], box: [3, 1.2, 3], color: '#8d99aa', pick: true, label: 'Kipas (blower)', lw: 2.4 },
    { id: 'vent', model: 'vent', size: 2.6, pos: [0, 3.0, 0.2], rot: [0, PI / 2, 0], box: [2.6, 0.8, 0.6], color: '#cfd6df', pick: true, label: 'Saluran angin', lw: 2.4 }
  ],
  steps: [
    info('Aircond rumah kurang sejuk dan berbau. Servis unit dalaman: matikan, bersihkan penapis, semak kipas, dan uji.'),
    { short: 'Remote', type: 'pick', title: 'Matikan unit', q: 'Matikan aircond dengan remote. Klik remote.', hint: 'Remote hitam di lantai.', focus: { target: [-2, 2, 0], radius: 12 },
      targets: { remote: { msg: 'Unit dimatikan dengan remote.' } }, run: [['burst', [-4.2, 0.5, -1.6], '#ffffff', 8]] },
    { short: 'Isolator', type: 'pick', title: 'Putuskan kuasa', q: 'Matikan isolator di dinding sebelum membuka panel.', hint: 'Kotak hijau di kiri dinding.', focus: { target: [-6, 2.4, 2], radius: 11 },
      targets: { iso: { msg: 'Kuasa diputuskan. Selamat untuk membuka panel.' } }, run: [['color', 'iso', '#d63b3b']] },
    { short: 'Panel', type: 'pick', title: 'Buka panel', q: 'Klik unit dalaman untuk membuka panel hadapan.', hint: 'Unit putih di atas.', focus: { target: [0, 4.2, 1.5], radius: 11 },
      targets: { ac: { msg: 'Panel dibuka. Penapis kelihatan.' } }, wrong: { fan: 'Buka panel dahulu.', vent: 'Buka panel dahulu.' }, run: [['rot', 'ac', [-0.25, 0, 0], 700], ['show', 'filter']] },
    { short: 'Penapis', type: 'pick', title: 'Tarik keluar penapis', q: 'Klik penapis udara untuk mengeluarkannya.', hint: 'Jaring biru muda.',
      targets: { filter: { msg: 'Penapis dikeluarkan. Ia berhabuk tebal.' } }, run: [['move', 'filter', [0, 1.2, -0.8], 900]] },
    { short: 'Cuci', type: 'choice', title: 'Cuci penapis', q: 'Bagaimana membersihkan penapis?', hint: 'Jaring plastik halus.',
      options: [good('Air suam dan sabun lembut, kering di tempat teduh', 'Betul. Penapis bersih dan tidak rosak.'),
        bad('Air mendidih', 'Haba merosakkan jaring plastik.'),
        bad('Pam angin bertekanan tinggi', 'Boleh mengoyakkan jaring penapis.')] },
    { short: 'Kipas', type: 'choice', title: 'Periksa kipas', q: 'Kipas berbunyi bising dan perlahan. Apa diperiksa?', hint: 'Bahagian yang menggerakkan kipas.', focus: { target: [4, 1.5, 0], radius: 12 },
      run: [['spin', 'fan', 'y', 2, 1200]],
      options: [good('Kapasitor kipas dan galas motor, ukur dengan multimeter', 'Betul. Kapasitor lemah atau galas haus menjadikan kipas perlahan dan bising.'),
        bad('Tambah gas penyejuk', 'Gas tidak berkaitan dengan bunyi kipas.'),
        bad('Tukar remote', 'Remote tidak berkaitan dengan bunyi kipas.')] },
    { short: 'Pasang', type: 'pick', title: 'Pasang penapis', q: 'Klik penapis untuk memasangnya semula, kemudian panel ditutup.', hint: 'Penapis bersih di lantai.', focus: { target: [0, 3, 1], radius: 14 },
      targets: { filter: { msg: 'Penapis dan panel dipasang semula.' } }, run: [['move', 'filter', [0, 4.2, 1.8], 900], ['rot', 'ac', [0, 0, 0], 800]] },
    { short: 'Hidup', type: 'seq', title: 'Hidupkan dan tetapkan', q: 'Hidupkan isolator, kemudian tetapkan remote ke mod sejuk 24\u00B0C.', hint: 'Isolator dahulu, remote kemudian.',
      order: ['iso', 'remote'], wrong: 'Hidupkan isolator dahulu, kemudian guna remote.', msgs: { iso: 'Kuasa disambung semula.', remote: 'Mod sejuk 24\u00B0C ditetapkan.' },
      on: { iso: [['color', 'iso', '#2fbf6e']], remote: [['text', 'ac', '24\u00B0C Sejuk'], ['burst', [0, 3.0, 0.2], '#bfe6ff', 24]] } },
    { short: 'Aliran', type: 'pick', title: 'Semak aliran udara', q: 'Klik saluran angin untuk merasa aliran udara sejuk.', hint: 'Grill di bawah unit.',
      targets: { vent: { msg: 'Aliran udara sejuk dan kuat. Servis selesai.' } }, run: [['burst', [0, 2.4, 0.2], '#bfe6ff', 30], ['shake', 'vent', 700]], after: 2000 }
  ]
};

MINI.unit = {
  id: 'unit', title: 'Penyejukan dan Penyamanan Udara: Kenal Pasti Jenis Unit', radius: 21, beta: 1.1, target: [-0.5, 2.2, 0],
  objects: [
    { id: 'cond', model: 'outdoor-ac-condenser', size: 4, bottom: true, pos: [-9, 0, 0], box: [3, 3.4, 1.6], color: '#9aa3ad', pick: true, label: 'A', lw: 0.8 },
    { id: 'ac8', model: 'ac8', size: 4, bottom: true, pos: [-4, 0, 0], box: [3, 3.4, 1.6], color: '#9aa3ad', pick: true, label: 'B', lw: 0.8 },
    { id: 'ac9', model: 'ac9', size: 4.4, bottom: true, pos: [1.6, 0, 0], box: [3.4, 3, 3], color: '#9aa3ad', pick: true, label: 'C', lw: 0.8 },
    { id: 'ac1', model: 'ac1', size: 6, bottom: true, pos: [8, 3, 0], box: [6, 1.4, 1], color: '#e6ebf2', pick: true, label: 'D', lw: 0.8 }
  ],
  steps: [
    info('Pelanggan menanya jenis unit aircond. Kenal pasti unit luar rumah, unit atas bumbung dan unit dalaman gantung dinding.'),
    { short: 'Luar', type: 'pick', title: 'Unit luar rumah', q: 'Klik unit luar yang biasa dipasang di tepi rumah untuk sistem split (A atau B).', hint: 'Unit dengan kipas di hadapan.', focus: { target: [-6.5, 1.8, 0], radius: 14 },
      targets: { cond: { msg: 'Betul. Unit luar split untuk rumah.' }, ac8: { msg: 'Betul. Unit luar split dengan kipas di hadapan.' } }, wrong: { ac9: 'Itu unit atas bumbung untuk bangunan besar.', ac1: 'Itu unit dalaman.' } },
    { short: 'Bumbung', type: 'pick', title: 'Unit atas bumbung', q: 'Klik unit atas bumbung (rooftop) yang biasa untuk bangunan komersial.', hint: 'Unit berkotak besar.', focus: { target: [1.6, 1.8, 0], radius: 14 },
      targets: { ac9: { msg: 'Betul. Unit rooftop untuk bangunan komersial.' } }, wrong: { cond: 'Itu unit luar untuk rumah.', ac8: 'Itu unit luar untuk rumah.', ac1: 'Itu unit dalaman.' } },
    { short: 'Dalaman', type: 'pick', title: 'Unit dalaman', q: 'Klik unit dalaman yang digantung pada dinding.', hint: 'Unit panjang di kanan atas.', focus: { target: [6.5, 3, 0], radius: 14 },
      targets: { ac1: { msg: 'Betul. Unit dalaman gantung dinding.' } }, wrong: { cond: 'Itu unit luar.', ac8: 'Itu unit luar.', ac9: 'Itu unit atas bumbung.' } },
    { short: 'Tapak', type: 'choice', title: 'Letak unit luar', q: 'Di mana unit luar diletakkan?', hint: 'Udara mesti bebas bergerak.', focus: { target: [-0.5, 2.2, 0], radius: 21 },
      options: [good('Ruang berudara dengan jarak daripada dinding supaya haba boleh keluar', 'Betul. Haba pemeluwap mesti dapat keluar.'),
        bad('Rapat ke dinding dalam ruang sempit tertutup', 'Haba tersekat. Prestasi turun dan pemampat cepat rosak.'),
        bad('Dalam almari tertutup', 'Tiada udara. Unit panas berlebihan dan trip.')] }
  ]
};
