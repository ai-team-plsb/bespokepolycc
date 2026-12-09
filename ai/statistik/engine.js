/* Statistik POLYCC engine: plain-words sentences and a rule-based question parser over data/stats.json.
   Static only, no AI service. Every sentence carries the rows it was built from, so the UI can show its source. */
(function () {
  "use strict";
  var SCRIPT = document.currentScript && document.currentScript.src;
  var DATA = SCRIPT ? new URL("data/stats.json", SCRIPT).href : "data/stats.json";

  var METRICS = {
    enrolmen: { ms: "enrolmen pelajar", en: "student enrolment", unit: { ms: "pelajar", en: "students" }, pct: false },
    ambilan: { ms: "ambilan pelajar baharu", en: "new student intake", unit: { ms: "pelajar", en: "students" }, pct: false },
    graduan: { ms: "bilangan graduan", en: "number of graduates", unit: { ms: "graduan", en: "graduates" }, pct: false },
    pensyarah: { ms: "bilangan pensyarah", en: "number of lecturers", unit: { ms: "orang", en: "people" }, pct: false },
    ge: { ms: "kebolehpasaran graduan (GE)", en: "graduate employability (GE)", unit: { ms: "%", en: "%" }, pct: true }
  };
  var JENIS = {
    semua: { ms: "politeknik dan kolej komuniti", en: "polytechnics and community colleges" },
    politeknik: { ms: "politeknik", en: "polytechnics" },
    kk: { ms: "kolej komuniti", en: "community colleges" }
  };
  var STATES = [["Johor"], ["Kedah"], ["Kelantan"], ["Melaka", "malacca"], ["Negeri Sembilan", "n9", "n\\. sembilan"],
    ["Pahang"], ["Perak"], ["Perlis"], ["Pulau Pinang", "penang", "p\\. pinang"], ["Sabah"], ["Sarawak"],
    ["Selangor"], ["Terengganu"], ["Kuala Lumpur", "kl", "wp kuala lumpur"]];
  var FIELDS = [["Kejuruteraan Awam dan Alam Bina", "awam", "civil", "alam bina"], ["Kejuruteraan Elektrik", "elektrik", "electrical", "elektronik"],
    ["Kejuruteraan Mekanikal", "mekanikal", "mechanical"], ["Pengurusan dan Perdagangan", "perdagangan", "perniagaan", "commerce", "business", "akaun"],
    ["Pengkomputeran", "pengkomputeran", "komputer", "computing", "teknologi maklumat", "\\bit\\b", "\\bict\\b"],
    ["Perkhidmatan", "perkhidmatan", "pelancongan", "hospitaliti", "services", "tourism", "kulinari"],
    ["Reka Bentuk dan Kreatif", "reka bentuk", "kreatif", "design", "creative", "animasi"],
    ["Agroteknologi dan Bio-industri", "agro", "bio", "pertanian", "agriculture"]];
  var LEVELS = [["Sarjana Muda", "sarjana muda", "ijazah", "degree", "bachelor"], ["Diploma Lanjutan", "diploma lanjutan", "advanced diploma"],
    ["Diploma", "diploma"], ["Sijil Eksklusif", "sijil eksklusif", "exclusive"], ["Sijil", "sijil", "certificate"], ["Asasi", "asasi", "foundation"]];

  function fmt(v, pct) {
    if (pct) return (Math.round(v * 10) / 10).toFixed(1) + "%";
    return Math.round(v).toLocaleString("en-US");
  }
  function pctChange(cur, prev) { return prev ? Math.round((cur - prev) / prev * 1000) / 10 : null; }
  function signed(x) { return (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toLocaleString("en-US"); }

  function Engine(d) {
    this.d = d; this.rows = d.rows; this.sources = d.sources;
  }
  var P = Engine.prototype;

  P.where = function (f) { return this.rows.filter(function (r) { return Object.keys(f).every(function (k) { return r[k] === f[k]; }); }); };

  /* yearly series: [{year, value, rows:[...]}] sorted by year; 'semua' for pensyarah/ge is built here */
  P.series = function (metric, jenis) {
    var self = this, dim = metric === "ge" ? "trend" : "jumlah";
    if (jenis === "semua" && (metric === "pensyarah" || metric === "ge")) {
      if (metric === "ge") return [];  // no combined GE is published; never average two percentages
      var a = this.series(metric, "politeknik"), b = this.series(metric, "kk"), out = [];
      a.forEach(function (x) {
        var y = b.filter(function (z) { return z.year === x.year; })[0];
        if (y) out.push({ year: x.year, value: x.value + y.value, rows: x.rows.concat(y.rows), computed: true });
      });
      return out;
    }
    return this.where({ metric: metric, dimension: dim, jenis: jenis })
      .map(function (r) { return { year: r.year, value: r.value, rows: [r] }; })
      .sort(function (a, b) { return a.year - b.year; });
  };
  P.at = function (s, year) { return s.filter(function (x) { return x.year === year; })[0]; };

  P.breakdown = function (metric, dim, jenis, year) {
    var rows = this.where({ metric: metric, dimension: dim, jenis: jenis });
    if (!rows.length && jenis === "semua") {
      var a = this.breakdown(metric, dim, "politeknik", year), b = this.breakdown(metric, dim, "kk", year);
      if (!a.rows.length || !b.rows.length) return a.rows.length ? a : b;  // only one type publishes it
      if (a.year !== b.year || dim === "institusi" || metric === "ge") return { year: null, rows: [] };
      var sum = {};
      a.rows.concat(b.rows).forEach(function (r) {
        var s = sum[r.key] || (sum[r.key] = { metric: metric, dimension: dim, key: r.key, jenis: "semua", year: a.year, value: 0,
          unit: r.unit, source: r.source, page: r.page, method: "dikira", parts: [] });
        s.value += r.value; s.parts.push(r);
      });
      return { year: a.year, jenis: "semua", rows: Object.keys(sum).map(function (k) { return sum[k]; }).sort(function (x, y) { return y.value - x.value; }) };
    }
    if (!rows.length) return { year: null, rows: [] };
    if (!year || !rows.some(function (r) { return r.year === year; })) year = Math.max.apply(null, rows.map(function (r) { return r.year; }));
    rows = rows.filter(function (r) { return r.year === year; }).sort(function (a, b) { return b.value - a.value; });
    return { year: year, jenis: jenis, rows: rows };
  };

  P.trendWord = function (metric, cur, old) {
    if (old == null) return null;
    var stable = METRICS[metric].pct ? Math.abs(cur - old) < 1 : Math.abs(pctChange(cur, old)) < 3;
    var w = stable ? ["stabil", "stable"] : cur > old ? ["meningkat", "rising"] : ["menurun", "falling"];
    return { ms: w[0], en: w[1] };
  };

  function sentence(ms, en, rows) { return { ms: ms, en: en, rows: (rows || []).filter(Boolean) }; }

  function changeSentence(m, cur, base, label) {
    var M = METRICS[m];
    if (!base) return null;
    var d = cur.value - base.value, rows = cur.rows.concat(base.rows);
    if (M.pct) {
      var pp = Math.round(d * 10) / 10;
      if (pp === 0) return sentence("Sama dengan " + base.year + " (" + fmt(base.value, true) + ").",
        "Same as " + base.year + " (" + fmt(base.value, true) + ").", rows);
      return sentence((pp > 0 ? "Naik " : "Turun ") + Math.abs(pp).toFixed(1) + " mata peratus berbanding " + base.year + " (" + fmt(base.value, true) + ")" + (label ? label.ms : "") + ".",
        (pp > 0 ? "Up " : "Down ") + Math.abs(pp).toFixed(1) + " percentage points from " + base.year + " (" + fmt(base.value, true) + ")" + (label ? label.en : "") + ".", rows);
    }
    var p = pctChange(cur.value, base.value);
    if (d === 0) return sentence("Sama dengan " + base.year + ".", "Same as " + base.year + ".", rows);
    return sentence((d > 0 ? "Naik " : "Turun ") + fmt(Math.abs(d)) + " (" + Math.abs(p).toFixed(1) + "%) berbanding " + base.year + " (" + fmt(base.value) + ")" + (label ? label.ms : "") + ".",
      (d > 0 ? "Up " : "Down ") + fmt(Math.abs(d)) + " (" + Math.abs(p).toFixed(1) + "%) from " + base.year + " (" + fmt(base.value) + ")" + (label ? label.en : "") + ".", rows);
  }

  /* closest earlier year at or before target, so "5 years ago" still works when a year is missing */
  function before(s, year) {
    var c = s.filter(function (x) { return x.year <= year; });
    return c.length ? c[c.length - 1] : null;
  }

  /* plain-words sentences for one metric: latest, vs previous year, vs 5 years ago, high/low, share, trend */
  P.narrate = function (metric, jenis) {
    var M = METRICS[metric], J = JENIS[jenis], s = this.series(metric, jenis), out = [];
    if (!s.length) return { metric: metric, jenis: jenis, series: s, sentences: [sentence(
      "Data " + M.ms + " untuk " + J.ms + " bersama tidak diterbitkan; pilih politeknik atau kolej komuniti.",
      "No combined " + M.en + " is published for " + J.en + "; choose polytechnics or community colleges.")] };
    var cur = s[s.length - 1], prev = before(s, cur.year - 1), old = before(s, cur.year - 5);
    out.push(sentence("Pada " + cur.year + ", " + M.ms + " " + J.ms + " ialah " + fmt(cur.value, M.pct) + (M.pct ? "" : " " + M.unit.ms) + ".",
      "In " + cur.year + ", " + M.en + " at " + J.en + " was " + fmt(cur.value, M.pct) + (M.pct ? "" : " " + M.unit.en) + ".", cur.rows));
    var c1 = changeSentence(metric, cur, prev);
    if (c1) out.push(c1);
    if (old && old !== prev) {
      var lab = old.year !== cur.year - 5 ? { ms: ", tahun terdekat yang ada", en: ", the nearest year available" } : null;
      out.push(changeSentence(metric, cur, old, lab));
    }
    // highest / lowest
    var hl = this.highLow(metric, jenis);
    if (hl) out.push(hl);
    // share
    var sh = this.share(metric, jenis, cur.year);
    if (sh) out.push(sh);
    // trend word over the last 5 years
    var tw = this.trendWord(metric, cur.value, old && old.value);
    if (tw) out.push(sentence("Trend " + (cur.year - old.year) + " tahun (" + old.year + "–" + cur.year + "): " + tw.ms + ".",
      (cur.year - old.year) + "-year trend (" + old.year + "–" + cur.year + "): " + tw.en + ".", cur.rows.concat(old.rows)));
    return { metric: metric, jenis: jenis, series: s, sentences: out, trend: tw };
  };

  P.highLow = function (metric, jenis) {
    var M = METRICS[metric];
    if (metric === "ge") {
      var b = this.breakdown("ge", "institusi", "politeknik");
      if (!b.rows.length) return null;
      var hi = b.rows[0], lo = b.rows[b.rows.length - 1];
      return sentence("GE politeknik " + b.year + " paling tinggi: " + hi.key + " (" + fmt(hi.value, true) + "); paling rendah: " + lo.key + " (" + fmt(lo.value, true) + ").",
        "Highest polytechnic GE in " + b.year + ": " + hi.key + " (" + fmt(hi.value, true) + "); lowest: " + lo.key + " (" + fmt(lo.value, true) + ").", [hi, lo]);
    }
    if (metric === "pensyarah") {
      if (jenis === "semua") return null;
      var q = this.breakdown("pensyarah", "kelayakan", jenis);
      if (!q.rows.length) return null;
      var tot = q.rows.reduce(function (a, r) { return a + r.value; }, 0), top = q.rows[0];
      return sentence("Kelayakan paling ramai dalam kalangan pensyarah " + JENIS[jenis].ms + " (" + q.year + "): " + top.key + ", " + fmt(top.value) + " orang (" + Math.round(top.value / tot * 100) + "%).",
        "Most common lecturer qualification at " + JENIS[jenis].en + " (" + q.year + "): " + top.key + ", " + fmt(top.value) + " people (" + Math.round(top.value / tot * 100) + "%).", [top]);
    }
    var n = this.breakdown(metric, "negeri", jenis);
    if (!n.rows.length) return null;
    var h = n.rows[0], l = n.rows[n.rows.length - 1];
    return sentence("Mengikut negeri (" + n.year + "), paling ramai di " + h.key + " (" + fmt(h.value) + ") dan paling sedikit di " + l.key + " (" + fmt(l.value) + ").",
      "By state (" + n.year + "), the most are in " + h.key + " (" + fmt(h.value) + ") and the fewest in " + l.key + " (" + fmt(l.value) + ").", [h, l]);
  };

  P.share = function (metric, jenis, year) {
    if (METRICS[metric].pct) return null;
    var all = this.at(this.series(metric, "semua"), year), poli = this.at(this.series(metric, "politeknik"), year);
    if (!all || !poli) return null;
    if (jenis === "kk") {
      var kk = this.at(this.series(metric, "kk"), year);
      var p = Math.round(kk.value / all.value * 100);
      return sentence("Kolej komuniti memegang " + p + "% daripada " + METRICS[metric].ms + " pada " + year + ".",
        "Community colleges hold " + p + "% of " + METRICS[metric].en + " in " + year + ".", kk.rows.concat(all.rows));
    }
    var q = Math.round(poli.value / all.value * 100);
    return sentence("Politeknik memegang " + q + "% daripada " + METRICS[metric].ms + " pada " + year + ".",
      "Polytechnics hold " + q + "% of " + METRICS[metric].en + " in " + year + ".", poli.rows.concat(all.rows));
  };

  /* 'Ringkasan tahunan': five sentences about the latest year */
  P.summary = function () {
    var self = this, out = [];
    ["enrolmen", "ambilan", "graduan"].forEach(function (m) {
      var s = self.series(m, "semua"), cur = s[s.length - 1], prev = before(s, cur.year - 1);
      var p = self.at(self.series(m, "politeknik"), cur.year), k = self.at(self.series(m, "kk"), cur.year);
      var c = changeSentence(m, cur, prev);
      out.push(sentence(cap(METRICS[m].ms) + " " + cur.year + ": " + fmt(cur.value) + " (politeknik " + fmt(p.value) + ", kolej komuniti " + fmt(k.value) + "). " + c.ms,
        cap(METRICS[m].en) + " " + cur.year + ": " + fmt(cur.value) + " (polytechnics " + fmt(p.value) + ", community colleges " + fmt(k.value) + "). " + c.en,
        cur.rows.concat(prev.rows)));
    });
    var gp = this.series("ge", "politeknik"), gk = this.series("ge", "kk"), a = gp[gp.length - 1], b = gk[gk.length - 1];
    out.push(sentence("Kebolehpasaran graduan " + a.year + ": politeknik " + fmt(a.value, true) + ", kolej komuniti " + fmt(b.value, true) + ".",
      "Graduate employability " + a.year + ": polytechnics " + fmt(a.value, true) + ", community colleges " + fmt(b.value, true) + ".", a.rows.concat(b.rows)));
    var portal = this.where({ metric: "enrolmen", dimension: "portal", jenis: "semua" })[0];
    var n = this.breakdown("enrolmen", "negeri", "semua");
    out.push(sentence("Negeri paling ramai pelajar (" + n.year + "): " + n.rows[0].key + " (" + fmt(n.rows[0].value) + "). Angka terkini portal ambilan: " + fmt(portal.value) + " pelajar (data sehingga 30 Jun 2026).",
      "State with the most students (" + n.year + "): " + n.rows[0].key + " (" + fmt(n.rows[0].value) + "). Latest admissions-portal figure: " + fmt(portal.value) + " students (data as of 30 Jun 2026).",
      [n.rows[0], portal]));
    return out;
  };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- Tanya Statistik: rule-based question parser ---------- */
  function has(q, re) { return new RegExp(re, "i").test(q); }
  function pick(q, list) {
    for (var i = 0; i < list.length; i++) {
      for (var j = 0; j < list[i].length; j++) {
        var w = list[i][j];
        if (new RegExp("(^|[^a-z])" + (w.indexOf("\\") >= 0 ? w : w.toLowerCase()) + "([^a-z]|$)", "i").test(q)) return list[i][0];
      }
    }
    return null;
  }
  function pickAll(q, list) {
    var found = [];
    list.forEach(function (it) {
      it.forEach(function (w) {
        var re = new RegExp("(^|[^a-z])" + (w.indexOf("\\") >= 0 ? w : w.toLowerCase()) + "([^a-z]|$)", "i");
        var m = re.exec(q);
        if (m && found.every(function (f) { return f.v !== it[0]; })) found.push({ v: it[0], i: m.index });
      });
    });
    return found.sort(function (a, b) { return a.i - b.i; }).map(function (f) { return f.v; });
  }

  P.parse = function (text) {
    var q = " " + String(text || "").toLowerCase().replace(/[?!.,]/g, " ") + " ";
    var r = { text: text, metric: null, jenis: null, dim: null, keys: [], years: [], op: "value" };
    if (has(q, "kebolehpasaran|\\bge\\b|employab|marketab|kebolehdapatan")) r.metric = "ge";
    else if (has(q, "pensyarah|lecturer|staf akademik|tenaga pengajar")) r.metric = "pensyarah";
    else if (has(q, "graduan|lulusan|graduat|output|keluaran")) r.metric = "graduan";
    else if (has(q, "ambilan|kemasukan|intake|pelajar baharu|new student")) r.metric = "ambilan";
    else if (has(q, "pelajar|enrolmen|enrolment|enrollment|student|murid")) r.metric = "enrolmen";
    var poli = has(q, "politeknik|\\bpoli\\b|polytechnic"), kk = has(q, "kolej komuniti|\\bkk\\b|community college");
    r.jenis = poli && kk ? "semua" : poli ? "politeknik" : kk ? "kk" : null;
    var ys = (q.match(/\b(19[6-9]\d|20[0-3]\d)\b/g) || []).map(Number);
    r.years = ys;
    var states = pickAll(q, STATES), fields = pickAll(q, FIELDS);
    var gender = has(q, "lelaki|perempuan|jantina|gender|\\bmale\\b|female|wanita");
    var level = pick(q, LEVELS);
    if (has(q, "paling (tinggi|ramai|banyak|besar)|tertinggi|teramai|terbanyak|highest|most|largest|top")) r.op = "max";
    else if (has(q, "paling (rendah|sedikit|kecil|kurang)|terendah|tersedikit|lowest|least|fewest|smallest")) r.op = "min";
    else if (has(q, "bandingkan|banding|berbanding|compare|\\bvs\\b|versus")) r.op = "compare";
    else if (has(q, "trend|aliran|perubahan|over time|sejak|from \\d{4}|hingga|sehingga|until") || ys.length >= 2) r.op = "trend";
    if (states.length) { r.dim = "negeri"; r.keys = states; }
    else if (fields.length) { r.dim = "bidang"; r.keys = fields; }
    else if (gender) { r.dim = "jantina"; r.keys = has(q, "perempuan|female|wanita") && !has(q, "lelaki|\\bmale\\b") ? ["Perempuan"] : has(q, "lelaki|\\bmale\\b") && !has(q, "perempuan|female") ? ["Lelaki"] : []; }
    else if (has(q, "negeri|state")) r.dim = "negeri";
    else if (has(q, "bidang|field")) r.dim = "bidang";
    else if (has(q, "(politeknik|kolej|institusi|polytechnic|college) (mana|apa)|which (polytechnic|college|institution)|institusi")) r.dim = "institusi";
    else if (level && !(r.metric === "pensyarah")) { r.dim = "peringkat"; r.keys = [level]; }
    else if (has(q, "peringkat|level")) r.dim = "peringkat";
    if (r.op === "compare" && !r.keys.length && poli && kk) r.dim = "jenis";
    var offTopic = has(q, "yuran|\\bfee|gaji|salary|biasiswa|scholarship|\\bkos\\b|\\bcost|harga|elaun|ptptn|asrama|hostel");
    if (offTopic) { r.metric = null; r.offTopic = true; return r; }
    if (!r.metric && (r.dim === "negeri" || r.dim === "bidang" || r.dim === "jantina")) r.metric = "enrolmen";
    if (!r.metric && has(q, "berapa (buah )?(politeknik|kolej|institusi)|bilangan (politeknik|kolej|institusi)|how many (polytechnics|colleges|institutions)")) r.metric = "institusi";
    if (!r.jenis) r.jenis = r.metric === "ge" ? "politeknik" : "semua";
    if (r.dim === "jantina") r.metric = r.metric === "pensyarah" ? "jantina_pensyarah" : "jantina";
    return r;
  };

  function src(rows) { return rows; }
  function noData(self, why, en) {
    return { ok: false, ms: "Data tiada. " + why, en: "No data. " + en, rows: [],
      closest: ["Berapa pelajar politeknik 2025?", "Trend graduan 2019 hingga 2025", "Negeri mana paling ramai pelajar kolej komuniti?", "GE kolej komuniti 2025", "Bilangan pensyarah politeknik"] };
  }

  P.answer = function (text) {
    var p = this.parse(text), self = this;
    var res = this._answer(p);
    res.parsed = p;
    return res;
  };

  P._answer = function (p) {
    var self = this;
    if (!p.metric && /yuran|fee/i.test(p.text || "")) return noData(this, "Yuran: belum disediakan oleh JPPKK. Statistik ini hanya meliputi pelajar, ambilan, graduan, pensyarah dan GE.",
      "Fees: not yet published by JPPKK. These statistics cover students, intake, graduates, lecturers and GE only.");
    if (!p.metric) return noData(this, "Soalan ini tiada dalam data yang kami ada. Data yang ada: enrolmen pelajar, ambilan, graduan, pensyarah, kebolehpasaran graduan (GE), bilangan institusi; mengikut tahun, negeri, politeknik/kolej komuniti, peringkat, bidang dan jantina.",
      "This question is not in our data. Available: enrolment, intake, graduates, lecturers, graduate employability (GE), number of institutions; by year, state, polytechnic/college, level, field and gender.");
    if (p.metric === "institusi") return this.institutions();
    var M = METRICS[p.metric] || METRICS.enrolmen, J = JENIS[p.jenis];
    // gender
    if (p.metric === "jantina" || p.metric === "jantina_pensyarah") {
      var jenis = p.jenis === "semua" ? "politeknik" : p.jenis;
      var g = this.breakdown(p.metric, "jantina", jenis, p.years[0]);
      if (!g.rows.length) return noData(this, "Pecahan jantina tidak diterbitkan untuk pilihan ini.", "No gender split is published for this choice.");
      var who = p.metric === "jantina" ? ["pelajar", "students"] : ["pensyarah", "lecturers"];
      var l = g.rows.filter(function (r) { return r.key === "Lelaki"; })[0], f = g.rows.filter(function (r) { return r.key === "Perempuan"; })[0];
      var note = p.jenis === "semua" ? { ms: " (Pecahan jantina diterbitkan berasingan; ini politeknik.)", en: " (Gender is published separately; this is polytechnics.)" } : { ms: "", en: "" };
      return { ok: true, ms: "Pada " + g.year + ", " + fmt(l.value, true) + " " + who[0] + " " + JENIS[jenis].ms + " lelaki dan " + fmt(f.value, true) + " perempuan." + note.ms,
        en: "In " + g.year + ", " + fmt(l.value, true) + " of " + JENIS[jenis].en + " " + who[1] + " were male and " + fmt(f.value, true) + " female." + note.en,
        rows: [l, f], chart: { type: "hbar", pct: true, items: [{ label: "Lelaki", value: l.value }, { label: "Perempuan", value: f.value }] } };
    }
    var s = this.series(p.metric, p.jenis);
    if (!s.length) return noData(this, "Tiada angka gabungan " + M.ms + " untuk politeknik dan kolej komuniti. Cuba: '" + M.ms + " politeknik' atau '" + M.ms + " kolej komuniti'.",
      "No combined " + M.en + " is published. Try polytechnics or community colleges.");
    var first = s[0].year, last = s[s.length - 1].year;
    var missing = p.years.filter(function (y) { return !self.at(s, y); });
    // breakdown questions
    if (p.dim && p.dim !== "jenis") {
      var dimRows = p.dim === "institusi" && p.metric === "ge" ? this.breakdown("ge", "institusi", "politeknik", p.years[0])
        : this.breakdown(p.metric, p.dim, p.jenis, p.years[0]);
      if (dimRows.jenis && dimRows.jenis !== p.jenis) { p.jenis = dimRows.jenis; J = JENIS[p.jenis]; }
      if (!dimRows.rows.length) {
        return noData(this, "Pecahan '" + p.dim + "' untuk " + M.ms + " " + J.ms + " tidak diterbitkan. Yang ada: " + this.dimsFor(p.metric, p.jenis).join(", ") + ".",
          "No '" + p.dim + "' breakdown is published for " + M.en + ". Available: " + this.dimsFor(p.metric, p.jenis).join(", ") + ".");
      }
      var yr = dimRows.year, rows = dimRows.rows, total = rows.reduce(function (a, r) { return a + r.value; }, 0);
      var yearNote = p.years[0] && p.years[0] !== yr ? { ms: " (Pecahan ini hanya ada untuk " + yr + ".)", en: " (This breakdown exists only for " + yr + ".)" } : { ms: "", en: "" };
      var dimName = { negeri: ["negeri", "state"], bidang: ["bidang", "field"], peringkat: ["peringkat", "level"], institusi: ["institusi", "institution"] }[p.dim];
      var items = rows.map(function (r) { return { label: r.key, value: r.value }; });
      var chart = { type: "hbar", pct: M.pct, items: items.slice(0, 15), highlight: p.keys };
      if (p.op === "max" || p.op === "min") {
        var r0 = p.op === "max" ? rows[0] : rows[rows.length - 1];
        var shareTxt = M.pct ? "" : " (" + Math.round(r0.value / total * 100) + "% daripada jumlah)";
        var shareEn = M.pct ? "" : " (" + Math.round(r0.value / total * 100) + "% of the total)";
        chart.highlight = [r0.key];
        return { ok: true, ms: cap(dimName[0]) + " dengan " + M.ms + " " + J.ms + " paling " + (p.op === "max" ? (M.pct ? "tinggi" : "ramai") : (M.pct ? "rendah" : "sedikit")) + " pada " + yr + ": " + r0.key + ", " + fmt(r0.value, M.pct) + (M.pct ? "" : " " + M.unit.ms) + shareTxt + "." + yearNote.ms,
          en: "The " + dimName[1] + " with the " + (p.op === "max" ? "highest" : "lowest") + " " + M.en + " at " + J.en + " in " + yr + ": " + r0.key + ", " + fmt(r0.value, M.pct) + (M.pct ? "" : " " + M.unit.en) + shareEn + "." + yearNote.en,
          rows: [r0], chart: chart };
      }
      var picked = p.keys.length ? rows.filter(function (r) { return p.keys.indexOf(r.key) >= 0; }) : [];
      if (p.keys.length && !picked.length) return noData(this, "Tiada angka untuk " + p.keys.join(", ") + ".", "No figure for " + p.keys.join(", ") + ".");
      if (picked.length >= 2 || (p.op === "compare" && picked.length)) {
        var a = picked[0], b = picked[1] || rows[0];
        var d = a.value - b.value;
        return { ok: true, ms: "Pada " + yr + ", " + M.ms + " " + J.ms + ": " + a.key + " " + fmt(a.value, M.pct) + ", " + b.key + " " + fmt(b.value, M.pct) + ". " + (d === 0 ? "Sama." : (d > 0 ? a.key : b.key) + " lebih " + (M.pct ? Math.abs(Math.round(d * 10) / 10) + " mata peratus" : fmt(Math.abs(d)) + " " + M.unit.ms) + ".") + yearNote.ms,
          en: "In " + yr + ", " + M.en + " at " + J.en + ": " + a.key + " " + fmt(a.value, M.pct) + ", " + b.key + " " + fmt(b.value, M.pct) + ". " + (d === 0 ? "Equal." : (d > 0 ? a.key : b.key) + " has " + (M.pct ? Math.abs(Math.round(d * 10) / 10) + " percentage points" : fmt(Math.abs(d)) + " " + M.unit.en) + " more.") + yearNote.en,
          rows: [a, b], chart: { type: "hbar", pct: M.pct, items: [{ label: a.key, value: a.value }, { label: b.key, value: b.value }], highlight: [a.key] } };
      }
      if (picked.length === 1) {
        var x = picked[0], rank = rows.indexOf(x) + 1;
        return { ok: true, ms: "Pada " + yr + ", " + M.ms + " " + J.ms + " di " + x.key + " ialah " + fmt(x.value, M.pct) + (M.pct ? "" : " " + M.unit.ms + " (" + Math.round(x.value / total * 100) + "% daripada jumlah, kedudukan " + rank + " daripada " + rows.length + ")") + "." + yearNote.ms,
          en: "In " + yr + ", " + M.en + " at " + J.en + " in " + x.key + " was " + fmt(x.value, M.pct) + (M.pct ? "" : " " + M.unit.en + " (" + Math.round(x.value / total * 100) + "% of the total, rank " + rank + " of " + rows.length + ")") + "." + yearNote.en,
          rows: [x], chart: chart };
      }
      return { ok: true, ms: "Pecahan " + M.ms + " " + J.ms + " mengikut " + dimName[0] + " (" + yr + "): paling tinggi " + rows[0].key + " (" + fmt(rows[0].value, M.pct) + "), paling rendah " + rows[rows.length - 1].key + " (" + fmt(rows[rows.length - 1].value, M.pct) + ")." + yearNote.ms,
        en: M.en + " at " + J.en + " by " + dimName[1] + " (" + yr + "): highest " + rows[0].key + " (" + fmt(rows[0].value, M.pct) + "), lowest " + rows[rows.length - 1].key + " (" + fmt(rows[rows.length - 1].value, M.pct) + ")." + yearNote.en,
        rows: [rows[0], rows[rows.length - 1]], chart: chart };
    }
    // compare polytechnic vs KK
    if (p.dim === "jenis" || (p.op === "compare" && p.jenis === "semua" && p.years.length < 2)) {
      var sp = this.series(p.metric, "politeknik"), sk = this.series(p.metric, "kk");
      var yy = p.years[0] && this.at(sp, p.years[0]) && this.at(sk, p.years[0]) ? p.years[0] : Math.min(sp[sp.length - 1].year, sk[sk.length - 1].year);
      var A = this.at(sp, yy), B = this.at(sk, yy);
      var ratio = M.pct ? null : Math.round(A.value / B.value * 10) / 10;
      return { ok: true, ms: "Pada " + yy + ", " + M.ms + ": politeknik " + fmt(A.value, M.pct) + ", kolej komuniti " + fmt(B.value, M.pct) + "." + (ratio ? " Politeknik kira-kira " + ratio + " kali ganda." : ""),
        en: "In " + yy + ", " + M.en + ": polytechnics " + fmt(A.value, M.pct) + ", community colleges " + fmt(B.value, M.pct) + "." + (ratio ? " Polytechnics have about " + ratio + " times as many." : ""),
        rows: A.rows.concat(B.rows), chart: { type: "hbar", pct: M.pct, items: [{ label: "Politeknik", value: A.value }, { label: "Kolej komuniti", value: B.value }] } };
    }
    var span = { ms: M.ms + " " + J.ms + " ada untuk " + first + "–" + last, en: M.en + " at " + J.en + " is available for " + first + "–" + last };
    if (missing.length && missing.length === p.years.length && p.op !== "trend") {
      var near = s.reduce(function (a, x) { return Math.abs(x.year - p.years[0]) < Math.abs(a.year - p.years[0]) ? x : a; }, s[0]);
      return { ok: false, ms: "Data tiada untuk " + missing.join(", ") + ". Data " + span.ms + ". Tahun terdekat: " + near.year + " = " + fmt(near.value, M.pct) + ".",
        en: "No data for " + missing.join(", ") + ". Data " + span.en + ". Nearest year: " + near.year + " = " + fmt(near.value, M.pct) + ".",
        rows: near.rows, closest: [], chart: { type: "bar", pct: M.pct, items: s.slice(-10).map(function (x) { return { label: String(x.year), value: x.value }; }), highlight: [String(near.year)] } };
    }
    if (p.op === "trend" || p.op === "compare" && p.years.length >= 2) {
      var y0 = p.years.length >= 2 ? Math.min.apply(null, p.years) : Math.max(first, last - 9), y1 = p.years.length >= 2 ? Math.max.apply(null, p.years) : last;
      var part = s.filter(function (x) { return x.year >= y0 && x.year <= y1; });
      if (part.length < 2) return noData(this, "Kurang daripada dua tahun data dalam julat ini. Data " + span.ms + ".", "Fewer than two years of data in this range. Data " + span.en + ".");
      var A0 = part[0], A1 = part[part.length - 1], tw = this.trendWord(p.metric, A1.value, A0.value);
      var hi = part.reduce(function (a, x) { return x.value > a.value ? x : a; }), lo = part.reduce(function (a, x) { return x.value < a.value ? x : a; });
      var ch = changeSentence(p.metric, A1, A0);
      var gapNote = part.length < (A1.year - A0.year + 1) ? { ms: " Sebahagian tahun tiada dalam sumber.", en: " Some years are missing in the source." } : { ms: "", en: "" };
      if (p.op === "compare") {
        return { ok: true, ms: cap(M.ms) + " " + J.ms + ": " + A0.year + " = " + fmt(A0.value, M.pct) + ", " + A1.year + " = " + fmt(A1.value, M.pct) + ". " + ch.ms,
          en: cap(M.en) + " at " + J.en + ": " + A0.year + " = " + fmt(A0.value, M.pct) + ", " + A1.year + " = " + fmt(A1.value, M.pct) + ". " + ch.en,
          rows: A0.rows.concat(A1.rows), chart: { type: "bar", pct: M.pct, items: [A0, A1].map(function (x) { return { label: String(x.year), value: x.value }; }) } };
      }
      return { ok: true, ms: "Trend " + M.ms + " " + J.ms + " " + A0.year + "–" + A1.year + ": " + tw.ms + ", daripada " + fmt(A0.value, M.pct) + " kepada " + fmt(A1.value, M.pct) + ". " + ch.ms + " Paling tinggi " + hi.year + " (" + fmt(hi.value, M.pct) + "), paling rendah " + lo.year + " (" + fmt(lo.value, M.pct) + ")." + gapNote.ms,
        en: M.en + " at " + J.en + " " + A0.year + "–" + A1.year + ": " + tw.en + ", from " + fmt(A0.value, M.pct) + " to " + fmt(A1.value, M.pct) + ". " + ch.en + " Highest " + hi.year + " (" + fmt(hi.value, M.pct) + "), lowest " + lo.year + " (" + fmt(lo.value, M.pct) + ")." + gapNote.en,
        rows: A0.rows.concat(A1.rows), chart: { type: "line", pct: M.pct, items: part.map(function (x) { return { label: String(x.year), value: x.value }; }) } };
    }
    if (p.op === "max" || p.op === "min") {
      var best = s.reduce(function (a, x) { return (p.op === "max" ? x.value > a.value : x.value < a.value) ? x : a; });
      return { ok: true, ms: "Tahun dengan " + M.ms + " " + J.ms + " paling " + (p.op === "max" ? "tinggi" : "rendah") + " (" + first + "–" + last + "): " + best.year + ", " + fmt(best.value, M.pct) + ".",
        en: "Year with the " + (p.op === "max" ? "highest" : "lowest") + " " + M.en + " at " + J.en + " (" + first + "–" + last + "): " + best.year + ", " + fmt(best.value, M.pct) + ".",
        rows: best.rows, chart: { type: "bar", pct: M.pct, items: s.slice(-12).map(function (x) { return { label: String(x.year), value: x.value }; }), highlight: [String(best.year)] } };
    }
    var y = p.years.length ? p.years[0] : last, cur = this.at(s, y), prev = before(s, y - 1);
    var c = changeSentence(p.metric, cur, prev);
    return { ok: true, ms: "Pada " + y + ", " + M.ms + " " + J.ms + " ialah " + fmt(cur.value, M.pct) + (M.pct ? "" : " " + M.unit.ms) + ". " + (c ? c.ms : ""),
      en: "In " + y + ", " + M.en + " at " + J.en + " was " + fmt(cur.value, M.pct) + (M.pct ? "" : " " + M.unit.en) + ". " + (c ? c.en : ""),
      rows: cur.rows.concat(prev ? prev.rows : []), chart: { type: "bar", pct: M.pct, items: s.filter(function (x) { return x.year <= y; }).slice(-8).map(function (x) { return { label: String(x.year), value: x.value }; }), highlight: [String(y)] } };
  };

  P.dimsFor = function (metric, jenis) {
    var dims = {};
    this.rows.forEach(function (r) { if (r.metric === metric && (r.jenis === jenis || jenis === "semua")) dims[r.dimension] = 1; });
    var names = { jumlah: "tahun", negeri: "negeri", institusi: "institusi", peringkat: "peringkat", bidang: "bidang", kelayakan: "kelayakan", trend: "tahun" };
    return Object.keys(dims).map(function (d) { return names[d]; }).filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; });
  };

  P.institutions = function () {
    var g = function (dim, j) { return this.where({ metric: "institusi", dimension: dim, jenis: j })[0]; }.bind(this);
    var a = g("portal", "politeknik"), b = g("portal", "kk"), c = g("direktori", "kk"), d = g("jumlah", "kk");
    var rows = [a, b, c].filter(Boolean);
    return { ok: true, ms: "Portal ambilan menyebut " + a.value + " politeknik dan " + b.value + " kolej komuniti, tetapi direktorinya menyenaraikan " + c.value + " kolej komuniti. Buku Informasi 2025 juga menyebut " + (d ? d.value : b.value) + ". Lihat 'Sumber & ketepatan data'.",
      en: "The admissions portal says " + a.value + " polytechnics and " + b.value + " community colleges, but its directory lists " + c.value + " colleges. Buku Informasi 2025 also says " + (d ? d.value : b.value) + ". See 'Sources & accuracy'.",
      rows: rows, chart: { type: "hbar", items: [{ label: "KK (portal)", value: b.value }, { label: "KK (direktori)", value: c.value }, { label: "Politeknik", value: a.value }] } };
  };

  /* source chip for a row: label + live URL (PDF #page=N, or the portal page) */
  P.chip = function (r) {
    var s = this.sources[r.source] || {};
    var page = r.page != null ? String(r.page) : "";
    var first = (page.match(/\d+/) || [""])[0];
    var label = s.title + (page ? ", h." + page.replace("+", ", ").replace("-", "–") : "");
    var href = s.kind === "pdf" && first ? s.url + "#page=" + first : s.url;
    return { label: label, href: href, method: r.method, draft: !!s.draft };
  };
  P.chips = function (rows) {
    var self = this, seen = {};
    var flat = [];
    rows.forEach(function (r) { (r.parts || [r]).forEach(function (x) { flat.push(x); }); });
    return flat.map(function (r) { return self.chip(r); }).filter(function (c) { if (seen[c.label]) return false; seen[c.label] = 1; return true; });
  };

  var loading = null;
  window.STAT = {
    METRICS: METRICS, JENIS: JENIS, pctChange: pctChange, fmt: fmt,
    load: function () {
      if (!loading) loading = fetch(DATA).then(function (r) { if (!r.ok) throw new Error("stats.json " + r.status); return r.json(); })
        .then(function (d) { return new Engine(d); });
      return loading;
    }
  };
})();
