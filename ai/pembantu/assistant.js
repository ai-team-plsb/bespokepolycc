/* Pembantu Maya POLYCC 2.0: answer engine, fully in the browser (static hosting, local rules, no AI service).

   Pipeline: normalise (slang + typo fix) -> intent rules -> key dates / programmes / institutions from
   data/assistant.json, or POLYCCSearch (/ai/kit/search.js) over the right sources -> an extractive answer
   inside a short BM/EN template. Every answer cites 1-3 sources; a weak match says so and offers the admin.

     const e = await PembantuEngine.load();            // data/assistant.json + search index
     const r = await e.answer("kk dekat kuantan", "ms") // {answer, sources, suggestions, handoff?, intent, weak?}
*/
(function () {
  "use strict";
  if (window.PembantuEngine) return;
  var SCRIPT = document.currentScript && document.currentScript.src;
  var HERE = SCRIPT ? new URL(".", SCRIPT).href : "";
  // the site root: POLYCC_BASE when the shell/export sets it, else two levels above /ai/pembantu/
  function siteBase() {
    if (typeof window.POLYCC_BASE === "string" && window.POLYCC_BASE) {
      return new URL(window.POLYCC_BASE.replace(/\/?$/, "/"), location.href).href;
    }
    return HERE ? new URL("../../", HERE).href : new URL("/", location.href).href;
  }
  // built in pieces so a static export that moves this host's links under its base leaves it alone
  var LIVE = ["https:", "", "mypolycc.edu.my"].join("/");
  var SITE = LIVE + "/v2/";
  var PORTAL = "https://ambilan.mypolycc.edu.my/portalbpp2/index.asp";
  var PTPTN = "https://www.ptptn.gov.my/";
  var WEAK_SCORE = 8;

  function fold(s) { return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function W() {
    return new RegExp("(?:^|[^a-z0-9])(?:" + Array.prototype.join.call(arguments, "|") + ")(?![a-z0-9])");
  }
  function L(lang, ms, en) { return lang === "en" ? en : ms; }
  function src(title, url, source, page) {
    var d = { title: title, url: url, source: source };
    if (page) d.page = page;
    return d;
  }
  function liveUrl(u) {  // PDFs are not hosted: always link the live file (keeps #page=N)
    var m = /\/v2\/wp-content\/uploads\/.*$/.exec(u || "");
    return m ? LIVE + m[0] : u;
  }

  // ------------------------------------------------------------ normalising
  var SLANG = {
    nak: "mahu", nk: "mahu", kat: "di", dkt: "dekat", tak: "tidak", x: "tidak", bole: "boleh", blh: "boleh",
    bleh: "boleh", camne: "bagaimana", macamana: "bagaimana", mcm: "macam", sy: "saya", aku: "saya", utk: "untuk",
    yg: "yang", dgn: "dengan", bile: "bila", ape: "apa", kene: "kena", mane: "mana", kt: "di", poli: "politeknik",
    kk: "kolej komuniti", dip: "diploma", dlm: "dalam", pd: "pada", tu: "itu", ni: "ini", skrg: "sekarang",
    msk: "masuk", kl: "kuala lumpur", jb: "johor bahru", pg: "pulau pinang", penang: "pulau pinang",
    n9: "negeri sembilan", tganu: "terengganu", smoking: "smoke", vaping: "vape", registeration: "registration"
  };
  // English words the Malay corpus lacks: their BM form is added to the search query
  var EN_BM = {
    smoke: "merokok rokok", cigarette: "rokok", vape: "vape rokok elektronik", dress: "pakaian", attire: "pakaian",
    clothes: "pakaian", uniform: "pakaian seragam", hair: "rambut", campus: "kampus", allowed: "dibenarkan",
    forbidden: "dilarang", prohibited: "dilarang", banned: "dilarang", punishment: "hukuman",
    attendance: "kehadiran", absent: "tidak hadir", phone: "telefon", drugs: "dadah", fight: "bergaduh",
    vehicle: "kenderaan", car: "kenderaan", motorcycle: "motosikal", civil: "awam", mechanical: "mekanikal",
    electrical: "elektrik", electronic: "elektronik", electronics: "elektronik", accounting: "perakaunan",
    business: "perniagaan", culinary: "kulinari", computer: "komputer", architecture: "senibina",
    tourism: "pelancongan", marine: "marin", chemical: "kimia", food: "makanan", design: "rekabentuk",
    travel: "perjalanan", overseas: "luar negara", election: "pilihan raya", female: "wanita", women: "wanita",
    male: "lelaki"
  };
  var GREET = /^(?:hai+|hi+|hello|helo|hey|assalamualaikum|salam|selamat (?:pagi|petang|tengah hari|malam)|good (?:morning|afternoon|evening)|terima kasih|thanks?|thank you)(?![a-z])/;
  var ADMIN = W("admin", "manusia", "pegawai bertugas", "human", "live agent", "real person", "orang sebenar",
    "cakap dengan (?:orang|pegawai)", "talk to (?:a |an )?(?:person|human|officer|someone)");
  var MICROC = W("micro c", "microc", "mikro c", "micro cred", "micro credentials?", "microcredentials?", "mikro kredensial",
    "kredensial mikro", "mc kolej komuniti", "kursus mc", "yuran mc");
  var FEES = W("yuran", "bayaran", "fee", "fees", "tuition", "kos pengajian", "kos belajar", "berapa kos", "cost", "harga");
  var SCHOLAR = W("biasiswa", "pinjaman", "ptptn", "scholarships?", "loans?", "tajaan", "bantuan kewangan",
    "financial aid", "sponsorship");
  var NEAR = W("dekat", "berhampiran", "terdekat", "near", "nearest", "nearby", "close to", "sekitar", "kawasan",
    "area", "di", "in", "around");
  var NEAR_STRONG = W("dekat", "berhampiran", "terdekat", "near", "nearest", "nearby");
  var INST = W("politeknik", "polytechnic", "kolej komuniti", "community college", "kolej", "college", "institusi",
    "institution", "kampus");
  var INTAKE = W("pendaftaran", "daftar", "register", "registration", "lapor diri", "permohonan", "mohon", "memohon",
    "apply", "application", "ambilan", "kemasukan", "intake", "admission", "temuduga", "interview",
    "semakan keputusan", "keputusan", "result", "rayuan", "appeal", "tarikh", "date", "dates", "dibuka", "ditutup",
    "tutup", "buka", "open", "closed", "status", "eborang");
  var WHEN = W("bila", "bilakah", "when", "tarikh", "date", "dates", "jadual", "sampai bila", "until when");
  var OPEN = W("dibuka", "buka", "open", "ditutup", "tutup", "closed", "status", "masih", "still", "sekarang", "now");
  var REGISTER = W("pendaftaran", "daftar", "register", "registration", "lapor diri");
  var ELIG = W("layak", "kelayakan", "syarat", "masuk", "eligible", "eligibility", "qualify", "requirements?",
    "entry", "dengan spm", "keputusan spm", "spm result", "get into", "enter", "minimum");
  var NEWS = W("berita", "news", "aktiviti", "activity", "activities", "event", "events", "majlis", "terkini",
    "latest", "keratan akhbar", "acara");
  var CONTACT = W("hubungi", "contact", "telefon", "phone", "nombor", "number", "alamat", "address", "emel", "email",
    "whatsapp", "ibu pejabat", "headquarters", "hq", "pejabat");
  var RULES = W("peraturan", "rules?", "regulations?", "dilarang", "larangan", "dibenarkan", "allowed", "forbidden",
    "merokok", "rokok", "smoke", "vape", "pakaian", "dress", "attire", "rambut", "hair", "asrama", "hostel",
    "disiplin", "discipline", "tatatertib", "garis panduan", "guidelines?", "policy", "dasar", "pekeliling",
    "kehadiran", "attendance", "hukuman", "punishment", "tuntutan", "claim", "dadah", "drugs", "prosedur",
    "procedure", "sop", "kenderaan", "vehicle", "pilihan raya", "election", "peperiksaan", "exam");
  var CAN = W("boleh", "can", "allowed", "dibenarkan", "may", "bolehkah");
  var DENY = /(dilarang|tidak dibenarkan|tidak boleh|larangan|diharamkan)/i;
  var RULE_SETS = [ADMIN, FEES, SCHOLAR, NEAR, INST, INTAKE, WHEN, OPEN, ELIG, NEWS, CONTACT, RULES];
  var GENERIC = new Set(("diploma sijil ijazah sarjana muda kepujian dengan dan teknologi kejuruteraan politeknik " +
    "kolej komuniti khas kemahiran asasi program pengajian wbl").split(" "));
  var STOPISH = new Set(("dan atau yang di ke dari untuk pada dengan ini itu adalah ialah akan oleh dalam bagi " +
    "kepada juga telah boleh tidak ada saya anda kami kita apa bagaimana bila mana siapa sila mahu the a an of to " +
    "in for on and or is are what how when where which who do does can i my me you your any").split(" "));

  function lev(a, b, max) {  // Levenshtein distance, stops early past max
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  function Engine(data, search) {
    var self = this;
    this.d = data;
    this.s = search;  // null when the search index could not load: document questions then answer weakly
    var v = new Set(data.vocab);
    RULE_SETS.forEach(function (rx) { (rx.source.match(/[a-z]{4,}/g) || []).forEach(function (w) { v.add(w); }); });
    Object.keys(EN_BM).forEach(function (w) { v.add(w); });
    Object.keys(SLANG).forEach(function (k) { SLANG[k].split(" ").forEach(function (w) { v.add(w); }); });
    ("pelajar student students kampus campus sesi session saya anda boleh dengan untuk bagaimana sekarang mahu " +
      "diploma sijil ijazah asasi program programme kursus course bidang jabatan maklumat information baharu bila")
      .split(" ").forEach(function (w) { v.add(w); });
    this.vocabSet = v;
    this.vocab = Array.from(v).filter(function (w) { return w.length >= 4; });
    var places = {};
    data.institutions.forEach(function (i) {
      if (i.state && !places[fold(i.state)]) places[fold(i.state)] = ["state", i.state];
      if (i.town) places[fold(i.town.replace(/\s*\(.*?\)/, ""))] = ["town", i.town];
    });
    this.places = Object.keys(places).sort(function (a, b) { return b.length - a.length; })
      .map(function (k) { return [new RegExp("(?:^|[^a-z0-9])" + k + "(?![a-z0-9])"), places[k]]; });
    this.progWords = data.programmes.map(function (p) { return new Set(fold(p.name).match(/[a-z]+/g) || []); });
    this.shorts = data.institutions.filter(function (i) { return i.short && i.short.length >= 3; })
      .map(function (i) { return [new RegExp("(?:^|[^a-z0-9])" + fold(i.short) + "(?![a-z0-9])"), i]; });
    void self;
  }

  Engine.prototype.normalise = function (text) {
    var self = this, out = [];
    (fold(text).match(/[a-z0-9/]+/g) || []).forEach(function (w) {
      if (Object.prototype.hasOwnProperty.call(SLANG, w)) { out.push(SLANG[w]); return; }
      if (w.length >= 5 && /^[a-z]+$/.test(w) && !self.vocabSet.has(w)) {
        var best = null, bestD = 9, max = w.length >= 8 ? 2 : 1;
        self.vocab.forEach(function (c) {
          if (Math.abs(c.length - w.length) > max || c[0] !== w[0]) return;
          var dist = lev(w, c, max);
          if (dist < bestD) { bestD = dist; best = c; }
        });
        if (best && bestD <= max) w = best;
      }
      out.push(w);
    });
    return out.join(" ");
  };

  Engine.prototype.findPlace = function (t) {
    for (var i = 0; i < this.places.length; i++) if (this.places[i][0].test(t)) return this.places[i][1];
    return null;
  };

  Engine.prototype.findInstitution = function (t) {
    for (var i = 0; i < this.shorts.length; i++) if (this.shorts[i][0].test(t)) return this.shorts[i][1];
    var best = null;
    this.d.institutions.forEach(function (x) {
      var n = fold(x.name);
      if (t.indexOf(n) >= 0 && (!best || n.length > fold(best.name).length)) best = x;
    });
    return best;
  };

  Engine.prototype.findProgramme = function (t) {
    var q = new Set(t.match(/[a-z]+/g) || []);
    Object.keys(EN_BM).forEach(function (en) { if (q.has(en)) EN_BM[en].split(" ").forEach(function (w) { q.add(w); }); });
    var level = q.has("diploma") ? "diploma" : (q.has("sijil") || q.has("certificate")) ? "sijil" :
      (q.has("ijazah") || q.has("degree") || q.has("bachelor")) ? "ijazah" : q.has("asasi") ? "asasi" : null;
    var best = null, bestS = 0, self = this;
    this.d.programmes.forEach(function (p, idx) {
      var words = self.progWords[idx], hit = 0, gen = 0, miss = 0;
      words.forEach(function (w) {
        if (GENERIC.has(w)) { if (q.has(w)) gen++; } else if (q.has(w)) hit++; else miss++;
      });
      if (!hit) return;
      var s = 2 * hit + 0.5 * gen - 0.4 * miss;
      if (level && fold(p.level).indexOf(level) === 0) s += 1.5;
      if (words.has("wbl") && !q.has("wbl")) s -= 0.3;
      if (s > bestS) { best = p; bestS = s; }
    });
    return bestS >= 1.5 ? best : null;
  };

  // questions for the Statistik and Rakan Industri pages (phase 3)
  var STATS = /\b(statistik|statistic|bilangan|jumlah|berapa (ramai|orang|banyak)|how many|enrolmen|enrolment|kebolehpasaran|employability|trend|graduan|graduates)\b/;
  var STATS_NOUN = /\b(pelajar|student|students|graduan|graduates|pensyarah|lecturers?|ambilan|intake|ge|enrolmen|enrolment)\b/;
  var INDUSTRY = /\b(syarikat|company|companies|industri|industry|rakan industri|partner|partners|kolaborasi|collaboration|kerjasama|mou|moa|cot|ioc|wbl|latihan industri|internship|upskill|rekrut|recruit)\b/;

  Engine.prototype.classify = function (t) {
    if (GREET.test(t) && t.split(" ").length <= 5) return "greeting";
    if (ADMIN.test(t)) return "human_admin";
    if (MICROC.test(t) && this.d.microc) return "microc";
    if (SCHOLAR.test(t)) return "scholarship";
    if (STATS.test(t) && STATS_NOUN.test(t) && !/\b(syarat|layak|eligible|qualify)\b/.test(t)) return "stats";
    if (INDUSTRY.test(t) && !/\b(peraturan|garis panduan|guideline|rules?)\b/.test(t)) return "industry";
    if (FEES.test(t)) return "fees";
    var place = this.findPlace(t), named = this.findInstitution(t);
    if ((place && (INST.test(t) || NEAR.test(t))) || (named && CONTACT.test(t))) return "near";
    if (NEAR_STRONG.test(t) && INST.test(t)) return "near";
    if (INTAKE.test(t) && (WHEN.test(t) || OPEN.test(t) || REGISTER.test(t)) && !ELIG.test(t)) return "intake";
    if (ELIG.test(t) && !RULES.test(t)) return "eligibility";
    if (NEWS.test(t)) return "news";
    if (RULES.test(t)) return "rules";
    if (CONTACT.test(t)) return "contact";
    if (INTAKE.test(t)) return "intake";
    if (this.findProgramme(t)) return "eligibility";
    return "general";
  };

  // ------------------------------------------------------------ helpers
  var MONTHS = { ms: "Jan Feb Mac Apr Mei Jun Jul Ogos Sep Okt Nov Dis".split(" "),
                 en: "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ") };
  var STEP_EN = {
    "Borang Permohonan Dibuka": "Application form opens", "Borang Permohonan Ditutup": "Application form closes",
    "Semakan Panggilan Temuduga": "Interview call check", "Sesi Temuduga": "Interviews",
    "Semakan Keputusan & Rayuan": "Results and appeals", "Pendaftaran Pelajar Baharu": "New student registration",
    "Permohonan Dibuka": "Applications open", "Permohonan Ditutup": "Applications close",
    "Pendaftaran Pelajar Asimilasi": "Assimilation student registration"
  };
  var BM_NOTE = "Note: the source is in Bahasa Melayu, quoted as-is.";

  function fdate(start, end, lang) {
    var a = start.split("-").map(Number), b = end.split("-").map(Number), m = MONTHS[lang];
    if (start === end) return a[2] + " " + m[a[1] - 1] + " " + a[0];
    if (a[0] === b[0] && a[1] === b[1]) return a[2] + "-" + b[2] + " " + m[a[1] - 1] + " " + a[0];
    return a[2] + " " + m[a[1] - 1] + " - " + b[2] + " " + m[b[1] - 1] + " " + b[0];
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function titleCase(s) { return s.toLowerCase().replace(/(^|[\s(/:])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); }); }
  function isMalay(text) {
    var w = fold(text).match(/[a-z]+/g) || [], ms = 0, en = 0;
    var MS = new Set("dan yang di ke pelajar adalah dalam untuk hendaklah tidak bagi dengan atau ini akan boleh".split(" "));
    var EN = new Set("the and of to is are for with students this will".split(" "));
    w.forEach(function (x) { if (MS.has(x)) ms++; if (EN.has(x)) en++; });
    return ms >= en;
  }
  function hitSource(h) { return src(h.title, liveUrl(h.url), h.source, h.meta && h.meta.page); }
  function dedupe(hits, n) {
    var seen = new Set(), out = [];
    for (var i = 0; i < hits.length && out.length < (n || 3); i++) {
      var key = (hits[i].meta && hits[i].meta.doc_id) || hits[i].url;
      if (!seen.has(key)) { seen.add(key); out.push(hits[i]); }
    }
    return out;
  }
  function enc(s) { return encodeURIComponent(String(s).trim().slice(0, 160)); }
  function searchQuery(t) {  // English words swapped for their BM form: the bilingual info books otherwise win
    return t.split(" ").map(function (w) { return EN_BM[w] || w; }).join(" ");
  }

  Engine.prototype.coverage = function (query, text) {
    if (!this.s) return 0;
    var q = new Set(this.s.tokens(query)), have = new Set(this.s.tokens(text)), n = 0;
    if (!q.size) return 0;
    q.forEach(function (w) { if (have.has(w)) n++; });
    return n / q.size;
  };
  Engine.prototype.page = function (feature, q) {
    return siteBase() + "polycc-ai/" + feature + "/" + (q ? "?q=" + enc(q) : "");
  };

  // ------------------------------------------------------------ intent handlers
  var H = {};

  H.greeting = function (t, lang) {
    if (/terima kasih|thank/.test(t)) {
      return { answer: L(lang, "Sama-sama. Ada apa-apa lagi yang boleh saya bantu?", "You're welcome. Anything else I can help with?"),
               sources: [src("Laman utama POLYCC", SITE, "laman")] };
    }
    return { answer: L(lang,
      "Assalamualaikum. Saya Pembantu Maya POLYCC. Tanya saya tentang tarikh kemasukan, syarat program, politeknik atau kolej komuniti berhampiran, peraturan pelajar atau berita terkini.",
      "Hello. I am the POLYCC virtual assistant. Ask me about intake dates, programme requirements, the nearest polytechnic or community college, student rules or the latest news."),
      sources: [src("Laman utama POLYCC", SITE, "laman")] };
  };

  H.human_admin = function (t, lang) {
    return { answer: L(lang,
      "Baik, saya boleh sambungkan anda kepada admin POLYCC. Tekan 'Chat dengan admin' dan tulis mesej anda. Waktu pejabat: Isnin-Jumaat. Anda juga boleh telefon +603 8891 9000.",
      "Sure, I can pass you to a POLYCC admin. Press 'Chat dengan admin' and write your message. Office hours: Monday-Friday. You can also call +603 8891 9000."),
      sources: [src("Laman utama POLYCC (maklumat hubungan)", SITE, "laman")],
      handoff: { feature: "admin", url: "#admin", reason: L(lang, "Anda meminta untuk bercakap dengan admin.", "You asked to talk to an admin.") } };
  };

  H.fees = function (t, lang) {
    var p = this.findProgramme(t);
    var out = { answer: L(lang,
      "Yuran: belum disediakan oleh JPPKK. Laman POLYCC tidak menerbitkan amaun yuran untuk mana-mana program. Semak halaman program" +
        (p ? " " + p.name : "") + " untuk butiran lain, dan hubungi politeknik atau kolej komuniti pilihan anda untuk yuran sebenar.",
      "Fees: not yet published by JPPKK. The POLYCC site gives no fee amount for any programme. See the programme page" +
        (p ? " for " + p.name : "") + " for other details, and ask your chosen polytechnic or community college for the actual fee."),
      sources: [p ? src(p.name, p.url, "program") : src("Program Yang Ditawarkan", SITE + "program-yang-ditawarkan/", "laman")] };
    if (p) out.handoff = { feature: "cari-program", url: this.page("cari-program", p.name),
      reason: L(lang, "Lihat program ini dan tempat ia ditawarkan.", "See this programme and where it is offered.") };
    return out;
  };

  H.scholarship = function (t, lang) {
    return { answer: L(lang,
      "Halaman 'Biasiswa / Pinjaman Pendidikan' di laman POLYCC masih kosong, jadi tiada senarai biasiswa rasmi di sana. Untuk pinjaman pendidikan, rujuk PTPTN: " + PTPTN,
      "The 'Biasiswa / Pinjaman Pendidikan' (scholarships and loans) page on the POLYCC site is still empty, so it lists no official scholarship. For an education loan, see PTPTN: " + PTPTN),
      sources: [src("Biasiswa / Pinjaman Pendidikan", SITE + "biasiswa-pinjaman-pendidikan/", "laman"), src("PTPTN", PTPTN, "luar")] };
  };

  H.intake = function (t, lang) {
    var kd = this.d.key_dates, now = today(), steps = kd.steps, lines, head;
    function line(s) {
      var name = lang === "en" ? (STEP_EN[s.step] || s.step) : s.step;
      return "• " + name + ": " + fdate(s.start, s.end, lang) + (s.end >= now ? "" : L(lang, " (sudah lepas)", " (past)"));
    }
    if (REGISTER.test(t)) {
      head = L(lang, "Tarikh pendaftaran untuk " + kd.session + ":", "Registration dates for " + kd.session + ":");
      lines = steps.filter(function (s) { return s.step.indexOf("Pendaftaran") === 0; })
        .map(function (s) { return line(s) + " [" + s.channel + "]"; });
      lines.push(L(lang, "Tarikh sebenar mengikut politeknik / kolej komuniti; rujuk surat tawaran anda.",
        "The exact day depends on the polytechnic / community college; see your offer letter."));
    } else {
      head = L(lang, "Tarikh penting " + kd.session + " (Saluran eBorang MyPOLYCC):",
        "Key dates for " + kd.session + " (eBorang MyPOLYCC channel):");
      lines = steps.filter(function (s) { return s.channel.indexOf("Saluran eBorang") === 0; }).map(line);
      var up = [];
      kd.notices.forEach(function (n) {
        var d = (n.dates || []).filter(function (x) { return x.end >= now; })[0];
        if (d) up.push([d.start, titleCase(n.title), fdate(d.start, d.end, lang)]);
      });
      if (up.length) {
        lines.push(L(lang, "Masih berjalan atau akan datang:", "Still running or coming up:"));
        up.sort().forEach(function (u) { lines.push("• " + u[1] + ": " + u[2]); });
      }
    }
    if (OPEN.test(t)) {
      var closed = steps.filter(function (s) { return s.step === "Borang Permohonan Ditutup"; })[0];
      var stale = (kd.status_buttons || []).some(function (b) { return b.status === "DIBUKA" && b.label.indexOf("eBorang") >= 0; });
      if (closed && closed.end < now) {
        lines.push(L(lang, "Permohonan eBorang telah ditutup pada " + fdate(closed.start, closed.end, lang) + ".",
          "eBorang applications closed on " + fdate(closed.start, closed.end, lang) + "."));
        if (stale) lines.push(L(lang,
          "Nota: butang eBorang di portal ambilan masih tertulis 'DIBUKA', tetapi tarikh tutup sudah lepas. Ikut tarikh di atas.",
          "Note: the eBorang button on the admissions portal still says 'DIBUKA' (open), but the closing date has passed. Go by the dates above."));
      }
    }
    var sources = [src("Portal Ambilan MyPOLYCC - Tarikh Penting", PORTAL, "ambilan")];
    var eb = (kd.status_buttons || []).filter(function (b) { return b.label.indexOf("eBorang") >= 0; })[0];
    if (eb) sources.push(src(eb.label, eb.url, "ambilan"));
    lines.push(L(lang, "Data portal dikemas kini pada " + kd.updated + ".", "Portal data updated " + kd.updated + "."));
    return { answer: [head].concat(lines).join("\n"), sources: sources };
  };

  H.eligibility = function (t, lang, raw) {
    var p = this.findProgramme(t);
    if (!p) {
      return { answer: L(lang,
        "Permohonan ke program Sijil dan Diploma politeknik dan kolej komuniti dibuka kepada lepasan SPM, lulusan Sijil Politeknik / Kolej Komuniti, SKM Tahap 2 dan 3, SVM dan beberapa sijil lain. Syarat berbeza mengikut program. Gunakan Cari Program untuk menyemak program yang sepadan dengan keputusan SPM anda.",
        "Polytechnic and community college Certificate and Diploma programmes accept SPM leavers, holders of a Polytechnic / Community College certificate, SKM Level 2 and 3, SVM and some other certificates. Requirements differ by programme. Use Cari Program to check which programmes match your SPM results."),
        sources: [src("Permohonan Baharu Ke Program Diploma Dan Sijil (Portal Ambilan)", PORTAL, "ambilan"),
                  src("Program Yang Ditawarkan", SITE + "program-yang-ditawarkan/", "laman")],
        handoff: { feature: "cari-program", url: this.page("cari-program", raw),
          reason: L(lang, "Masukkan keputusan SPM anda untuk melihat program yang layak.", "Enter your SPM results to see the programmes you qualify for.") } };
    }
    var body = p.spm
      ? L(lang, "Syarat lepasan SPM untuk " + p.name + " (" + p.level + ", " + (p.duration || "-") + "): “" + p.spm + "”",
          "SPM-leaver requirements for " + p.name + " (" + p.level + ", " + (p.duration || "-") + "): “" + p.spm + "”")
      : L(lang, p.name + " (" + p.level + ") tiada laluan lepasan SPM; lihat syarat penuh di halaman program.",
          p.name + " (" + p.level + ") has no SPM-leaver route; see the full requirements on the programme page.");
    body += "\n" + L(lang, "Ditawarkan di " + p.offered + " institusi. Semak sama ada keputusan anda layak dalam Cari Program.",
      "Offered at " + p.offered + " institutions. Check whether your results qualify in Cari Program.");
    if (lang === "en" && p.spm) body += "\n" + BM_NOTE;
    return { answer: body, sources: [src(p.name, p.url, "program"), src("Portal Ambilan MyPOLYCC", PORTAL, "ambilan")],
      handoff: { feature: "cari-program", url: this.page("cari-program", p.name),
        reason: L(lang, "Semak kelayakan anda dengan keputusan SPM sebenar.", "Check your eligibility with your actual SPM results.") } };
  };

  function dist(a, b) {
    if (a.lat == null || b.lat == null) return 9e9;
    return Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));
  }
  function instLine(i, lang) {
    return ["• " + i.name, i.address, i.phone ? L(lang, "Tel: ", "Phone: ") + i.phone : "", i.website]
      .filter(Boolean).join(" | ");
  }

  H.near = function (t, lang, raw) {
    var want = /kolej komuniti|community college/.test(t) ? "kk" : /politeknik|polytechnic/.test(t) ? "politeknik" : null;
    var all = this.d.institutions, named = this.findInstitution(t), place = this.findPlace(t), ranked, label = null;
    var pool = all.filter(function (i) { return !want || i.type === want; });
    if (named && !place) ranked = [named];
    else if (place) {
      label = place[1];
      if (place[0] === "town") {
        var centre = all.filter(function (i) { return i.town === place[1]; })[0] || {};
        ranked = pool.slice().sort(function (a, b) {
          return ((a.town !== place[1]) - (b.town !== place[1])) || dist(a, centre) - dist(b, centre);
        });
      } else ranked = pool.filter(function (i) { return i.state === place[1]; });
    } else if (this.s) {
      var names = this.s.search(raw, { sources: ["institusi"], k: 5 }).map(function (h) { return h.title; });
      ranked = pool.filter(function (i) { return names.indexOf(i.name) >= 0; });
    } else ranked = [];
    ranked = ranked.slice(0, 5);
    if (!ranked.length) {
      return { answer: L(lang, "Sila nyatakan bandar atau negeri anda, contohnya 'kolej komuniti dekat Kuantan'.",
        "Please name your town or state, for example 'community college near Kuantan'."), weak: true,
        sources: [src("Kolej Komuniti (direktori)", SITE + "kolej-komuniti/", "laman"),
                  src("Politeknik Konvensional (direktori)", SITE + "politeknik-konvensional/", "laman")] };
    }
    var kind = { kk: L(lang, "Kolej komuniti", "Community colleges"), politeknik: L(lang, "Politeknik", "Polytechnics") }[want] ||
      L(lang, "Institusi", "Institutions");
    var head = named && !place ? L(lang, "Maklumat hubungan " + named.name + ":", "Contact details for " + named.name + ":")
      : label ? L(lang, kind + " paling hampir dengan " + label + ":", kind + " closest to " + label + ":")
      : L(lang, kind + " yang sepadan:", "Matching " + kind.toLowerCase() + ":");
    var lines = [head].concat(ranked.map(function (i) { return instLine(i, lang); }));
    if (!(named && !place)) lines.push(L(lang, "Kedudukan dikira mengikut bandar, bukan alamat tepat.", "Ranking is by town, not exact address."));
    var sources = ranked.filter(function (i) { return i.website; }).slice(0, 3).map(function (i) { return src(i.name, i.website, "institusi"); });
    return { answer: lines.join("\n"), sources: sources.length ? sources : [src("Kolej Komuniti", SITE + "kolej-komuniti/", "laman")],
      items: ranked };
  };

  H.contact = function (t, lang) {
    return { answer: L(lang,
      "Ibu Pejabat JPPKK: Galeria PjH Aras 4-7, Jalan P4W, Persiaran Perdana, Presint 4, 62100 Putrajaya.\nTel: +603 8891 9000 | Emel: ukk.jppkk@mohe.gov.my\nUntuk soalan kemasukan, portal ambilan memaparkan WhatsApp: https://wa.me/60388885625\nUntuk politeknik atau kolej komuniti tertentu, tanya contohnya 'nombor telefon POLISAS'.",
      "JPPKK headquarters: Galeria PjH Levels 4-7, Jalan P4W, Persiaran Perdana, Presint 4, 62100 Putrajaya.\nPhone: +603 8891 9000 | Email: ukk.jppkk@mohe.gov.my\nFor admission questions, the admissions portal lists WhatsApp: https://wa.me/60388885625\nFor one polytechnic or community college, ask e.g. 'phone number POLISAS'."),
      sources: [src("Laman utama POLYCC (footer)", SITE, "laman"), src("Portal Ambilan MyPOLYCC", PORTAL, "ambilan")] };
  };

  Engine.prototype.weak = function (lang, hits) {
    hits = hits || [];
    var out = { answer: L(lang,
      "Maaf, saya tidak menemui jawapan yang cukup kukuh dalam kandungan rasmi POLYCC untuk soalan ini. Anda boleh cuba ayat lain, atau chat dengan admin.",
      "Sorry, I could not find a strong enough answer in the official POLYCC content for this question. Try other words, or chat with an admin."),
      sources: hits.length ? hits.slice(0, 2).map(hitSource) : [src("Laman utama POLYCC", SITE, "laman")], weak: true,
      handoff: { feature: "admin", url: "#admin", reason: L(lang, "Padanan lemah: admin boleh bantu.", "Weak match: an admin can help.") } };
    if (hits.length) out.answer += "\n" + L(lang, "Paling hampir yang saya jumpa:", "The closest I found:") + "\n" +
      hits.slice(0, 2).map(function (h) { return "• " + h.title; }).join("\n");
    return out;
  };

  Engine.prototype.quoted = function (t, lang, hits, minCover) {
    var q = searchQuery(t), top = hits[0];
    if (!top || top.score < WEAK_SCORE || this.coverage(q, (top.text || top.snippet) + " " + top.title) < minCover) return null;
    var page = top.meta && top.meta.page;
    var where = top.title + (page ? L(lang, ", m/s " + page, ", p. " + page) : "");
    var lines = [];
    if (CAN.test(t) && DENY.test(top.snippet)) lines.push(L(lang, "Ringkasnya: tidak dibenarkan.", "In short: not allowed."));
    lines.push(L(lang, "Menurut " + where + ":", "According to " + where + ":"), "“" + top.snippet + "”");
    if (top.meta && top.meta.superseded_by) lines.push(L(lang, "Nota: dokumen ini ada edisi lebih baharu.", "Note: a newer edition of this document exists."));
    if (lang === "en" && isMalay(top.snippet)) lines.push(BM_NOTE);
    return { answer: lines.join("\n"), sources: hits.map(hitSource) };
  };

  H.rules = function (t, lang, raw) {
    var hits = this.s ? dedupe(this.s.search(searchQuery(t), { sources: ["dokumen", "laman"], k: 12 })) : [];
    var out = this.quoted(t, lang, hits, 0.25) || this.weak(lang, hits);
    out.handoff = { feature: "tanya-dokumen", url: this.page("tanya-dokumen", raw),
      reason: out.weak ? L(lang, "Cari terus dalam semua garis panduan.", "Search all guidelines directly.")
        : L(lang, "Baca petikan penuh dan dokumen berkaitan.", "Read the full passage and related documents.") };
    return out;
  };

  var NEWS_WORDS = new Set(("berita news aktiviti activity activities event events majlis terkini latest keratan " +
    "akhbar acara apa what ada any baru new politeknik polytechnic kolej komuniti polycc").split(" "));

  H.news = function (t, lang) {
    var topic = t.split(" ").filter(function (w) { return !NEWS_WORDS.has(w) && !STOPISH.has(w); });
    var hits = topic.length && this.s ? this.s.search(topic.join(" "), { sources: ["berita"], k: 3 })
      : this.d.news.slice(0, 3).map(function (n) { return { title: n.title, url: n.url, source: "berita", meta: { date: n.date } }; });
    if (!hits.length) return this.weak(lang);
    var lines = [topic.length ? L(lang, "Berita berkaitan '" + topic.join(" ") + "':", "News about '" + topic.join(" ") + "':")
      : L(lang, "Berita terkini POLYCC:", "Latest POLYCC news:")];
    hits.forEach(function (h) { lines.push("• " + ((h.meta.date || "").slice(0, 10) + " " + h.title).trim()); });
    lines.push(L(lang, "Kalendar 'Aktiviti POLYCC' di laman utama kosong; berita ini dari news.mypolycc.edu.my.",
      "The 'Aktiviti POLYCC' calendar on the homepage is empty; these come from news.mypolycc.edu.my."));
    if (lang === "en") lines.push(BM_NOTE);
    return { answer: lines.join("\n"), sources: hits.map(hitSource) };
  };

  H.stats = function (t, lang, raw) {
    return { answer: L(lang,
      "Soalan statistik dijawab dalam Statistik POLYCC, berdasarkan Buku Informasi POLYCC 2018-2025 dan portal ambilan. Setiap angka ada pautan ke muka surat sumbernya.",
      "Statistics questions are answered in Statistik POLYCC, from the Buku Informasi POLYCC 2018-2025 and the admissions portal. Every number links to its source page."),
      sources: [src("Data & Statistik POLYCC", SITE + "data-statistik/", "laman"), src("Portal Ambilan MyPOLYCC", PORTAL, "ambilan")],
      handoff: { feature: "statistik", url: this.page("statistik", raw),
        reason: L(lang, "Lihat jawapan dengan carta dan sumber.", "See the answer with a chart and its source.") } };
  };

  H.industry = function (t, lang, raw) {
    return { answer: L(lang,
      "Untuk kerjasama industri (latihan pelajar / WBL, upskill pekerja, R&D di CoT, rekrut graduan), Rakan Industri POLYCC mencadangkan politeknik dan kolej komuniti yang sesuai mengikut sektor dan negeri, dengan bukti kerjasama lepas dan draf emel.",
      "For industry collaboration (student training / WBL, staff upskilling, R&D at a CoT, graduate hiring), Rakan Industri POLYCC suggests suitable polytechnics and community colleges by sector and state, with past collaboration evidence and a draft email."),
      sources: [src("Industry Education Collaboration (IEC)", SITE + "industry-education-collaboration-iec/", "laman"),
                src("Centre of Technology (CoT)", SITE + "centre-of-technology-cot/", "laman")],
      handoff: { feature: "rakan-industri", url: this.page("rakan-industri", raw),
        reason: L(lang, "Cari rakan dan institusi yang sepadan.", "Find matching partners and institutions.") } };
  };

  // Micro-C questions: answered from the portal FAQ copied into data.microc by tools/microc_extract.mjs.
  H.microc = function (t, lang) {
    // topic words say nothing about which FAQ fits; English words map to the BM words the FAQ uses
    var TOPIC = /^(micro|microc|mikro|credentials?|kredensial|microcredentials?|kolej|komuniti)$/, EN = { kursus: "program",
      apply: "mohon", application: "mohon",
      fee: "yuran", fees: "yuran", cost: "yuran", eligible: "layak", qualify: "layak", recognised: "pengiktirafan",
      recognized: "pengiktirafan", accredited: "pengiktirafan", certificate: "pensijilan", after: "selepas", class: "kelas",
      classes: "kelas", benefits: "kelebihan", programmes: "program", courses: "program", why: "kenapa", how: "bagaimanakah",
      who: "siapakah", join: "layak" };
    var words = function (s) { return fold(s).split(/[^a-z0-9]+/).map(function (w) { return EN[w] || w; })
      .filter(function (w) { return w.length > 3 && !STOPISH.has(w) && !TOPIC.test(w); }); };
    var same = function (a, b) { return a === b || (a.length >= 4 && b.length >= 4 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)); };
    var mc = this.d.microc, asked = words(t), best = mc.faq[0], bestN = 0;
    mc.faq.forEach(function (f) {
      var n = words(f.q).filter(function (w) { return asked.some(function (a) { return same(a, w); }); }).length;
      if (n > bestN) { best = f; bestN = n; }
    });
    var count = mc.courses.length;
    return { answer: L(lang,
      best.a + "\nKolej Komuniti menawarkan " + count + " kursus Micro-C, RM" + mc.fee + " setiap pakej. Guna Kursus Pendek untuk cari kursus yang sesuai dengan minat dan negeri anda.",
      BM_NOTE + "\nFrom the Micro-C FAQ:\n" + best.a + "\nCommunity colleges offer " + count + " Micro-C courses at RM" + mc.fee +
        " per package. Use Kursus Pendek to find one that fits your interest and state."),
      sources: [src("Soalan Lazim Micro-C", mc.source, "laman"), src("Senarai kursus Micro-C", mc.portal + "courses.asp", "laman")],
      handoff: { feature: "kursus-pendek", url: this.page("kursus-pendek"),
        reason: L(lang, "Cari kursus Micro-C ikut minat, bajet dan negeri.", "Find a Micro-C course by interest, budget and state.") } };
  };

  H.general = function (t, lang) {
    var hits = this.s ? dedupe(this.s.search(searchQuery(t), { k: 12 })) : [];
    return this.quoted(t, lang, hits, 0.4) || this.weak(lang, hits);
  };

  var SUGGEST = {
    ms: { intake: ["Apa yang masih dibuka sekarang?", "Bila pendaftaran pelajar baharu?"],
          eligibility: ["Kolej komuniti dekat Kuantan", "Berapa yuran diploma?"],
          near: ["Politeknik di Johor", "Bila pendaftaran Sesi II 2026/2027?"],
          rules: ["Peraturan pakaian pelajar", "Chat dengan admin"],
          microc: ["Siapa layak mohon Micro-C?", "Bagaimana cara memohon Micro-C?"],
          news: ["Bila pendaftaran Sesi II 2026/2027?", "Hubungi JPPKK"],
          "default": ["Bila pendaftaran Sesi II 2026/2027?", "Boleh saya masuk Diploma Kejuruteraan Awam dengan SPM saya?",
                      "Kolej komuniti dekat Kuantan", "Pelajar boleh merokok di kampus?", "Berita terkini"] },
    en: { intake: ["What is still open now?", "When is new student registration?"],
          eligibility: ["Community college near Kuantan", "How much is the diploma fee?"],
          near: ["Polytechnic in Johor", "When is Sesi II 2026/2027 registration?"],
          rules: ["Student dress code", "Chat dengan admin"],
          microc: ["Who can apply for Micro-C?", "How do I apply for Micro-C?"],
          news: ["When is Sesi II 2026/2027 registration?", "Contact JPPKK"],
          "default": ["When is Sesi II 2026/2027 registration?", "Can I enter Diploma Kejuruteraan Awam with my SPM?",
                      "Community college near Kuantan", "Can students smoke on campus?", "Latest news"] }
  };

  Engine.prototype.answerSync = function (message, lang, history) {
    lang = lang === "en" ? "en" : "ms";
    var t = this.normalise(message), intent = this.classify(t);
    // the spelling fixer can rewrite "microc", so also check the message as typed
    if (intent !== "human_admin" && intent !== "microc" && this.d.microc && MICROC.test(fold(message))) intent = "microc";
    // a short follow-up ("dekat Ipoh?") borrows the subject of the previous question
    if ((intent === "general" || intent === "near") && t.split(" ").length <= 3 && history && history.length) {
      var prev = history.slice().reverse().filter(function (h) { return (h.role || "user") === "user" && h.text; })[0];
      if (prev) {
        var t2 = this.normalise(prev.text) + " " + t, i2 = this.classify(t2);
        if (i2 !== "general") { t = t2; intent = i2; }
      }
    }
    var out = H[intent].call(this, t, lang, message);
    out.sources = (out.sources || []).filter(function (s) { return s.url; }).slice(0, 3);
    var sg = SUGGEST[lang];
    out.suggestions = sg[intent] || sg["default"].slice(0, 3);
    if (out.weak && out.suggestions.indexOf("Chat dengan admin") < 0) out.suggestions = out.suggestions.slice(0, 2).concat(["Chat dengan admin"]);
    out.intent = intent;
    out.lang = lang;
    out.normalised = t;
    return out;
  };
  Engine.prototype.answer = function (message, lang, history) {
    return Promise.resolve(this.answerSync(message, lang, history));
  };

  var loading = null;
  window.PembantuEngine = {
    samples: SUGGEST,
    demo: ["Bila pendaftaran Sesi II 2026/2027?", "Boleh saya masuk Diploma Kejuruteraan Awam dengan SPM saya?",
           "Pelajar boleh merokok di kampus?"],
    siteBase: siteBase,
    load: function () {
      if (!loading) {
        var data = fetch(HERE + "data/assistant.json").then(function (r) {
          if (!r.ok) throw new Error("assistant data " + r.status);
          return r.json();
        });
        var search = window.POLYCCSearch ? window.POLYCCSearch.load().catch(function (e) {
          console.warn("Pembantu: search index unavailable", e); return null;
        }) : Promise.resolve(null);
        loading = Promise.all([data, search]).then(function (r) { return new Engine(r[0], r[1]); });
        loading.catch(function () { loading = null; });
      }
      return loading;
    }
  };
})();
