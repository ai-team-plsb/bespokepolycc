/* Cari Program UI. All logic is in engine.js (static, in the browser). ?q=... prefills from the assistant, ?demo=1 plays a demo. */
(function () {
  "use strict";
  var SCRIPT = document.currentScript && document.currentScript.src;
  var MAP_URL = SCRIPT ? new URL("mys-map.json", SCRIPT).href : "mys-map.json";
  var $ = function (id) { return document.getElementById(id); };
  var root = $("cp");
  if (!root) return;
  var E = null, MAP = null;
  var S = { lang: "ms", grades: {}, interests: [], res: null, show: { eligible: 12, almost: 6, not: 0 }, sel: null, stateFilter: "" };
  var MAP_STATE = { "Kuala Lumpur": "W.P. Kuala Lumpur" };
  var INT_EN = { "Kejuruteraan": "Engineering", "ICT": "ICT", "Perniagaan": "Business", "Hospitaliti": "Hospitality",
    "Reka Bentuk": "Design", "Agro": "Agro", "Kecantikan": "Beauty", "Maritim": "Maritime" };
  var L = {
    proto: ["Prototaip · data contoh daripada portal ambilan", "Prototype · sample data from the admissions portal"],
    title: ["Cari Program", "Find a Programme"],
    lead: ["Taip keputusan SPM anda seperti biasa. Kami tunjukkan program yang anda layak, apa yang kurang, di mana ia ditawarkan dan apa yang dibuka sekarang. Tiada nombor kad pengenalan diperlukan.",
      "Type your SPM results the way you normally would. We show which programmes you qualify for, what is missing, where they are offered and what is open now. No IC number needed."],
    demo: ["▶ Main demo", "▶ Play demo"], samples: ["Contoh:", "Samples:"], s1: ["Keputusan anda", "Your results"],
    tabPaste: ["Tampal / taip", "Paste / type"], tabPick: ["Pilih subjek", "Pick subjects"], read: ["Baca gred", "Read grades"],
    readNote: ["Singkatan diterima: BM, BI, Eng, Math, Add Maths, Phy, Chem, Bio, PI, PM, Sej, EST, PA…", "Short names work: BM, BI, Eng, Math, Add Maths, Phy, Chem, Bio, PI, PM, Sej, EST, PA…"],
    addOther: ["Tambah subjek lain:", "Add another subject:"], qual: ["Kelayakan", "Qualification"], gender: ["Jantina (pilihan)", "Gender (optional)"],
    none: ["Tidak dinyatakan", "Not stated"], male: ["Lelaki", "Male"], female: ["Perempuan", "Female"],
    oku: ["Saya pelajar berkeperluan khas (OKU)", "I am a student with special needs (OKU)"], s2: ["Minat dan lokasi", "Interests and location"],
    qLabel: ["Minat lain (taip)", "Other interests (type)"], state: ["Negeri", "State"], town: ["Bandar (pilihan)", "Town (optional)"],
    go: ["Semak program saya", "Check my programmes"], s3: ["Program untuk anda", "Programmes for you"], level: ["Peringkat", "Level"],
    all: ["Semua", "All"], only: ["Layak sahaja", "Eligible only"], jan: ["Ambilan Januari", "January intake"],
    tlTitle: ["Apa yang dibuka sekarang", "What is open now"], anyState: ["— Pilih negeri —", "— Choose a state —"],
    eligible: ["Layak", "Eligible"], almost: ["Hampir layak", "Almost"], not: ["Belum layak", "Not yet"],
    almostNon: ["Perlu disemak", "To be checked"], more: ["Tunjuk lagi", "Show more"], showNot: ["Tunjuk program belum layak", "Show programmes not yet eligible"],
    why: ["Syarat dan sebab", "Requirements and reasons"], where: ["Ditawarkan di", "Offered at"], careers: ["Kerjaya", "Careers"],
    official: ["Halaman rasmi program ↗", "Official programme page ↗"], onMap: ["Lihat di peta", "Show on map"],
    nearest: ["Terdekat", "Nearest"], km: ["km", "km"], interestTag: ["Padan minat", "Matches interest"],
    tryEtac: ["Cuba program yang terima gred D/E Matematik:", "Try programmes that accept a D/E in Maths:"],
    routeText: ["Syarat rasmi laluan ini", "Official text for this route"], noGrades: ["Masukkan sekurang-kurangnya satu gred dahulu.", "Enter at least one grade first."],
    unknown: ["Tidak dikenali:", "Not recognised:"], mapAll: ["Warna = bilangan program (ikut penapis) yang ditawarkan di negeri itu. Klik negeri untuk tapis.", "Colour = number of programmes (with filters) offered in that state. Click a state to filter."],
    mapSel: ["Kuning = negeri yang menawarkan ", "Yellow = states offering "], clearState: ["Semua negeri", "All states"],
    openNow: ["Dibuka sekarang", "Open now"], nothingOpen: ["Tiada permohonan dibuka hari ini.", "Nothing open for applications today."],
    next: ["Langkah seterusnya", "Next step"], pk: ["Tawaran semula Matematik Pengukuhan", "Matematik Pengukuhan re-offer"],
    sesi: ["Jadual ", "Schedule "], systems: ["Sistem rasmi", "Official systems"], stale: ["Nota: portal masih memaparkan 'DIBUKA' pada butang ini walaupun tarikh tutup telah lepas: ", "Note: the portal still shows 'DIBUKA' (open) on this button although the closing date has passed: "],
    source: ["Sumber: portal ambilan, dikemas kini ", "Source: admissions portal, updated "], dur: ["Tempoh", "Duration"],
    demoRun: ["Demo sedang berjalan…", "Demo running…"], esemak: ["Semak rasmi di e-Semak ↗", "Official check in e-Semak ↗"],
    eborang: ["Mohon di eBorang ↗", "Apply in eBorang ↗"], mapping: ["Pemetaan Lulusan Selain SPM ↗", "Non-SPM mapping tool ↗"],
    nores: ["Tiada program sepadan dengan penapis ini.", "No programme matches these filters."]
  };
  function tr(k) { var v = L[k]; return v ? v[S.lang === "en" ? 1 : 0] : k; }
  function lx(o) { return o ? (S.lang === "en" ? o.en : o.ms) : ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safeUrl(u) { return /^https?:\/\//i.test(u || "") ? esc(u) : "#"; }

  var SAMPLES = [
    { ms: "Pelajar sains cemerlang", en: "Top science student", text: "BM A, BI A, Sejarah B, Math A, Add Maths A, Fizik A, Kimia A, Biologi A, Pendidikan Islam A", interests: ["Kejuruteraan"], state: "Selangor" },
    { ms: "Matematik lemah", en: "Weak in Maths", text: "BM B, BI C, Sejarah C, Matematik D, Sains B, Pendidikan Islam A, Prinsip Akaun C", interests: ["Kejuruteraan"], state: "Johor" },
    { ms: "Minat hospitaliti di Sabah", en: "Hospitality in Sabah", text: "BM C, BI D, Sejarah C, Math C, Sains D, PM B, Ekonomi C", interests: ["Hospitaliti"], state: "Sabah" },
    { ms: "Lepasan SVM", en: "SVM holder", text: "", qual: "svm", interests: ["ICT"], state: "Perak" },
    { ms: "Pelajar berkeperluan khas", en: "Special needs student", text: "BM D, Sejarah E, Math E, PI C", oku: true, state: "Kedah" }
  ];

  /* ---------- static text ---------- */
  function applyLang() {
    root.setAttribute("lang", S.lang);
    root.querySelectorAll("[data-i]").forEach(function (el) { el.textContent = tr(el.getAttribute("data-i")); });
    root.querySelectorAll(".cp-lang button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === S.lang)); });
    $("cp-samples").querySelectorAll(".cp-sample").forEach(function (b, i) { b.textContent = SAMPLES[i][S.lang]; });
    $("cp-interests").querySelectorAll(".cp-chip").forEach(function (b) { b.textContent = S.lang === "en" ? INT_EN[b.dataset.k] || b.dataset.k : b.dataset.k; });
    if (E) {
      $("cp-guide").innerHTML = esc(lx(E.GUIDANCE)) + "<br><a href='" + E.links.esemak + "' target='_blank' rel='noopener'>" + tr("esemak") +
        "</a><a href='" + E.links.eborang + "' target='_blank' rel='noopener'>" + tr("eborang") + "</a><a href='" + E.links.mapping +
        "' target='_blank' rel='noopener'>" + tr("mapping") + "</a> <span class='cp-fee'>" + esc(lx(E.FEE)) + "</span>";
      $("cp-state").options[0].textContent = tr("anyState");
      renderTimeline(); renderParsed();
      if (S.res) renderResults();
    }
  }

  /* ---------- step 1 ---------- */
  function renderPicker() {
    var codes = E.S.common.concat(Object.keys(S.grades).filter(function (c) { return E.S.common.indexOf(c) < 0; }));
    $("cp-picker").innerHTML = codes.map(function (c) {
      return "<div class='cp-prow'><span>" + esc(E.name(c)) + "</span><div class='cp-gs' role='group' aria-label='" + esc(E.name(c)) + "'>" +
        E.scale.map(function (g) {
          return "<button type='button' class='cp-g' data-c='" + c + "' data-g='" + g + "' aria-pressed='" + (S.grades[c] === g) + "'>" + g + "</button>";
        }).join("") + "</div></div>";
    }).join("");
  }
  function renderParsed(unknown) {
    var h = Object.keys(S.grades).map(function (c) {
      return "<span class='cp-pill'>" + esc(E.name(c)) + "<b>" + esc(S.grades[c]) + "</b></span>";
    }).join("");
    if (unknown && unknown.length) h += "<span class='cp-pill bad'>" + tr("unknown") + " " + esc(unknown.join(", ")) + "</span>";
    $("cp-parsed").innerHTML = h;
  }
  function readText() {
    var p = E.parse($("cp-text").value);
    S.grades = p.grades;
    if (p.hints.state && !$("cp-state").value) $("cp-state").value = p.hints.state;
    p.hints.interests.forEach(function (k) { if (S.interests.indexOf(k) < 0) S.interests.push(k); });
    syncChips(); renderPicker(); renderParsed(p.unknown);
    return p;
  }

  /* ---------- step 2 ---------- */
  function syncChips() {
    $("cp-interests").querySelectorAll(".cp-chip").forEach(function (b) { b.setAttribute("aria-pressed", String(S.interests.indexOf(b.dataset.k) >= 0)); });
  }

  /* ---------- step 3 ---------- */
  function run() {
    if ($("cp-text").value.trim() && !Object.keys(S.grades).length) readText();
    var qual = $("cp-qual").value;
    if (qual === "spm" && !Object.keys(S.grades).length) {
      $("cp-parsed").innerHTML = "<span class='cp-pill bad'>" + tr("noGrades") + "</span>";
      $("cp-text").focus();
      return null;
    }
    S.res = E.check({ grades: S.grades, interests: S.interests, q: $("cp-q").value, state: $("cp-state").value, town: $("cp-town").value,
      qualification: qual, gender: $("cp-gender").value, special_needs: $("cp-oku").checked });
    S.show = { eligible: 12, almost: 6, not: 0 }; S.sel = null; S.stateFilter = "";
    $("cp-s3").hidden = false;
    renderResults();
    return S.res;
  }
  function filtered() {
    var lv = $("cp-level").value, only = $("cp-only").checked, wbl = $("cp-wbl").checked, jan = $("cp-jan").checked;
    return S.res.results.filter(function (c) {
      return (!lv || c.level_group === lv) && (!only || c.status === "eligible") && (!wbl || c.wbl) && (!jan || c.january_intake) &&
        (!S.stateFilter || c.states.indexOf(S.stateFilter) >= 0);
    });
  }
  function statusLabel(c) { return c.status === "almost" && c.route && c.route !== "Lepasan SPM" ? tr("almostNon") : tr(c.status); }
  function card(c) {
    var near = c.offered_at[0], why = "";
    c.met.forEach(function (m) { why += "<li class='m'>" + esc(lx(m)) + "</li>"; });
    c.missing.forEach(function (m) { why += "<li class='x'>" + esc(lx(m)) + "</li>"; });
    c.checks.forEach(function (m) { why += "<li class='q'>" + esc(lx(m)) + "</li>"; });
    var top = c.missing.slice(0, 2).map(function (m) { return "<li class='x'>" + esc(lx(m)) + "</li>"; }).join("");
    var notes = c.notes.filter(function (n, i, a) { return a.indexOf(n) === i; }).map(function (n) { return "<div class='cp-tip'>" + esc(lx(n)) + "</div>"; }).join("");
    var alt = c.alternatives.length ? "<div class='cp-tip'>" + tr("tryEtac") + " " + c.alternatives.map(function (a) {
      return "<button type='button' data-goto='" + esc(a.key) + "'>" + esc(a.name) + "</button>"; }).join(" · ") + "</div>" : "";
    var where = c.offered_at.map(function (o) {
      var nm = o.website ? "<a href='" + safeUrl(o.website) + "' target='_blank' rel='noopener'>" + esc(o.name) + "</a>" : esc(o.name);
      return "<li>" + nm + (o.state ? " — " + esc(o.town ? o.town + ", " : "") + esc(o.state) : "") + (o.distance_km != null ? " (" + o.distance_km + " km)" : "") + "</li>";
    }).join("");
    return "<article class='cp-card " + c.status + "' id='cp-c-" + esc(c.key) + "' data-key='" + esc(c.key) + "' data-status='" + c.status + "'>" +
      "<div class='cp-tags'><span class='cp-tag " + c.status + "'>" + statusLabel(c) + "</span><span class='cp-tag'>" + esc(c.level) + "</span>" +
      (c.wbl ? "<span class='cp-tag wbl'>WBL</span>" : "") + (c.january_intake ? "<span class='cp-tag jan'>" + tr("jan") + "</span>" : "") +
      (c.interest >= 0.3 ? "<span class='cp-tag int'>" + tr("interestTag") + "</span>" : "") + "</div>" +
      "<h3>" + esc(c.name) + "</h3><p class='cp-meta'>" + esc(c.dept || "") + (c.duration ? " · " + tr("dur") + ": " + esc(c.duration) : "") +
      (near ? " · " + tr("nearest") + ": " + esc(near.short || near.name) + (near.distance_km != null ? " (" + near.distance_km + " km)" : "") : "") + "</p>" +
      (c.status !== "eligible" && top ? "<ul class='cp-why'>" + top + "</ul>" : "") + notes + alt +
      (c.careers.length ? "<div class='cp-careers' aria-label='" + tr("careers") + "'>" + c.careers.slice(0, 5).map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>" : "") +
      "<details><summary>" + tr("why") + "</summary><ul class='cp-why'>" + why + "</ul>" +
      (c.route_text ? "<p class='cp-note'>" + tr("routeText") + " (" + esc(c.route) + "):</p><div class='cp-pre'>" + esc(c.route_text) + "</div>" : "") +
      (c.synopsis ? "<p class='cp-note'>" + esc(c.synopsis) + "</p>" : "") + "</details>" +
      (where ? "<details><summary>" + tr("where") + " (" + c.offered_at.length + ")</summary><ol class='cp-where'>" + where + "</ol></details>" : "") +
      "<div class='cp-foot'><span class='cp-fee'>" + esc(lx(c.fee)) + "</span><span><button type='button' class='cp-btn ghost' style='padding:4px 10px;font-size:13px' data-map='" + esc(c.key) + "'>" +
      tr("onMap") + "</button> <a href='" + safeUrl(c.url) + "' target='_blank' rel='noopener'>" + tr("official") + "</a></span></div></article>";
  }
  function renderResults() {
    var r = S.res, list = filtered();
    $("cp-counts").innerHTML = ["eligible", "almost", "not"].map(function (s) {
      return "<span class='cp-count " + s + "' data-count='" + s + "'>" + tr(s) + ": " + r.counts[s] + "</span>"; }).join("");
    $("cp-assume").innerHTML = r.assumptions.map(lx).map(esc).join(" ") + (r.route_note ? "<br><b>" + esc(lx(r.route_note)) + "</b>" : "");
    var h = "";
    ["eligible", "almost", "not"].forEach(function (s) {
      var group = list.filter(function (c) { return c.status === s; });
      if (!group.length) return;
      h += "<div class='cp-sec'><h3>" + (s === "almost" && r.route_note ? tr("almostNon") : tr(s)) + " (" + group.length + ")</h3></div><div class='cp-cards'>" +
        group.slice(0, S.show[s]).map(card).join("") + "</div>";
      if (group.length > S.show[s]) h += "<button type='button' class='cp-btn ghost cp-more' data-more='" + s + "'>" + (S.show[s] ? tr("more") : tr("showNot")) +
        " (" + (group.length - S.show[s]) + ")</button>";
    });
    $("cp-results").innerHTML = h || "<p class='cp-empty'>" + tr("nores") + "</p>";
    renderMap(list);
  }

  /* ---------- map ---------- */
  function renderMap(list) {
    if (!MAP) return;
    var counts = {}, sel = S.sel && S.res.results.filter(function (c) { return c.key === S.sel; })[0];
    list.forEach(function (c) { c.states.forEach(function (s) { counts[s] = (counts[s] || 0) + 1; }); });
    var max = Math.max.apply(null, [1].concat(Object.values(counts))), home = $("cp-state").value;
    var inv = {};
    Object.keys(MAP_STATE).forEach(function (k) { inv[MAP_STATE[k]] = k; });
    var svg = "<svg viewBox='" + MAP.viewBox.join(" ") + "' role='img' aria-label='Peta Malaysia'>" + MAP.states.map(function (st) {
      var nm = inv[st.name] || st.name, n = counts[nm] || 0, cls = sel ? (sel.states.indexOf(nm) >= 0 ? "hit" : "") : (n ? "l" + Math.min(4, Math.ceil(4 * n / max)) : "");
      if (nm === home) cls += " home";
      if (nm === S.stateFilter) cls += " sel";
      return "<path d='" + st.d + "' class='" + cls + "' data-state='" + esc(nm) + "'><title>" + esc(nm) + ": " + n + "</title></path>";
    }).join("") + "</svg>";
    $("cp-map").innerHTML = svg;
    $("cp-mapcap").textContent = sel ? tr("mapSel") + sel.name : tr("mapAll");
    var states = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
    $("cp-states").innerHTML = (S.stateFilter ? "<li><button type='button' data-sf=''>" + tr("clearState") + "</button></li>" : "") + states.map(function (s) {
      return "<li><button type='button' data-sf='" + esc(s) + "' aria-pressed='" + (s === S.stateFilter) + "'><span>" + esc(s) + (s === home ? " ★" : "") + "</span><b>" + counts[s] + "</b></button></li>";
    }).join("");
  }

  /* ---------- timeline ---------- */
  function renderTimeline() {
    var T = E.timeline(new Date()), h = "<div class='cp-tl-sum' id='cp-tl-sum'>" + esc(lx(T.summary)) + "</div>";
    h += "<h3>" + tr("openNow") + "</h3>" + (T.open_now.length ? "<ul>" + T.open_now.map(function (e) { return "<li>" + esc(S.lang === "en" ? e.title_en : e.title) + " — " + esc(e.date_text) + "</li>"; }).join("") + "</ul>"
      : "<p class='cp-note'>" + tr("nothingOpen") + "</p>");
    if (T.next) h += "<h3>" + tr("next") + "</h3><p><b>" + esc(S.lang === "en" ? T.next.title_en : T.next.title) + "</b><br>" + esc(T.next.date_text) + " · " + esc(lx(T.next.relative)) + "</p>";
    T.notices.filter(function (n) { return n.pengukuhan; }).forEach(function (n) {
      h += "<div class='cp-pk' id='cp-pk'><b>" + tr("pk") + "</b><br><small>" + esc(n.title) + "</small><ol>" + n.dates.map(function (d) {
        return "<li class='" + d.status + "'>" + esc(lx(d.label)) + ": " + esc(d.text) + "<small>" + esc(lx(d.relative)) + "</small></li>"; }).join("") + "</ol></div>";
    });
    var chans = [];
    T.steps.forEach(function (s) { if (chans.indexOf(s.channel) < 0) chans.push(s.channel); });
    chans.forEach(function (ch) {
      h += "<h3>" + tr("sesi") + esc(ch) + "</h3><ol>" + T.steps.filter(function (s) { return s.channel === ch; }).map(function (s) {
        return "<li class='" + s.status + "'>" + esc(s.step) + "<small>" + esc(s.date_text) + " · " + esc(lx(s.relative)) + "</small></li>"; }).join("") + "</ol>";
    });
    h += "<p class='cp-note'>" + esc(lx(T.next_session)) + "</p>";
    T.stale_buttons.forEach(function (b) { h += "<p class='cp-stale'>" + tr("stale") + esc(b) + "</p>"; });
    h += "<h3>" + tr("systems") + "</h3><div class='cp-sys'>" + T.systems.map(function (s) {
      return "<a href='" + safeUrl(s.url) + "' target='_blank' rel='noopener'>" + esc(s.name) + " ↗</a>"; }).join("") + "</div>";
    h += "<p class='cp-note'>" + tr("source") + esc(T.updated) + " · " + esc(T.session) + "</p>";
    $("cp-tl-body").innerHTML = h;
  }

  /* ---------- demo ---------- */
  var DEMO_TEXT = "BM B, BI C, Sejarah C, Matematik D, Sains B, Pendidikan Islam A, Prinsip Akaun C";
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function reduced() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
  async function demo() {
    var btn = $("cp-demo"); btn.disabled = true; btn.textContent = tr("demoRun");
    reset(); tab("paste");
    var ta = $("cp-text"); ta.classList.add("cp-typing"); ta.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" });
    for (var i = 0; i <= DEMO_TEXT.length; i += 2) { ta.value = DEMO_TEXT.slice(0, i); await wait(22); }
    ta.value = DEMO_TEXT; ta.classList.remove("cp-typing");
    readText(); await wait(500);
    S.interests = ["Kejuruteraan"]; syncChips(); $("cp-state").value = "Johor"; await wait(500);
    run(); $("cp-s3").scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" }); await wait(1600);
    var alm = root.querySelector(".cp-card[data-status='almost']");
    if (alm) { alm.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); alm.classList.add("flash"); var d = alm.querySelector("details"); if (d) d.open = true; }
    await wait(2000);
    $("cp-tl").scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" }); $("cp-tl").classList.add("flash");
    await wait(600);
    btn.disabled = false; btn.textContent = tr("demo"); root.classList.add("cp-demo-done");
  }
  function reset() {
    S.grades = {}; S.interests = []; $("cp-text").value = ""; $("cp-q").value = ""; $("cp-town").value = ""; $("cp-state").value = "";
    $("cp-qual").value = "spm"; $("cp-oku").checked = false; $("cp-gender").value = "";
    syncChips(); renderPicker(); renderParsed();
  }
  function tab(which) {
    $("cp-tab-paste").setAttribute("aria-selected", String(which === "paste")); $("cp-tab-pick").setAttribute("aria-selected", String(which === "pick"));
    $("cp-paste").hidden = which !== "paste"; $("cp-pick").hidden = which !== "pick";
  }

  /* ---------- events ---------- */
  root.addEventListener("click", function (ev) {
    var b = ev.target.closest("button"); if (!b) return;
    if (b.dataset.lang) { S.lang = b.dataset.lang; applyLang(); }
    else if (b.classList.contains("cp-g")) { var c = b.dataset.c; if (S.grades[c] === b.dataset.g) delete S.grades[c]; else S.grades[c] = b.dataset.g; renderPicker(); renderParsed(); }
    else if (b.classList.contains("cp-chip")) { var k = b.dataset.k, i = S.interests.indexOf(k); if (i >= 0) S.interests.splice(i, 1); else S.interests.push(k); syncChips(); }
    else if (b.dataset.more) { S.show[b.dataset.more] += b.dataset.more === "not" && !S.show.not ? 10 : 12; renderResults(); }
    else if (b.dataset.map) { S.sel = S.sel === b.dataset.map ? null : b.dataset.map; renderMap(filtered()); $("cp-map").scrollIntoView({ block: "center" }); }
    else if (b.dataset.sf != null) { S.stateFilter = b.dataset.sf; renderResults(); }
    else if (b.dataset.goto) {
      var key = b.dataset.goto, card = $("cp-c-" + key);
      if (!card) { S.show.eligible = 999; renderResults(); card = $("cp-c-" + key); }
      if (card) { card.scrollIntoView({ block: "center" }); card.classList.add("flash"); }
    }
    else if (b.dataset.sample != null) {
      var s = SAMPLES[+b.dataset.sample]; reset(); $("cp-text").value = s.text; if (s.text) readText();
      S.interests = s.interests || []; syncChips(); $("cp-state").value = s.state || ""; $("cp-qual").value = s.qual || "spm"; $("cp-oku").checked = !!s.oku;
      run(); $("cp-s3").scrollIntoView({ block: "start" });
    }
  });
  root.addEventListener("change", function (ev) {
    if (ev.target.id === "cp-add" && ev.target.value) { S.grades[ev.target.value] = S.grades[ev.target.value] || "C"; ev.target.value = ""; renderPicker(); renderParsed(); }
    if (["cp-level", "cp-only", "cp-wbl", "cp-jan"].indexOf(ev.target.id) >= 0 && S.res) renderResults();
  });
  root.addEventListener("mouseover", function (ev) { var p = ev.target.closest("path[data-state]"); if (p) p.style.cursor = "pointer"; });
  $("cp-map").addEventListener("click", function (ev) { var p = ev.target.closest("path[data-state]"); if (p && S.res) { S.stateFilter = S.stateFilter === p.dataset.state ? "" : p.dataset.state; renderResults(); } });

  /* ---------- start ---------- */
  CPEngine.load().then(function (eng) {
    E = eng;
    $("cp-samples").insertAdjacentHTML("beforeend", SAMPLES.map(function (s, i) { return "<button type='button' class='cp-sample' data-sample='" + i + "'>" + esc(s.ms) + "</button>"; }).join(""));
    $("cp-interests").innerHTML = E.S.interests.map(function (k) { return "<button type='button' class='cp-chip' data-k='" + esc(k) + "' aria-pressed='false'>" + esc(k) + "</button>"; }).join("");
    $("cp-state").innerHTML = "<option value=''></option>" + E.STATES.map(function (s) { return "<option>" + esc(s) + "</option>"; }).join("");
    var subs = E.S.subjects.slice().sort(function (a, b) { return a.n.localeCompare(b.n); });
    $("cp-add").innerHTML = "<option value=''>—</option>" + subs.map(function (s) { return "<option value='" + s.c + "'>" + esc(s.n) + "</option>"; }).join("");
    $("cp-tab-paste").onclick = function () { tab("paste"); };
    $("cp-tab-pick").onclick = function () { tab("pick"); };
    $("cp-read").onclick = readText; $("cp-go").onclick = function () { if (run()) $("cp-s3").scrollIntoView({ block: "start" }); };
    $("cp-demo").onclick = demo;
    renderPicker(); applyLang();
    fetch(MAP_URL).then(function (r) { return r.json(); }).then(function (m) { MAP = m; if (S.res) renderMap(filtered()); }).catch(function () {});
    var qs = new URLSearchParams(location.search);
    if (qs.get("lang") === "en") { S.lang = "en"; applyLang(); }
    if (qs.get("demo") === "1") demo();
    else if (qs.get("q")) { $("cp-text").value = qs.get("q").slice(0, 2000); readText(); if (Object.keys(S.grades).length) run(); }
    root.classList.add("cp-ready");
    window.CP = { E: E, S: S, run: run, readText: readText, render: renderResults };  // for tests and the assistant handoff
  }).catch(function (e) {
    $("cp-tl-body").innerHTML = "<p class='cp-stale'>Data gagal dimuatkan: " + esc(e.message) + "</p>";
  });
})();
