/* Rakan Industri POLYCC UI. Logic is in engine.js (static, in the browser). ?q=... prefills, ?demo=1 plays a demo. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var root = $("ri");
  if (!root) return;
  var E = null, S = { lang: "ms", res: null, q: null, dirN: 20 };
  var L = {
    proto: ["Prototaip · data diekstrak automatik daripada berita POLYCC", "Prototype · data extracted automatically from POLYCC news"],
    title: ["Rakan Industri POLYCC", "POLYCC Industry Partners"],
    lead: ["Syarikat anda mahu melatih pelajar, menaik taraf pekerja, membuat R&D atau merekrut graduan? Pilih sektor, negeri dan keperluan anda. Kami cadangkan politeknik dan kolej komuniti yang sesuai, berserta bukti kerjasama sedia ada dan draf e-mel pertanyaan.",
      "Does your company want to train students, upskill staff, run R&D or recruit graduates? Pick your sector, state and need. We suggest the polytechnics and community colleges that fit, with evidence of existing collaboration and a draft enquiry e-mail."],
    demo: ["▶ Main demo", "▶ Play demo"], demoRun: ["Demo sedang berjalan…", "Demo running…"], samples: ["Contoh:", "Samples:"],
    note: ["Nota: senarai rakan diekstrak secara automatik (peraturan, tanpa AI) daripada berita di news.mypolycc.edu.my dan jadual IOC/CoT dalam Buku Informasi POLYCC 2025. Ia mungkin tidak lengkap atau tersalah baca nama. Sahkan dengan institusi sebelum bertindak.",
      "Note: the partner list is extracted automatically (rules, no AI) from news posts on news.mypolycc.edu.my and the IOC/CoT tables in Buku Informasi POLYCC 2025. It may be incomplete or misread a name. Confirm with the institution before acting."],
    s1: ["Saya syarikat", "I'm a company"], s2: ["Direktori rakan industri", "Industry partner directory"],
    sector: ["Sektor", "Sector"], state: ["Negeri syarikat", "Company state"], need: ["Keperluan", "Need"],
    go: ["Cari institusi yang sesuai", "Find matching institutions"], search: ["Cari", "Search"],
    qph: ["Cari syarikat, cth: Micron, hotel, logistik", "Search companies, e.g. Micron, hotel, logistics"],
    instState: ["Negeri institusi", "Institution state"], type: ["Jenis", "Type"], year: ["Tahun", "Year"],
    all: ["Semua", "All"], pick: ["— pilih —", "— choose —"],
    topInst: ["Institusi paling aktif berkolaborasi", "Most active institutions in collaboration"],
    topSec: ["Sektor rakan terbanyak", "Top partner sectors"],
    stPartners: ["rakan industri dikenal pasti", "industry partners found"],
    stNews: ["daripada berita", "from news posts"],
    stLinks: ["rekod kerjasama (rakan × institusi)", "collaboration records (partner × institution)"],
    stAgree: ["rekod MoU / MoA / LOI", "MoU / MoA / LOI records"], stMou: ["MoU", "MoU"],
    stIoc: ["rekod Industry on Campus", "Industry on Campus records"], stCot: ["Centre of Technology (CoT)", "Centres of Technology (CoT)"],
    stPosts: ["berita dibaca", "news posts read"],
    sum: ["{n} institusi sepadan. Disusun mengikut skor peraturan; sebab ditunjukkan pada setiap kad.", "{n} matching institutions. Ranked by a rule score; each card shows why."],
    none: ["Tiada institusi dengan bukti untuk sektor ini. Cuba sektor lain atau lihat direktori.", "No institution has evidence for this sector. Try another sector or browse the directory."],
    needPick: ["Pilih sektor dahulu.", "Pick a sector first."],
    ev: ["Bukti dan hubungi", "Evidence and contact"], mail: ["Draf e-mel pertanyaan", "Draft enquiry e-mail"],
    copy: ["Salin e-mel", "Copy e-mail"], copied: ["Disalin ✓", "Copied ✓"], openMail: ["Buka dalam aplikasi e-mel", "Open in e-mail app"],
    contact: ["Hubungi", "Contact"], phone: ["Telefon", "Phone"], web: ["Laman web", "Website"], addr: ["Alamat", "Address"],
    noEmail: ["E-mel: tiada dalam data; guna laman web atau telefon", "E-mail: not in the data; use the website or phone"],
    evNone: ["Tiada berita kerjasama dalam sektor ini; padanan berdasarkan program/CoT.", "No collaboration news in this sector; match is based on programmes/CoT."],
    progs: ["Program berkaitan", "Related programmes"], cot: ["Centre of Technology", "Centre of Technology"],
    more: ["Tunjuk lagi", "Show more"], count: ["{n} rakan ditemui", "{n} partners found"],
    inst: ["Institusi", "Institutions"], posts: ["Bukti", "Evidence"], checked: ["nama disemak", "name checked"],
    srcNote: ["Sumber: {posts} berita news.mypolycc.edu.my ({d0} hingga {d1}) dan Buku Informasi POLYCC 2025 (jadual CoT ms. 54–60, IOC ms. 63–77). Dibina 2026-12-09.",
      "Sources: {posts} news posts on news.mypolycc.edu.my ({d0} to {d1}) and Buku Informasi POLYCC 2025 (CoT table pp. 54–60, IOC pp. 63–77). Built 2026-12-09."],
    km: ["km", "km"], score: ["Skor", "Score"]
  };
  var SAMPLES = [
    { ms: "Semikonduktor · Pulau Pinang · latih pelajar", en: "Semiconductor · Penang · train students", q: { sector: "ee", state: "Pulau Pinang", need: "wbl" } },
    { ms: "Hotel · Kedah · latih pelajar", en: "Hotel · Kedah · train students", q: { sector: "hosp", state: "Kedah", need: "wbl" } },
    { ms: "Automotif · Perak · R&D", en: "Automotive · Perak · R&D", q: { sector: "auto", state: "Perak", need: "rnd" } },
    { ms: "Logistik · Selangor · upskill pekerja", en: "Logistics · Selangor · upskill staff", q: { sector: "biz", state: "Selangor", need: "upskill" } },
    { ms: "Makanan · Pahang · R&D", en: "Food · Pahang · R&D", q: { sector: "agro", state: "Pahang", need: "rnd" } }
  ];
  function tr(k, v) { var s = (L[k] || [k, k])[S.lang === "en" ? 1 : 0]; if (v) Object.keys(v).forEach(function (x) { s = s.replace("{" + x + "}", v[x]); }); return s; }
  function t2(o) { return o ? (S.lang === "en" ? o.en : o.ms) : ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? u : "#"; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function opt(v, label, sel) { return '<option value="' + esc(v) + '"' + (sel ? " selected" : "") + ">" + esc(label) + "</option>"; }

  function applyLang() {
    root.setAttribute("lang", S.lang);
    root.querySelectorAll("[data-i]").forEach(function (el) { el.textContent = tr(el.getAttribute("data-i")); });
    root.querySelectorAll("[data-i-ph]").forEach(function (el) { el.placeholder = tr(el.getAttribute("data-i-ph")); });
    root.querySelectorAll(".ri-lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === S.lang)); });
    if (!E) return;
    fillSelects(); renderStats(); renderSide(); renderSamples();
    if (S.res) renderResults(); renderDir();
  }

  function fillSelects() {
    var keep = function (id) { return $(id).value; };
    var sv = keep("ri-sector"), st = keep("ri-state"), nd = keep("ri-need");
    var secs = E.meta.sectors.filter(function (s) { return s.id !== "other"; });
    $("ri-sector").innerHTML = opt("", tr("pick")) + secs.map(function (s) { return opt(s.id, t2(s), s.id === sv); }).join("");
    $("ri-state").innerHTML = opt("", tr("pick")) + E.states.map(function (s) { return opt(s, s, s === st); }).join("");
    $("ri-need").innerHTML = E.needs.map(function (n) { return opt(n.id, t2(n), n.id === nd); }).join("");
    var fs = keep("ri-f-sector"), fst = keep("ri-f-state"), ft = keep("ri-f-type"), fy = keep("ri-f-year");
    $("ri-f-sector").innerHTML = opt("", tr("all")) + E.meta.sectors.map(function (s) { return opt(s.id, t2(s), s.id === fs); }).join("");
    $("ri-f-state").innerHTML = opt("", tr("all")) + E.states.map(function (s) { return opt(s, s, s === fst); }).join("");
    $("ri-f-type").innerHTML = opt("", tr("all")) + E.meta.types.map(function (t) { return opt(t.id, t2(t), t.id === ft); }).join("");
    var years = []; E.links.forEach(function (l) { if (years.indexOf(l.year) < 0) years.push(l.year); }); years.sort().reverse();
    $("ri-f-year").innerHTML = opt("", tr("all")) + years.map(function (y) { return opt(y, y, y === fy); }).join("");
  }

  function renderSamples() {
    var box = $("ri-samples");
    box.querySelectorAll(".ri-sample").forEach(function (b) { b.remove(); });
    SAMPLES.forEach(function (s) {
      var b = document.createElement("button"); b.type = "button"; b.className = "ri-sample"; b.textContent = t2(s);
      b.onclick = function () { setQuery(s.q); run(); };
      box.appendChild(b);
    });
  }

  function renderStats() {
    var st = E.stats();
    var cells = [[st.partners, tr("stPartners") + " (" + st.partners_news + " " + tr("stNews") + ")"], [st.links, tr("stLinks")],
      [st.agreements, tr("stAgree") + " · " + st.mou + " " + tr("stMou")], [st.ioc, tr("stIoc")], [st.cot, tr("stCot")], [st.posts, tr("stPosts")]];
    $("ri-stats").innerHTML = cells.map(function (c, k) {
      return '<div class="ri-stat" style="animation-delay:' + k * 60 + 'ms"><b data-n="' + c[0] + '">' + c[0] + "</b><span>" + esc(c[1]) + "</span></div>";
    }).join("");
  }

  function renderSide() {
    var st = E.stats(), max = st.top.length ? st.top[0].n : 1, smax = st.sectors.length ? st.sectors[0].n : 1;
    $("ri-bars").innerHTML = st.top.map(function (t) {
      return '<li><span title="' + esc(t.inst.name) + '">' + esc(t.inst.short ? t.inst.short + " · " + t.inst.name : t.inst.name) + "</span><b>" + t.n +
        '</b><span class="bar"><i data-w="' + (100 * t.n / max).toFixed(0) + '"></i></span></li>';
    }).join("");
    $("ri-secbars").innerHTML = st.sectors.slice(0, 6).map(function (s) {
      return "<li><span>" + esc(t2(s.sector)) + "</span><b>" + s.n + '</b><span class="bar"><i data-w="' + (100 * s.n / smax).toFixed(0) + '"></i></span></li>';
    }).join("");
    requestAnimationFrame(function () { root.querySelectorAll(".ri-bars i[data-w]").forEach(function (i) { i.style.width = i.dataset.w + "%"; }); });
    $("ri-src").textContent = tr("srcNote", { posts: st.posts, d0: st.dates[0], d1: st.dates[1] });
  }

  function setQuery(q) {
    if (q.sector) $("ri-sector").value = q.sector;
    if (q.state) $("ri-state").value = q.state;
    if (q.need) $("ri-need").value = q.need;
  }
  function query() { return { sector: $("ri-sector").value, state: $("ri-state").value, need: $("ri-need").value }; }

  function run() {
    var q = query();
    if (!q.sector) { $("ri-results").innerHTML = '<p class="ri-empty">' + esc(tr("needPick")) + "</p>"; S.res = null; return; }
    S.q = q; S.res = E.match(q); renderResults();
  }

  function linkItem(l) {
    var types = l.types.map(function (t) { return '<span class="ri-tag ty">' + esc(t2(E.T[t])) + "</span>"; }).join(" ");
    var who = l.inst && E.I[l.inst] ? (E.I[l.inst].short || E.I[l.inst].name) : "";
    return '<li><a href="' + esc(safeUrl(l.url)) + '" target="_blank" rel="noopener">' + esc(l.title) + "</a> <small>" + esc(l.date) +
      (who ? " · " + esc(who) : "") + "</small> " + types + "<q>" + esc(l.snippet) + "</q></li>";
  }

  function contactHtml(i) {
    var c = i.contact, h = '<div class="ri-contact"><b>' + esc(tr("contact")) + ": " + esc(i.name) + "</b>";
    if (c.address) h += "<span>" + esc(tr("addr")) + ": " + esc(c.address) + "</span>";
    if (c.phone) h += "<span>" + esc(tr("phone")) + ": " + esc(c.phone) + "</span>";
    h += c.email ? '<span>E-mel: <a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a></span>" : "<span>" + esc(tr("noEmail")) + "</span>";
    if (c.website) h += "<span>" + esc(tr("web")) + ': <a href="' + esc(safeUrl(c.website)) + '" target="_blank" rel="noopener">' + esc(c.website) + "</a></span>";
    return h + "</div>";
  }

  function card(r, k, max) {
    var i = r.inst, sec = E.S[S.q.sector];
    var meta = [i.type === "kk" ? "Kolej Komuniti" : "Politeknik", i.town, i.state].filter(Boolean).join(" · ") +
      (r.distance_km != null && S.q.state ? " · ~" + r.distance_km + " " + tr("km") : "");
    var tags = r.partners.slice(0, 6).map(function (p) { return '<span class="ri-tag sec">' + esc(p.name) + "</span>"; }).join("") +
      r.cot.map(function (c) { return '<span class="ri-tag cot">CoT: ' + esc(c.name) + "</span>"; }).join("");
    var ev = r.evidence.filter(function (l) { var p = E.P[l.partner]; return p && p.sector === S.q.sector; });
    var mail = E.email(r, S.q, S.lang);
    var progs = r.programmes.slice(0, 6).map(function (p) {
      return "<li>" + (p.url ? '<a href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener">' + esc(p.name) + "</a>" : esc(p.name)) +
        (p.wbl ? ' <span class="ri-tag ty">WBL</span>' : "") + (p.dept ? " <small>" + esc(p.dept) + "</small>" : "") + "</li>";
    }).join("");
    var cot = r.allCot.map(function (c) {
      return '<li><a href="' + esc(safeUrl(c.url)) + '" target="_blank" rel="noopener">' + esc(c.name) + "</a> <small>" + esc(S.lang === "en" ? c.niche_en : c.niche_ms) + " · " + esc(c.rating) + "</small></li>";
    }).join("");
    return '<article class="ri-card' + (k === 0 ? " top" : "") + '" id="ri-c-' + esc(i.id.replace(/[^\w-]/g, "-")) + '" data-inst="' + esc(i.id) + '" data-score="' + r.score + '">' +
      '<h3><span class="ri-rank">' + (k + 1) + "</span>" + esc(i.name) + (i.short ? " <small>(" + esc(i.short) + ")</small>" : "") + "</h3>" +
      '<p class="ri-meta">' + esc(meta) + " · " + esc(tr("score")) + " " + r.score + "</p>" +
      '<div class="ri-score" aria-hidden="true"><i style="width:' + Math.round(100 * r.score / max) + '%"></i></div>' +
      '<div class="ri-tags">' + tags + "</div>" +
      '<ul class="ri-why">' + r.reasons.map(function (w) { return "<li>" + esc(t2(w)) + "</li>"; }).join("") + "</ul>" +
      '<details class="ri-evd"><summary>' + esc(tr("ev")) + "</summary>" +
      (ev.length ? '<ul class="ri-ev">' + ev.map(linkItem).join("") + "</ul>" : '<p class="ri-small">' + esc(tr("evNone")) + "</p>") +
      (progs ? "<h4>" + esc(tr("progs")) + "</h4><ul>" + progs + "</ul>" : "") +
      (cot ? "<h4>" + esc(tr("cot")) + "</h4><ul>" + cot + "</ul>" : "") + contactHtml(i) + "</details>" +
      '<details class="ri-mail"><summary>' + esc(tr("mail")) + "</summary>" +
      '<p class="ri-small"><b>' + esc(mail.subject) + "</b></p>" +
      '<label class="ri-sr" for="ri-m-' + k + '">' + esc(tr("mail")) + "</label>" +
      '<textarea id="ri-m-' + k + '" readonly>' + esc(mail.body) + "</textarea>" +
      '<div class="ri-row"><button type="button" class="ri-btn ghost ri-copy">' + esc(tr("copy")) + "</button>" +
      '<a class="ri-btn ghost" href="mailto:' + esc(mail.to) + "?subject=" + encodeURIComponent(mail.subject) + "&body=" + encodeURIComponent(mail.body) + '">' + esc(tr("openMail")) + "</a></div>" +
      "</details></article>";
  }

  function renderResults() {
    var res = S.res, box = $("ri-results");
    if (!res.length) { box.innerHTML = '<p class="ri-empty">' + esc(tr("none")) + "</p>"; return; }
    var max = res[0].score || 1, top = res.slice(0, 8);
    box.innerHTML = '<p class="ri-sum">' + esc(tr("sum", { n: res.length })) + '</p><div class="ri-cards">' +
      top.map(function (r, k) { return card(r, k, max); }).join("") + "</div>";
    box.querySelectorAll(".ri-copy").forEach(function (b) {
      b.onclick = function () {
        var ta = b.closest(".ri-mail").querySelector("textarea"), done = function () { b.textContent = tr("copied"); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand("copy"); done(); });
        else { ta.select(); document.execCommand("copy"); done(); }
      };
    });
  }

  function renderDir() {
    var f = { q: $("ri-q").value, sector: $("ri-f-sector").value, state: $("ri-f-state").value, type: $("ri-f-type").value, year: $("ri-f-year").value };
    var rows = E.directory(f), list = $("ri-dir-list");
    $("ri-dir-count").textContent = tr("count", { n: rows.length });
    if (!rows.length) { list.innerHTML = '<p class="ri-empty">—</p>'; return; }
    list.innerHTML = rows.slice(0, S.dirN).map(function (r) {
      var p = r.partner, insts = []; r.links.forEach(function (l) { if (l.inst && insts.indexOf(l.inst) < 0) insts.push(l.inst); });
      return '<div class="ri-p" data-partner="' + esc(p.id) + '"><h3>' + esc(p.name) + (p.checked ? ' <span class="ri-chk">✓ ' + esc(tr("checked")) + "</span>" : "") + "</h3>" +
        '<div class="ri-tags"><span class="ri-tag sec">' + esc(t2(E.S[p.sector])) + "</span>" +
        insts.map(function (id) { var i = E.I[id]; return '<span class="ri-tag">' + esc(i.short || i.name) + " · " + esc(i.state) + "</span>"; }).join("") + "</div>" +
        "<details><summary>" + esc(tr("posts")) + " (" + r.links.length + ")</summary><ul class=\"ri-ev\">" + r.links.slice(0, 10).map(linkItem).join("") + "</ul></details></div>";
    }).join("") + (rows.length > S.dirN ? '<button type="button" class="ri-btn ghost ri-more" id="ri-more">' + esc(tr("more")) + "</button>" : "");
    var more = $("ri-more"); if (more) more.onclick = function () { S.dirN += 20; renderDir(); };
  }

  /* ---------- demo: semikonduktor, Pulau Pinang, latih pelajar WBL -> top match evidence + e-mail ---------- */
  async function demo() {
    var btn = $("ri-demo"); btn.disabled = true; btn.textContent = tr("demoRun");
    root.classList.remove("ri-demo-done");
    $("ri-match").scrollIntoView({ behavior: "smooth", block: "start" });
    var steps = [["ri-sector", "ee"], ["ri-state", "Pulau Pinang"], ["ri-need", "wbl"]];
    for (var k = 0; k < steps.length; k++) {
      var el = $(steps[k][0]); el.classList.add("ri-hl"); await wait(450); el.value = steps[k][1]; await wait(250); el.classList.remove("ri-hl");
    }
    $("ri-go").focus(); await wait(300); run(); await wait(700);
    var first = $("ri-results").querySelector(".ri-card");
    if (first) {
      first.classList.add("flash"); first.scrollIntoView({ behavior: "smooth", block: "start" });
      await wait(700); first.querySelector(".ri-evd").open = true;
      await wait(900); var m = first.querySelector(".ri-mail"); m.open = true; m.scrollIntoView({ behavior: "smooth", block: "center" });
      await wait(500); first.classList.remove("flash");
    }
    btn.disabled = false; btn.textContent = tr("demo"); root.classList.add("ri-demo-done");
  }

  RI.load().then(function (eng) {
    E = eng; window.RI.E = eng; window.RI.S = S; window.RI.run = run; window.RI.renderDir = renderDir;
    root.querySelectorAll(".ri-lang button").forEach(function (b) { b.onclick = function () { S.lang = b.dataset.lang; applyLang(); }; });
    $("ri-go").onclick = run;
    $("ri-demo").onclick = demo;
    ["ri-f-sector", "ri-f-state", "ri-f-type", "ri-f-year"].forEach(function (id) { $(id).onchange = function () { S.dirN = 20; renderDir(); }; });
    var tmr; $("ri-q").oninput = function () { clearTimeout(tmr); tmr = setTimeout(function () { S.dirN = 20; renderDir(); }, 150); };
    var qs = new URLSearchParams(location.search);
    if (qs.get("lang") === "en") S.lang = "en";
    applyLang();
    var q = qs.get("q");
    if (q) {
      var p = E.parse(q), named = E.directory({ q: q }).length > 0;
      if (named || !p.sector) { $("ri-q").value = q; renderDir(); }  // a company name: show it in the directory
      if (!named) { setQuery(p); if (p.sector) run(); }
    }
    root.classList.add("ri-ready");
    if (qs.get("demo") === "1") demo();
  }).catch(function (e) {
    $("ri-results").innerHTML = '<p class="ri-empty">Data tidak dapat dimuatkan / data could not be loaded: ' + esc(e.message) + "</p>";
  });
})();
