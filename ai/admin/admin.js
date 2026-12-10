/* Admin Enquiry Copilot (POLYCC AI). Static rules, runs in the browser; demo data only.
   Sorts each enquiry (type, priority), routes it to the unit that owns the topic, flags website fixes,
   and keeps a manual queue for enquiries it is unsure about plus questions Pembantu Maya could not answer.
   Pembantu Maya writes those to localStorage "polycc-admin-queue" (see ai/pembantu/launcher.js).
   Mount: <section id="adm-root">. ?demo=1 plays a demo. */
(function () {
  "use strict";
  var root = document.getElementById("adm-root");
  if (!root) return;

  var LIVE_KEY = "polycc-admin-queue", STATE_KEY = "polycc-admin-state-v1";

  // Unit map: the JPPKK divisions listed on the POLYCC site. Keywords are examples for the demo.
  var UNITS = [
    { id: "ambilan", n: "Bahagian Ambilan dan Pembangunan Pelajar", k: ["ambilan", "kemasukan", "permohonan", "mohon", "memohon", "tawaran",
      "upu", "daftar", "pendaftaran", "syarat kelayakan", "layak", "asrama", "hostel", "konvokesyen", "convocation", "admission",
      "apply", "intake", "hal ehwal pelajar", "kelab", "rayuan"] },
    { id: "exam", n: "Bahagian Peperiksaan dan Penilaian", k: ["peperiksaan", "keputusan", "transkrip", "gred", "pngk", "ngps",
      "exam", "result", "transcript", "sijil tamat", "skrol", "ulang kertas", "semak keputusan"] },
    { id: "kurikulum", n: "Bahagian Kurikulum", k: ["kurikulum", "silibus", "syllabus", "modul", "kredit", "struktur program", "curriculum"] },
    { id: "industri", n: "Bahagian Kolaborasi Industri dan Komuniti", k: ["latihan industri", "internship", "syarikat", "kerjasama",
      "mou", "industri", "penempatan", "placement", "komuniti"] },
    { id: "kompetensi", n: "Bahagian Kompetensi dan Peningkatan Kerjaya", k: ["pensyarah", "staf", "kakitangan", "kenaikan pangkat",
      "cuti belajar", "kompetensi", "latihan staf", "lecturer", "staff", "promotion"] },
    { id: "digital", n: "Bahagian Instruktional dan Pembelajaran Digital", k: ["cidos", "e-learning", "elearning", "pembelajaran dalam talian",
      "mooc", "kelas dalam talian", "online class", "lms"] },
    { id: "ict", n: "Pasukan Petugas ICT", k: ["laman web", "website", "pautan", "link", "404", "error", "ralat", "tidak boleh dibuka",
      "tak boleh buka", "log masuk", "login", "kata laluan", "password", "portal", "emel rasmi", "wifi", "paparan", "broken"] },
    { id: "kom", n: "Unit Komunikasi dan Hubungan Korporat", k: ["aduan", "complaint", "media", "berita", "kenyataan", "lawatan",
      "acara", "majlis", "sumbangan", "layanan", "kaunter", "press"] },
    { id: "governan", n: "Bahagian Governan dan Kecemerlangan", k: ["kualiti", "audit", "akreditasi", "mqa", "piagam pelanggan", "iso", "accreditation"] },
    { id: "penyelidikan", n: "Pusat Penyelidikan dan Inovasi", k: ["penyelidikan", "geran", "inovasi", "paten", "research", "grant", "pertandingan inovasi"] }
  ];
  var UM = {}; UNITS.forEach(function (u) { UM[u.id] = u; });
  var MANUAL = "manual";

  var WEB = ["laman web", "website", "pautan", "link", "404", "tidak boleh dibuka", "tak boleh buka", "broken", "paparan", "tidak dikemas kini", "maklumat lama"];
  var URGENT = ["segera", "urgent", "tarikh tutup", "esok", "hari ini", "tidak boleh", "tak boleh", "gagal", "rosak", "404", "error", "ralat", "deadline"];
  var COMPLAINT = ["aduan", "complaint", "tidak puas hati", "kecewa", "teruk"];
  var REQUEST = ["ingin menawarkan", "ingin memohon", "mohon kerjasama", "minta", "request", "tolong kemas kini"];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function norm(s) { return " " + String(s || "").toLowerCase().replace(/[^a-z0-9À-ɏ-]+/g, " ").trim() + " "; }
  function found(t, list) { return list.filter(function (k) { return t.indexOf(" " + norm(k).trim() + " ") >= 0; }); }
  function $(id) { return document.getElementById(id); }

  // Sort one enquiry: score every unit by keyword hits, then decide type, priority and confidence.
  function classify(q) {
    var t = norm(q), scores = UNITS.map(function (u) { var h = found(t, u.k); return { u: u, h: h, s: h.reduce(function (a, k) { return a + (k.indexOf(" ") > 0 ? 2 : 1); }, 0) }; })
      .sort(function (a, b) { return b.s - a.s; });
    var top = scores[0], second = scores[1], web = found(t, WEB).length > 0;
    var conf = top.s === 0 ? "tiada" : (top.s >= 2 && top.s > second.s) ? "tinggi" : top.s > second.s ? "sederhana" : "rendah";
    var type = found(t, COMPLAINT).length ? "Aduan" : web ? "Isu laman web" : found(t, REQUEST).length ? "Permintaan" : "Soalan";
    return {
      unit: conf === "tinggi" || conf === "sederhana" ? top.u.id : MANUAL,
      suggest: top.s ? top.u.id : "",
      alt: second.s ? second.u.id : "",
      why: top.h, conf: conf, type: type, web: web,
      pri: found(t, URGENT).length ? "Tinggi" : "Biasa"
    };
  }

  var SEED = [
    ["Bila tarikh tutup permohonan ambilan Jun 2027 untuk lepasan SPM?", "Emel", 40],
    ["Pautan borang rayuan di halaman Kemasukan tidak boleh dibuka, keluar error 404.", "Borang hubungi", 95],
    ["Saya nak semak keputusan peperiksaan semester lepas tapi transkrip belum keluar.", "Emel", 130],
    ["Syarikat kami ingin menawarkan tempat latihan industri kepada 10 pelajar kejuruteraan elektrik.", "Borang hubungi", 210],
    ["Bagaimana pensyarah memohon cuti belajar untuk sarjana?", "Emel", 300],
    ["Saya ingin buat aduan tentang layanan kaunter di politeknik semalam.", "Borang hubungi", 380],
    ["Pelajar tidak boleh log masuk CIDOS sejak semalam, kelas dalam talian esok.", "Emel", 25],
    ["Ada geran penyelidikan untuk pensyarah kolej komuniti tahun ini?", "Emel", 520],
    ["Adakah ada kursus pendek kimpalan pada hujung minggu di Johor?", "Borang hubungi", 610],
    ["Berapa yuran asrama di Politeknik Ungku Omar?", "Pembantu Maya", 70, "weak"],
    ["Boleh tak bawa kereta sendiri semasa semester 1?", "Pembantu Maya", 160, "weak"],
    ["Is there a dress code for the convocation ceremony?", "Pembantu Maya", 260, "admin"]
  ];
  var SAMPLES = ["Pautan borang permohonan di laman web tidak boleh dibuka, tolong segera baiki.",
    "Bila keputusan peperiksaan akhir semester akan keluar?",
    "Bolehkah saya bawa haiwan peliharaan ke asrama?"];

  function make(q, src, minsAgo, chat) {
    var c = classify(q), fromChat = !!chat;
    return { id: "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), q: q, src: src,
      at: Date.now() - (minsAgo || 0) * 60000, c: c, chat: chat || "",
      unit: fromChat ? MANUAL : c.unit, web: c.web || fromChat, status: "baru" };
  }
  function seed() { return SEED.map(function (s) { return make(s[0], s[1], s[2], s[3]); }); }

  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(STATE_KEY) || "null"); } catch (e) { S = null; }
    if (!S || !S.items) S = { items: seed(), live: [] };
    pullLive();
  }
  function save() { try { localStorage.setItem(STATE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }

  // Questions Pembantu Maya could not answer, or where the visitor asked for an admin.
  function pullLive() {
    var live = [];
    try { live = JSON.parse(localStorage.getItem(LIVE_KEY) || "[]"); } catch (e) { live = []; }
    var added = 0;
    live.forEach(function (x) {
      if (!x || !x.id || S.live.indexOf(x.id) >= 0) return;
      S.live.push(x.id);
      var it = make(x.q, "Pembantu Maya", 0, x.reason === "admin" ? "admin" : "weak");
      it.at = x.at || Date.now(); it.fresh = true; it.page = x.page || "";
      S.items.unshift(it); added++;
    });
    if (added) save();
    return added;
  }

  function ago(ts) {
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    return m < 1 ? "baru sahaja" : m < 60 ? m + " minit lalu" : m < 1440 ? Math.round(m / 60) + " jam lalu" : Math.round(m / 1440) + " hari lalu";
  }
  var CONF = { tinggi: "Keyakinan tinggi", sederhana: "Keyakinan sederhana", rendah: "Keyakinan rendah", tiada: "Tiada padanan" };
  var CHAT = { weak: "Pembantu tidak dapat menjawab", admin: "Pelawat minta admin" };

  function unitOptions(sel, withManual) {
    return (withManual ? '<option value="manual"' + (sel === MANUAL ? " selected" : "") + ">Baris gilir manual</option>" : '<option value="">Pilih unit…</option>') +
      UNITS.map(function (u) { return '<option value="' + u.id + '"' + (u.id === sel ? " selected" : "") + ">" + esc(u.n) + "</option>"; }).join("");
  }
  function chips(it) {
    var c = it.c, out = '<span class="adm-chip">' + esc(c.type) + "</span>";
    if (c.pri === "Tinggi") out += '<span class="adm-chip adm-chip--hot">Keutamaan tinggi</span>';
    if (it.web) out += '<span class="adm-chip adm-chip--web">🛠 Perlu kemas kini laman</span>';
    if (it.chat) out += '<span class="adm-chip adm-chip--chat">💬 ' + esc(CHAT[it.chat]) + "</span>";
    if (it.fresh) out += '<span class="adm-chip adm-chip--new">Baharu</span>';
    return out;
  }

  function renderStats() {
    var open = S.items.filter(function (i) { return i.status !== "selesai"; });
    var n = [
      [S.items.length, "pertanyaan diterima"],
      [S.items.filter(function (i) { return i.unit !== MANUAL; }).length, "disusun ke unit"],
      [open.filter(function (i) { return i.unit === MANUAL; }).length, "dalam baris gilir manual"],
      [open.filter(function (i) { return i.web; }).length, "perlu kemas kini laman"]
    ];
    $("adm-stats").innerHTML = n.map(function (x) { return "<div><b>" + x[0] + "</b><span>" + x[1] + "</span></div>"; }).join("");
    var mq = open.filter(function (i) { return i.unit === MANUAL; }).length;
    $("adm-qcount").textContent = mq ? "(" + mq + ")" : "";
  }

  function renderQueue() {
    var list = S.items.filter(function (i) { return i.unit === MANUAL && i.status !== "selesai"; });
    $("adm-queue").innerHTML = list.length ? list.map(function (it) {
      var sug = it.c.suggest;
      return '<article class="adm-item" data-id="' + it.id + '">' +
        '<p class="adm-q">' + esc(it.q) + "</p>" +
        '<p class="adm-meta">' + esc(it.src) + " · " + ago(it.at) + (it.page ? " · dari " + esc(it.page) : "") + "</p>" +
        '<div class="adm-chips">' + chips(it) + "</div>" +
        '<p class="adm-sug">' + (sug ? "Cadangan copilot: <b>" + esc(UM[sug].n) + "</b> <small>(" + CONF[it.c.conf].toLowerCase() + ")</small>"
          : "Copilot tidak pasti unit mana. Sila pilih sendiri.") + "</p>" +
        '<div class="adm-row"><label><span class="adm-sr">Hantar ke unit</span><select data-act="pick">' + unitOptions(sug, false) + "</select></label>" +
        '<label class="adm-check"><input type="checkbox" data-act="web"' + (it.web ? " checked" : "") + "> Minta unit tambah jawapan ke laman web</label>" +
        '<button type="button" class="adm-btn" data-act="send">Hantar</button>' +
        '<button type="button" class="adm-btn adm-btn--ghost" data-act="done">Tutup tanpa hantar</button></div>' +
        "</article>";
    }).join("") : '<p class="adm-empty">Tiada pertanyaan menunggu. Bagus!</p>';
  }

  function renderInbox() {
    var f = $("adm-filter").value;
    var list = S.items.filter(function (i) { return i.unit !== MANUAL && (!f || i.unit === f); })
      .sort(function (a, b) { return (a.status === "selesai") - (b.status === "selesai") || (b.c.pri === "Tinggi") - (a.c.pri === "Tinggi") || b.at - a.at; });
    $("adm-inbox").innerHTML = list.length ? list.map(function (it) {
      var done = it.status === "selesai";
      return '<article class="adm-item' + (done ? " adm-item--done" : "") + '" data-id="' + it.id + '">' +
        '<p class="adm-q">' + esc(it.q) + "</p>" +
        '<p class="adm-meta">' + esc(it.src) + " · " + ago(it.at) + (it.c.why.length ? " · dikenal pasti melalui: " + it.c.why.map(function (w) { return "“" + esc(w) + "”"; }).join(", ") : "") + "</p>" +
        '<div class="adm-chips">' + chips(it) + (done ? '<span class="adm-chip adm-chip--ok">✓ Selesai</span>' : "") + "</div>" +
        '<div class="adm-row"><label><span class="adm-sr">Unit</span><select data-act="move"' + (done ? " disabled" : "") + ">" + unitOptions(it.unit, true) + "</select></label>" +
        (done ? '<button type="button" class="adm-btn adm-btn--ghost" data-act="reopen">Buka semula</button>'
          : '<button type="button" class="adm-btn adm-btn--ghost" data-act="done">Tandakan selesai</button>') + "</div>" +
        "</article>";
    }).join("") : '<p class="adm-empty">Tiada pertanyaan untuk unit ini.</p>';
  }

  function renderAll() { renderStats(); renderQueue(); renderInbox(); }
  function find(id) { for (var i = 0; i < S.items.length; i++) if (S.items[i].id === id) return S.items[i]; return null; }
  function say(msg) { $("adm-live").textContent = msg; }

  // Panel 1: sort a new enquiry and show the copilot's decision before sending it.
  var pending = null;
  function sortNew() {
    var q = $("adm-text").value.trim();
    if (!q) { $("adm-text").focus(); return; }
    pending = make(q, "Ditaip oleh admin", 0);
    var c = pending.c, sure = c.unit !== MANUAL;
    $("adm-result").innerHTML = '<div class="adm-res' + (sure ? "" : " adm-res--manual") + '">' +
      '<p class="adm-res-h">' + (sure ? "Dihantar ke" : "Tidak pasti, jadi masuk ke") + "</p>" +
      '<p class="adm-res-unit">' + esc(sure ? UM[c.unit].n : "Baris gilir manual") + "</p>" +
      '<div class="adm-chips">' + chips(pending) + '<span class="adm-chip">' + esc(CONF[c.conf]) + "</span></div>" +
      '<p class="adm-meta">' + (c.why.length ? "Sebab: perkataan " + c.why.map(function (w) { return "“" + esc(w) + "”"; }).join(", ") + "." : "Sebab: tiada perkataan yang sepadan dengan mana-mana unit.") +
      (c.web ? " Ada tanda masalah laman web, jadi unit diminta membaiki laman." : "") + "</p>" +
      '<div class="adm-row"><button type="button" class="adm-btn" id="adm-confirm">' + (sure ? "Hantar ke unit" : "Masukkan ke baris gilir") + "</button>" +
      '<button type="button" class="adm-btn adm-btn--ghost" id="adm-cancel">Batal</button></div></div>';
    $("adm-confirm").onclick = function () {
      S.items.unshift(pending); pending = null; save(); renderAll();
      $("adm-result").innerHTML = ""; $("adm-text").value = "";
      say("Pertanyaan disimpan.");
    };
    $("adm-cancel").onclick = function () { pending = null; $("adm-result").innerHTML = ""; };
  }

  function onClick(e) {
    var b = e.target.closest("[data-act]"); if (!b || b.tagName === "SELECT" || b.type === "checkbox") return;
    var card = b.closest("[data-id]"), it = card && find(card.getAttribute("data-id")); if (!it) return;
    var act = b.getAttribute("data-act");
    if (act === "send") {
      var u = card.querySelector('[data-act="pick"]').value;
      if (!u) { card.querySelector('[data-act="pick"]').focus(); say("Pilih unit dahulu."); return; }
      it.unit = u; it.web = card.querySelector('[data-act="web"]').checked; it.fresh = false;
      say("Dihantar ke " + UM[u].n + ".");
    } else if (act === "done") { it.status = "selesai"; it.fresh = false; say("Ditandakan selesai."); }
    else if (act === "reopen") { it.status = "baru"; }
    save(); renderAll();
  }
  function onChange(e) {
    var s = e.target; if (s.getAttribute("data-act") !== "move") return;
    var it = find(s.closest("[data-id]").getAttribute("data-id")); if (!it) return;
    it.unit = s.value; save(); renderAll();
    say(s.value === MANUAL ? "Dipindahkan ke baris gilir manual." : "Dipindahkan ke " + UM[s.value].n + ".");
  }

  function demo() {
    var t = $("adm-text"), s = SAMPLES[0], i = 0;
    $("adm-sort").scrollIntoView({ behavior: "smooth", block: "start" });
    t.value = "";
    var tm = setInterval(function () {
      t.value = s.slice(0, ++i);
      if (i >= s.length) { clearInterval(tm); setTimeout(sortNew, 300); }
    }, 18);
  }

  function mount() {
    load();
    $("adm-filter").innerHTML = '<option value="">Semua unit</option>' + UNITS.map(function (u) { return '<option value="' + u.id + '">' + esc(u.n) + "</option>"; }).join("");
    $("adm-samples").innerHTML = SAMPLES.map(function (s) { return '<button type="button" class="adm-sample">' + esc(s) + "</button>"; }).join("");
    $("adm-samples").onclick = function (e) { var b = e.target.closest(".adm-sample"); if (b) { $("adm-text").value = b.textContent; sortNew(); } };
    $("adm-go").onclick = sortNew;
    $("adm-text").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sortNew(); } });
    $("adm-filter").onchange = renderInbox;
    $("adm-demo").onclick = demo;
    $("adm-reset").onclick = function () { S = { items: seed(), live: [] }; try { localStorage.removeItem(LIVE_KEY); } catch (e) {} save(); renderAll(); say("Data demo diset semula."); };
    root.addEventListener("click", onClick);
    root.addEventListener("change", onChange);
    function refresh() { if (pullLive()) { renderAll(); say("Soalan baharu daripada Pembantu Maya masuk ke baris gilir manual."); } }
    window.addEventListener("storage", function (e) { if (e.key === LIVE_KEY) refresh(); });
    window.addEventListener("polycc-admin-queue", refresh);
    renderAll();
    if (/[?&]demo=1/.test(location.search)) setTimeout(demo, 400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
