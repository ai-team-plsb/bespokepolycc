/* Statistik POLYCC UI. Logic is in engine.js. ?q=... prefills and asks, ?demo=1 plays three questions, ?lang=en. */
(function () {
  "use strict";
  var SCRIPT = document.currentScript && document.currentScript.src;
  var MAP_URL = SCRIPT ? new URL("../programmes/mys-map.json", SCRIPT).href : "../programmes/mys-map.json";
  var $ = function (id) { return document.getElementById(id); };
  var S = { lang: "ms", metric: "enrolmen", jenis: "semua", last: null, E: null };
  var T = {
    ms: { proto: "Prototaip · angka daripada Buku Informasi POLYCC dan portal ambilan", title: "Statistik POLYCC",
      lead: "Angka pelajar, ambilan, graduan, pensyarah dan kebolehpasaran graduan, diterangkan dalam ayat biasa. Setiap ayat menunjukkan sumbernya.",
      demo: "▶ Main demo", askTitle: "Tanya Statistik", askLabel: "Soalan", ask: "Tanya", samples: "Contoh:",
      sumTitle: "Ringkasan tahunan", sumNote: "Data diterbitkan setahun sekali, jadi tiada ringkasan bulanan.",
      narrTitle: "Angka dalam ayat biasa", type: "Jenis", both: "Politeknik + KK", poli: "Politeknik", kk: "Kolej komuniti",
      stateTitle: "Pelajar mengikut negeri (2025)", pbiTitle: "Papan pemuka rasmi",
      pbiNote: "Papan pemuka Power BI rasmi JPPKK, seperti di laman Data & Statistik. Kami tidak mengambil data daripadanya.",
      pbiOpen: "Buka papan pemuka dalam tab baharu", srcTitle: "Sumber & ketepatan data", ph: "cth: Berapa pelajar politeknik 2025?",
      you: "Soalan", closest: "Cuba soalan yang ada data:", noq: "Taip soalan dahulu.",
      m: { enrolmen: "Pelajar", ambilan: "Ambilan", graduan: "Graduan", pensyarah: "Pensyarah", ge: "Kebolehpasaran (GE)" } },
    en: { proto: "Prototype · figures from the POLYCC Buku Informasi and the admissions portal", title: "POLYCC Statistics",
      lead: "Student, intake, graduate, lecturer and graduate-employability figures, explained in plain sentences. Every sentence shows its source.",
      demo: "▶ Play demo", askTitle: "Ask the statistics", askLabel: "Question", ask: "Ask", samples: "Try:",
      sumTitle: "Yearly summary", sumNote: "The data is published once a year, so there is no monthly summary.",
      narrTitle: "Numbers in plain words", type: "Type", both: "Polytechnics + CC", poli: "Polytechnics", kk: "Community colleges",
      stateTitle: "Students by state (2025)", pbiTitle: "Official dashboard",
      pbiNote: "JPPKK's official Power BI dashboard, as on the Data & Statistik page. We do not take data from it.",
      pbiOpen: "Open the dashboard in a new tab", srcTitle: "Sources & data accuracy", ph: "e.g. How many polytechnic students in 2025?",
      you: "Question", closest: "Try a question we have data for:", noq: "Type a question first.",
      m: { enrolmen: "Students", ambilan: "Intake", graduan: "Graduates", pensyarah: "Lecturers", ge: "Employability (GE)" } }
  };
  var SAMPLES = ["Berapa pelajar politeknik 2025?", "Negeri mana paling ramai pelajar kolej komuniti?", "Trend graduan 2019 hingga 2025",
    "Bandingkan pelajar Johor dan Selangor", "Politeknik mana GE paling tinggi?", "Berapa pensyarah kolej komuniti 2024?"];

  function t(k) { return T[S.lang][k]; }
  function L(o) { return o[S.lang] || o.ms; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var fmt = function (v, pct) { return STAT.fmt(v, pct); };

  function chipsHtml(rows) {
    return '<div class="st-chips">' + S.E.chips(rows).map(function (c) {
      var cls = "st-chip" + (c.method === "carta" ? " carta" : c.method === "dikira" ? " dikira" : "") + (c.draft ? " draf" : "");
      var tag = c.method === "carta" ? (S.lang === "ms" ? " · dibaca daripada carta" : " · read from chart")
        : c.method === "dikira" ? (S.lang === "ms" ? " · dikira" : " · computed") : "";
      return '<a class="' + cls + '" href="' + esc(c.href) + '" target="_blank" rel="noopener">📄 ' + esc(c.label) + esc(tag) + "</a>";
    }).join("") + "</div>";
  }

  /* ---------- tiny SVG charts ---------- */
  function chart(c) {
    if (!c || !c.items || !c.items.length) return "";
    var hi = c.highlight || [];
    var max = Math.max.apply(null, c.items.map(function (i) { return i.value; })) || 1;
    if (c.type === "hbar") {
      var rh = 26, w = 560, lw = 170, h = c.items.length * rh + 6;
      return '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="carta">' + c.items.map(function (it, i) {
        var bw = Math.max(2, (w - lw - 70) * it.value / max), y = i * rh + 4;
        return '<text class="lbl" x="' + (lw - 6) + '" y="' + (y + 15) + '" text-anchor="end">' + esc(it.label.length > 28 ? it.label.slice(0, 27) + "…" : it.label) + "</text>" +
          '<rect class="bar' + (hi.indexOf(it.label) >= 0 ? " hi" : "") + '" x="' + lw + '" y="' + y + '" width="' + bw + '" height="' + (rh - 8) + '" rx="3"></rect>' +
          '<text class="val" x="' + (lw + bw + 5) + '" y="' + (y + 15) + '">' + fmt(it.value, c.pct) + "</text>";
      }).join("") + "</svg>";
    }
    var W = 560, H = 230, pl = 8, pb = 26, pt = 22, n = c.items.length, step = (W - pl * 2) / n;
    var min = c.pct ? Math.max(0, Math.min.apply(null, c.items.map(function (i) { return i.value; })) - 10) : 0;
    var yv = function (v) { return pt + (H - pt - pb) * (1 - (v - min) / ((max - min) || 1)); };
    var out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="carta"><line class="axis" x1="0" x2="' + W + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '"></line>';
    var showVal = function (i) { return n <= 12 || i === 0 || i === n - 1 || hi.indexOf(c.items[i].label) >= 0; };
    if (c.type === "line") {
      var pts = c.items.map(function (it, i) { return [pl + step * (i + .5), yv(it.value)]; });
      out += '<polyline class="line" points="' + pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '"></polyline>';
      c.items.forEach(function (it, i) {
        out += '<circle class="dot" cx="' + pts[i][0].toFixed(1) + '" cy="' + pts[i][1].toFixed(1) + '" r="4"></circle>';
        if (showVal(i)) out += '<text class="val" x="' + pts[i][0].toFixed(1) + '" y="' + (pts[i][1] - 8).toFixed(1) + '" text-anchor="middle">' + fmt(it.value, c.pct) + "</text>";
        out += '<text class="lbl" x="' + pts[i][0].toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(n > 14 && i % 2 ? "" : it.label) + "</text>";
      });
    } else {
      c.items.forEach(function (it, i) {
        var x = pl + step * i + step * .15, y = yv(it.value), bw = step * .7;
        out += '<rect class="bar' + (hi.indexOf(it.label) >= 0 || (!hi.length && i === n - 1) ? " hi" : "") + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (H - pb - y).toFixed(1) + '" rx="3"></rect>';
        if (showVal(i)) out += '<text class="val" x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle">' + fmt(it.value, c.pct) + "</text>";
        out += '<text class="lbl" x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(it.label) + "</text>";
      });
    }
    return out + "</svg>";
  }

  /* ---------- sections ---------- */
  function cards() {
    var E = S.E, cs = [];
    var e = E.series("enrolmen", "semua"), cur = e[e.length - 1], prev = e[e.length - 2];
    function d(a, b, pct) {
      if (!b) return "";
      var x = pct ? Math.round((a.value - b.value) * 10) / 10 : STAT.pctChange(a.value, b.value);
      var cls = x > 0 ? "up" : x < 0 ? "down" : "flat";
      return '<div class="d ' + cls + '">' + (x > 0 ? "▲ " : x < 0 ? "▼ " : "■ ") + Math.abs(x).toFixed(1) + (pct ? (S.lang === "ms" ? " mata %" : " pts") : "%") + (S.lang === "ms" ? " berbanding " : " vs ") + b.year + "</div>";
    }
    cs.push({ v: fmt(cur.value), l: (S.lang === "ms" ? "Pelajar POLYCC " : "POLYCC students ") + cur.year, d: d(cur, prev), rows: cur.rows });
    ["politeknik", "kk"].forEach(function (j) {
      var s = E.series("enrolmen", j), a = s[s.length - 1], b = s[s.length - 2];
      cs.push({ v: fmt(a.value), l: (j === "kk" ? (S.lang === "ms" ? "Pelajar kolej komuniti " : "Community college students ") : (S.lang === "ms" ? "Pelajar politeknik " : "Polytechnic students ")) + a.year, d: d(a, b), rows: a.rows });
    });
    var p = E.series("pensyarah", "semua"), pa = p[p.length - 1];
    cs.push({ v: fmt(pa.value), l: (S.lang === "ms" ? "Pensyarah " : "Lecturers ") + pa.year, d: d(pa, p[p.length - 2]), rows: pa.rows });
    var g = E.series("ge", "politeknik"), ga = g[g.length - 1];
    cs.push({ v: fmt(ga.value, true), l: (S.lang === "ms" ? "GE politeknik " : "Polytechnic GE ") + ga.year, d: d(ga, g[g.length - 2], true), rows: ga.rows });
    var portal = E.where({ metric: "enrolmen", dimension: "portal", jenis: "semua" })[0];
    cs.push({ v: fmt(portal.value), l: S.lang === "ms" ? "Pelajar (portal ambilan, 30 Jun 2026)" : "Students (admissions portal, 30 Jun 2026)", d: "", rows: [portal], portal: true });
    $("st-cards").innerHTML = cs.map(function (c, i) {
      return '<div class="st-card' + (c.portal ? " portal" : "") + '" style="animation-delay:' + i * 60 + 'ms"><div class="v">' + c.v + '</div><div class="l">' + esc(c.l) + "</div>" + c.d + chipsHtml(c.rows) + "</div>";
    }).join("");
  }

  function summary() {
    $("st-sum").innerHTML = S.E.summary().map(function (s, i) {
      return '<li style="animation-delay:' + i * 70 + 'ms">' + esc(L(s)) + chipsHtml(s.rows) + "</li>";
    }).join("");
  }

  function narr() {
    var n = S.E.narrate(S.metric, S.jenis), M = STAT.METRICS[S.metric];
    Array.prototype.forEach.call($("st-mtabs").children, function (b) { b.setAttribute("aria-selected", String(b.dataset.m === S.metric)); });
    var items = n.series.slice(-12).map(function (x) { return { label: String(x.year), value: x.value }; });
    $("st-mchart").innerHTML = chart({ type: S.metric === "ge" ? "line" : "bar", pct: M.pct, items: items });
    $("st-msent").innerHTML = n.sentences.map(function (s, i) {
      return '<li style="animation-delay:' + i * 60 + 'ms">' + esc(L(s)) + (s.rows.length ? chipsHtml(s.rows) : "") + "</li>";
    }).join("");
    $("st-narr").setAttribute("data-trend", n.trend ? n.trend.ms : "");
  }

  function stateMap(m) {
    var b = S.E.breakdown("enrolmen", "negeri", "semua"), vals = {};
    b.rows.forEach(function (r) { vals[r.key] = r; });
    var max = b.rows.length ? b.rows[0].value : 1, total = b.rows.reduce(function (a, r) { return a + r.value; }, 0);
    $("st-states").innerHTML = b.rows.map(function (r) {
      return "<li><span>" + esc(r.key) + "</span><b>" + fmt(r.value) + " · " + Math.round(r.value / total * 100) + "%</b></li>";
    }).join("");
    $("st-mapcap").innerHTML = esc(S.lang === "ms" ? "Politeknik + kolej komuniti, dikira daripada jadual setiap institusi dan negeri dalam direktori portal. Tiada institusi di Putrajaya dan Labuan dalam jadual."
      : "Polytechnics + community colleges, summed from each institution's row using the portal directory's state. No institutions in Putrajaya or Labuan in the tables.") + chipsHtml(b.rows.slice(0, 1));
    if (!m) return;
    var name = function (n) { return n.replace(/^W\.P\. /, ""); };
    $("st-map").innerHTML = '<svg viewBox="' + m.viewBox.join(" ") + '" role="img" aria-label="Peta pelajar mengikut negeri">' + m.states.map(function (s) {
      var r = vals[name(s.name)], lv = r ? Math.min(4, 1 + Math.floor(r.value / max * 3.999)) : 0;
      return '<path class="l' + lv + '" d="' + s.d + '"><title>' + esc(name(s.name)) + (r ? ": " + fmt(r.value) : "") + "</title></path>";
    }).join("") + "</svg>";
  }

  function sources() {
    var E = S.E, d = E.d, ms = S.lang === "ms";
    var h = "<h3>" + (ms ? "Sumber yang digunakan" : "Sources used") + '</h3><ul class="st-src-list">' + Object.keys(d.sources).map(function (k) {
      var s = d.sources[k];
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + "</a>" + (s.draft ? (ms ? " — <b>DRAF</b>, angka mungkin berubah" : " — <b>DRAFT</b>, figures may change") : "") + "</li>";
    }).join("") + "</ul>";
    h += "<h3>" + (ms ? "Di mana sumber tidak sepakat" : "Where the sources disagree") + "</h3><table><thead><tr><th>" + (ms ? "Perkara" : "Topic") + "</th><th>" + (ms ? "Nilai dan sumber" : "Values and sources") + "</th><th>" + (ms ? "Penjelasan" : "Explanation") + "</th></tr></thead><tbody>";
    d.disagree.forEach(function (x) {
      h += "<tr><td>" + esc(x.topic) + "</td><td>" + x.values.map(function (v) {
        var s = d.sources[v.src], href = s.kind === "pdf" && v.page ? s.url + "#page=" + v.page : s.url;
        return "<b>" + esc(v.value) + '</b> — <a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(v.where) + "</a>";
      }).join("<br>") + "</td><td>" + esc(x.why) + "</td></tr>";
    });
    h += "</tbody></table><h3>" + (ms ? "Cara angka dibaca" : "How the numbers were read") + "</h3><ul class='st-src-list'>" + (ms ? [
      "Jadual dibaca daripada lapisan teks PDF Buku Informasi (pymupdf). 25 angka disemak dengan tangan terhadap halaman PDF.",
      "Siri tahunan memakai Buku Informasi 2025 (politeknik 1969–2025, kolej komuniti 2015–2025). Jumlah 'politeknik + KK' dikira (cip hijau).",
      "Trend kebolehpasaran graduan 2006–2025 ialah carta bergambar tanpa teks; nilainya dibaca daripada label carta (cip kuning) dan disemak dengan jadual 2020, 2024 dan 2025.",
      "Angka negeri ialah hasil tambah setiap institusi mengikut negeri dalam direktori portal. Kod PBD dalam jadual = Politeknik Maritim Sultan Nazrin Shah (PMSN).",
      "Jadual bidang 'Pengurusan dan Perdagangan' 2025 tidak seimbang dalam sumber (L + P ≠ jumlah); kami guna jumlah yang dicetak. Jumlah lapan bidang diploma = 81,864, bukan 82,231.",
      "Edisi 2024 ialah DRAF (cip merah). Papan pemuka Power BI dipaparkan seperti asal; datanya tidak diambil."
    ] : [
      "Tables were read from the PDF text layer of the Buku Informasi (pymupdf). 25 numbers were checked by hand against the PDF pages.",
      "Yearly series use the 2025 edition (polytechnics 1969–2025, community colleges 2015–2025). 'Polytechnic + CC' totals are computed (green chip).",
      "The 2006–2025 employability trend is a picture chart with no text; values were read from the chart labels (yellow chip) and checked against the 2020, 2024 and 2025 tables.",
      "State figures sum each institution by its state in the portal directory. Code PBD in the tables = Politeknik Maritim Sultan Nazrin Shah (PMSN).",
      "The 2025 'Commerce and Management' field table does not add up in the source (M + F ≠ total); we use the printed total. The eight diploma fields sum to 81,864, not 82,231.",
      "The 2024 edition is a DRAFT (red chip). The Power BI dashboard is shown as is; its data is not taken."
    ]).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    $("st-src-body").innerHTML = h;
  }

  function showAnswer(q) {
    q = (q || "").trim();
    if (!q) { $("st-ans").innerHTML = '<div class="st-a no"><p class="t">' + esc(t("noq")) + "</p></div>"; return; }
    var a = S.E.answer(q);
    S.last = { q: q, a: a };
    var h = '<div class="st-a' + (a.ok ? "" : " no") + '" data-ok="' + a.ok + '"><p class="q">' + esc(t("you")) + ": " + esc(q) + '</p><p class="t">' + esc(L(a)) + "</p>";
    if (a.rows && a.rows.length) h += chipsHtml(a.rows);
    if (a.chart) h += '<div class="st-chart">' + chart(a.chart) + "</div>";
    if (a.closest && a.closest.length) h += '<p class="st-note">' + esc(t("closest")) + "</p><div class='st-samples'>" + a.closest.map(function (s) {
      return '<button type="button" class="st-sample" data-q="' + esc(s) + '">' + esc(s) + "</button>";
    }).join("") + "</div>";
    $("st-ans").innerHTML = h + "</div>";
  }

  function applyLang() {
    $("st").setAttribute("lang", S.lang);
    Array.prototype.forEach.call(document.querySelectorAll("#st [data-i]"), function (el) { var v = t(el.dataset.i); if (typeof v === "string") el.textContent = v; });
    Array.prototype.forEach.call(document.querySelectorAll(".st-lang button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === S.lang)); });
    $("st-q").placeholder = t("ph");
    $("st-mtabs").innerHTML = Object.keys(STAT.METRICS).map(function (k) {
      return '<button type="button" role="tab" data-m="' + k + '" aria-selected="' + (k === S.metric) + '">' + esc(t("m")[k]) + "</button>";
    }).join("");
    if (S.E) { cards(); summary(); narr(); stateMap(S.map); sources(); if (S.last) showAnswer(S.last.q); }
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function typeInto(text) {
    var el = $("st-q"), i = 0;
    el.value = "";
    return new Promise(function (res) {
      (function step() { el.value = text.slice(0, ++i); if (i < text.length) setTimeout(step, 22); else res(); })();
    });
  }
  var demoRunning = false;
  function demo() {
    if (demoRunning) return;
    demoRunning = true;
    $("st").classList.remove("st-demo-done");
    var qs = ["Berapa pelajar politeknik 2025?", "Negeri mana paling ramai pelajar kolej komuniti?", "Trend graduan 2019 hingga 2025"];
    var p = Promise.resolve();
    qs.forEach(function (q, i) {
      p = p.then(function () { $("st-ask-panel").scrollIntoView({ behavior: "smooth", block: "start" }); return typeInto(q); })
        .then(function () { showAnswer(q); return sleep(i < qs.length - 1 ? 1700 : 300); });
    });
    p.then(function () { demoRunning = false; $("st").classList.add("st-demo-done"); });
  }

  function init(E) {
    S.E = E;
    $("st-pbi-frame").src = E.d.powerbi;
    $("st-pbi-link").href = E.d.powerbi;
    $("st-samples").innerHTML = '<span data-i="samples">' + esc(t("samples")) + "</span>" + SAMPLES.map(function (s) {
      return '<button type="button" class="st-sample" data-q="' + esc(s) + '">' + esc(s) + "</button>";
    }).join("");
    document.getElementById("st").addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      if (b.dataset.q) { $("st-q").value = b.dataset.q; showAnswer(b.dataset.q); }
      else if (b.dataset.m) { S.metric = b.dataset.m; if (S.metric === "ge" && S.jenis === "semua") { S.jenis = "politeknik"; $("st-jenis").value = "politeknik"; } narr(); }
      else if (b.dataset.lang) { S.lang = b.dataset.lang; applyLang(); }
    });
    $("st-form").addEventListener("submit", function (ev) { ev.preventDefault(); showAnswer($("st-q").value); });
    $("st-jenis").addEventListener("change", function () { S.jenis = this.value; narr(); });
    $("st-demo").addEventListener("click", demo);
    var qs = new URLSearchParams(location.search);
    if (qs.get("lang") === "en") S.lang = "en";
    applyLang();
    $("st").classList.add("st-ready");
    fetch(MAP_URL).then(function (r) { return r.json(); }).then(function (m) { S.map = m; stateMap(m); }).catch(function () {});
    if (qs.get("q")) { $("st-q").value = qs.get("q"); showAnswer(qs.get("q")); }
    if (qs.get("demo") === "1") demo();
  }

  window.STATUI = { S: S, ask: showAnswer, demo: demo };
  STAT.load().then(init).catch(function (e) {
    $("st-ans").innerHTML = '<div class="st-a no"><p class="t">Data statistik gagal dimuatkan: ' + esc(e.message) + "</p></div>";
  });
})();
