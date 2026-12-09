/* Cari Program engine: grade parser, eligibility rules, ranking, distance and admissions timeline.
   Runs fully in the browser on static JSON (tools/prog_build_static.py). No server, no AI service, no IC number.

     const E = await CPEngine.load();
     E.parse("BM A, Sejarah C, Math B")        -> {grades:{"001":"A",...}, unknown:[...], hints:{state, interests}}
     E.check({grades, interests, q, state, town, level, qualification, gender, special_needs})
     E.timeline(new Date())

   Assumptions shown on screen: credit (kepujian) = C or better, pass (lulus) = E or better; the
   Sains/Teknikal/Vokasional subject group is a keyword heuristic. Results are guidance only.
*/
(function () {
  "use strict";
  var SCRIPT = document.currentScript && document.currentScript.src;
  var DATA = SCRIPT ? new URL("data/", SCRIPT).href : "data/";
  var ESEMAK = "https://ambilan.mypolycc.edu.my/esemak/index.asp";
  var EBORANG = "https://ambilan.mypolycc.edu.my/eborangv2/login.aspx";
  var MAPPING = "https://ambilan.mypolycc.edu.my/portalbpp2/index.asp?pg=mapping";
  var FEE = t("Yuran: belum disediakan oleh JPPKK", "Fees: not yet published by JPPKK");
  var GUIDANCE = t("Keputusan ini panduan sahaja (prototaip, peraturan tempatan). Semakan rasmi melalui e-Semak dan " +
    "permohonan melalui eBorang MyPOLYCC.", "This result is guidance only (prototype, local rules). Check officially " +
    "in e-Semak and apply through eBorang MyPOLYCC.");
  var ASSUMPTIONS = [
    t("Andaian: kepujian = gred C ke atas; lulus = gred E ke atas (portal tidak menyatakannya).",
      "Assumption: credit = grade C or better; pass = grade E or better (the portal does not state it)."),
    t("Andaian: senarai subjek Sains/Teknikal/Vokasional dibina daripada kata kunci; sahkan dengan JPPKK.",
      "Assumption: the Science/Technical/Vocational subject list is built from keywords; confirm with JPPKK.")];
  // ambilan portal notice 5 (ETAC 2024) and notice 2 (DBM10252 Basic Mathematics)
  var ETAC = t("Sejak Sesi II 2025/2026 (standard ETAC 2024), beberapa program kejuruteraan menerima gred D atau E " +
    "Matematik; pelajar perlu lulus kursus pengukuhan Basic Mathematics (DBM10252) pada semester pertama.",
    "Since Sesi II 2025/2026 (ETAC 2024 standard), some engineering programmes accept grade D or E in Mathematics; " +
    "students must pass the Basic Mathematics (DBM10252) bridging course in semester one.");
  var STATES = ["Johor", "Kedah", "Kelantan", "Kuala Lumpur", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis",
    "Pulau Pinang", "Sabah", "Sarawak", "Selangor", "Terengganu"];
  var QUALS = ["spm", "svm", "skm", "sijil", "diploma"];
  var ROUTE_KEYS = { svm: ["sijil vokasional malaysia", "svm"], skm: ["sijil kemahiran malaysia", "skm"],
    sijil: ["sijil politeknik", "sijil kolej komuniti", "sijil yang diiktiraf mqa"],
    diploma: ["peringkat diploma", "kelulusan diploma"] };
  var HINT_WORDS = { "Kejuruteraan": ["kejuruteraan", "engineering", "jurutera"], "ICT": ["ict", "komputer", "it", "computer"],
    "Perniagaan": ["perniagaan", "business", "perakaunan"], "Hospitaliti": ["hospitaliti", "hotel", "kulinari", "masak", "pelancongan"],
    "Reka Bentuk": ["reka bentuk", "design", "grafik", "fesyen"], "Agro": ["agro", "pertanian", "ternakan"],
    "Kecantikan": ["kecantikan", "beauty"], "Maritim": ["maritim", "kapal", "marine"] };

  function t(ms, en) { return { ms: ms, en: en }; }
  function fold(s) {
    return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
  }

  function Engine(d) {
    var self = this;
    this.progs = d.programmes; this.inst = d.institutions; this.dates = d.key_dates; this.S = d.subjects;
    this.scale = d.subjects.scale; this.rank = {};
    this.scale.forEach(function (g, i) { self.rank[g] = i; });
    this.subj = {};
    d.subjects.subjects.forEach(function (s) { self.subj[s.c] = s; });
    this.aliases = d.subjects.aliases;
    this.aliasKeys = Object.keys(this.aliases);
    this.stateWords = {};
    STATES.forEach(function (s) { self.stateWords[fold(s)] = s; });
    Object.assign(this.stateWords, { kl: "Kuala Lumpur", penang: "Pulau Pinang", "n sembilan": "Negeri Sembilan" });
    this.etac = this.progs.filter(function (p) {
      return p.spm && p.spm.some(function (c) { return c.type === "pass" && c.code === "003" && /Basic Mathematics/.test(c.note || ""); });
    }).map(function (p) { return p.key; });
    this.FEE = FEE; this.GUIDANCE = GUIDANCE; this.ASSUMPTIONS = ASSUMPTIONS; this.STATES = STATES;
    this.links = { esemak: ESEMAK, eborang: EBORANG, mapping: MAPPING };
  }

  /* ---------- subjects ---------- */
  Engine.prototype.name = function (code) {
    var s = this.subj[code];
    return s ? s.n.split("/")[0].trim() : code;
  };
  Engine.prototype.code = function (name) {
    var k = fold(name).replace(/^(subjek|subject|mata pelajaran|mp)\s+/, "");
    if (this.aliases[k]) return this.aliases[k];
    if (k.length <= 3) return null;
    var best = null, bestR = 0.84;  // close spelling (difflib-style ratio), e.g. "matematk"
    for (var i = 0; i < this.aliasKeys.length; i++) {
      var r = ratio(k, this.aliasKeys[i]);
      if (r >= bestR) { bestR = r; best = this.aliasKeys[i]; }
    }
    return best ? this.aliases[best] : null;
  };
  function ratio(a, b) {  // 2*LCS/(len a + len b); good enough for typo tolerance on short names
    if (Math.abs(a.length - b.length) > 4) return 0;
    var m = a.length, n = b.length, prev = new Array(n + 1).fill(0);
    for (var i = 1; i <= m; i++) {
      var cur = [0];
      for (var j = 1; j <= n; j++) cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
      prev = cur;
    }
    return 2 * prev[n] / (m + n);
  }

  /* ---------- parser ---------- */
  var PAIR = /([^\d,;\n:=|]+?)\s*[:=\-–]?\s*\b(A\+|A-|A|B\+|B|C\+|C|D|E|F|G)(?![\w+\-])/gi;
  Engine.prototype.isHint = function (seg) {
    var f = fold(seg);
    return !!this.stateWords[f] || Object.keys(HINT_WORDS).some(function (k) { return fold(k) === f; }) ||
      /\b(minat|di|negeri|saya|interest|in)\b/.test(f);
  };
  Engine.prototype.parse = function (text) {
    var self = this, grades = {}, unknown = [];
    String(text || "").slice(0, 2000).split(/[,;\n|]+/).forEach(function (seg) {
      if (!seg.trim()) return;
      var found = false, m;
      PAIR.lastIndex = 0;
      while ((m = PAIR.exec(seg))) {
        var nm = m[1].replace(/^[\s.\-–:]+|[\s.\-–:]+$/g, "").replace(/^(dan|and|&)\s+/i, ""), g = m[2].toUpperCase();
        if (!nm) continue;
        var c = self.code(nm);
        if (c) {
          found = true;
          if (!(c in grades) || self.rank[g] < self.rank[grades[c]]) grades[c] = g;
        } else if (!self.stateWords[fold(nm)] && !self.isHint(nm)) {
          unknown.push(nm + " " + g); found = true;
        }
      }
      if (!found && fold(seg) && !self.isHint(seg)) unknown.push(seg.trim());
    });
    return { grades: grades, unknown: unknown, hints: this.hints(text) };
  };
  Engine.prototype.hints = function (text) {
    var f = " " + fold(text) + " ", self = this, state = null;
    Object.keys(this.stateWords).forEach(function (k) { if (!state && k.length > 2 && f.indexOf(" " + k + " ") >= 0) state = self.stateWords[k]; });
    var interests = Object.keys(HINT_WORDS).filter(function (k) {
      return HINT_WORDS[k].some(function (w) { return f.indexOf(" " + w + " ") >= 0; });
    });
    return { state: state, interests: interests };
  };

  /* ---------- grade helpers ---------- */
  Engine.prototype.g = function (grades, code) {
    var codes = this.S.equiv[code] || [code];
    for (var i = 0; i < codes.length; i++) if (grades[codes[i]]) return grades[codes[i]];
    return null;
  };
  Engine.prototype.credit = function (g) { return !!g && this.rank[g] <= this.rank[this.S.credit_min]; };
  Engine.prototype.pass = function (g) { return !!g && this.rank[g] <= this.rank[this.S.pass_min]; };
  Engine.prototype.stv = function (c) { return !!(this.subj[c] && this.subj[c].stv); };
  function got(g) { return g ? t("anda dapat " + g, "you got " + g) : t("tiada keputusan dimasukkan", "no result entered"); }

  /* ---------- SPM rules ---------- */
  Engine.prototype.checkSpm = function (conds, grades, prof) {
    var self = this, r = { met: [], missing: [], checks: [], notes: [], gap: 0 }, P = this.S.pass_min;
    conds.forEach(function (c) {
      var g, nm, lab;
      switch (c.type) {
        case "citizen": r.checks.push(t("Warganegara Malaysia (perlu disemak)", "Malaysian citizen (to be checked)")); break;
        case "certificate":
          if (Object.keys(grades).length) r.met.push(t("Memiliki SPM atau setaraf", "Holds SPM or equivalent"));
          else { r.missing.push(t("Perlu keputusan SPM", "Needs SPM results")); r.gap += 2; }
          break;
        case "pass":
          g = self.g(grades, c.code); nm = self.name(c.code);
          if (self.pass(g)) r.met.push(t("Lulus " + nm + " (" + g + ")", "Pass in " + nm + " (" + g + ")"));
          else {
            r.missing.push(t("Perlu lulus " + nm + " (" + P + ") — " + got(g).ms, "Needs a pass in " + nm + " (" + P + ") — " + got(g).en));
            r.gap += 2;
          }
          if (/Basic Mathematics/.test(c.note || "")) r.notes.push(ETAC);
          break;
        case "pass_group":
          var hits = Object.keys(grades).filter(function (k) { return self.stv(k) && self.pass(grades[k]); });
          if (hits.length >= c.count) r.met.push(t("Lulus " + c.count + " subjek Sains/Teknikal/Vokasional (" + self.name(hits[0]) + ")",
            "Pass in " + c.count + " Science/Technical/Vocational subject (" + self.name(hits[0]) + ")"));
          else { r.missing.push(t("Perlu lulus " + c.count + " subjek Sains/Teknikal/Vokasional", "Needs a pass in " + c.count + " Science/Technical/Vocational subject")); r.gap += 2; }
          break;
        case "credits": r.gap += self.credits(c, grades, r); break;
        case "interview": r.checks.push(t("Lulus temu duga (perlu disemak)", "Pass an interview (to be checked)")); break;
        case "interview_or_portfolio": r.checks.push(t("Lulus temu duga atau hantar portfolio (perlu disemak)", "Pass an interview or submit a portfolio (to be checked)")); break;
        case "colour_blind_test": r.checks.push(t("Lulus ujian buta warna (perlu disemak)", "Pass a colour-blindness test (to be checked)")); break;
        case "gender":
          lab = c.value === "P" ? t("Calon perempuan sahaja", "Female applicants only") : t("Calon lelaki sahaja", "Male applicants only");
          if (prof.gender && prof.gender !== c.value) { r.missing.push(lab); r.gap += 3; }
          else if (prof.gender) r.met.push(lab);
          else r.checks.push(t(lab.ms + " (perlu disemak)", lab.en + " (to be checked)"));
          break;
        case "no_disability":
          lab = t("Tiada ketidakupayaan yang menyukarkan kerja amali", "No disability that hinders practical work");
          if (prof.special_needs) { r.missing.push(t(lab.ms + " — sila rujuk institusi", lab.en + " — please ask the institution")); r.gap += 3; }
          else r.checks.push(t(lab.ms + " (perlu disemak)", lab.en + " (to be checked)"));
          break;
        default:  // an unknown rule type is never passed silently
          r.checks.push(t("Syarat lain: " + (c.text || c.type) + " (perlu disemak)", "Other condition: " + (c.text || c.type) + " (to be checked)"));
      }
    });
    return r;
  };

  Engine.prototype.credits = function (c, grades, r) {
    var self = this, C = this.S.credit_min, gap = 0, slots = 0, used = {};
    var creds = Object.keys(grades).filter(function (k) { return self.credit(grades[k]); });
    var free = function () { return creds.filter(function (k) { return !used[k]; }); };
    var order = (c.must_include || []).slice().sort(function (a, b) { return kind(a) - kind(b); });
    function kind(m) { return m.code ? 0 : m.one_of ? 1 : 2; }
    order.forEach(function (m) {
      var hit, g, lab;
      if (m.code || m.one_of) {
        slots += 1;
        var codes = m.code ? (self.S.equiv[m.code] || [m.code]) : m.one_of.map(function (n) { return self.code(n); }).filter(Boolean);
        hit = codes.filter(function (k) { return creds.indexOf(k) >= 0 && !used[k]; })[0];
        lab = m.code ? self.name(m.code) : m.one_of.join(" / ");
        if (hit) {
          used[hit] = 1;
          r.met.push(t("Kepujian " + self.name(hit) + " (" + grades[hit] + ")", "Credit in " + self.name(hit) + " (" + grades[hit] + ")"));
        } else {
          g = codes.map(function (k) { return grades[k]; }).filter(Boolean).sort(function (a, b) { return self.rank[a] - self.rank[b]; })[0] || null;
          r.missing.push(m.code
            ? t("Perlu kredit " + lab + " (" + C + ") — " + got(g).ms, "Needs a credit in " + lab + " (" + C + ") — " + got(g).en)
            : t("Perlu kredit salah satu: " + lab + " (" + C + ") — " + got(g).ms, "Needs a credit in one of: " + lab + " (" + C + ") — " + got(g).en));
          gap += self.pass(g) ? 1 : 2;
        }
      } else if (m.group) {
        var n = m.count || 1;
        slots += n;
        var hits = free().filter(function (k) { return self.stv(k); })
          .sort(function (a, b) { return self.rank[grades[a]] - self.rank[grades[b]]; }).slice(0, n);
        hits.forEach(function (k) { used[k] = 1; });
        var names = hits.map(function (k) { return self.name(k); }).join(", ");
        if (hits.length >= n) r.met.push(t("Kepujian subjek Sains/Teknikal/Vokasional: " + names, "Credit in Science/Technical/Vocational: " + names));
        else {
          r.missing.push(t("Perlu kredit dalam " + (n - hits.length) + " subjek Sains/Teknikal/Vokasional (contoh: Sains, Fizik)",
            "Needs a credit in " + (n - hits.length) + " Science/Technical/Vocational subject (e.g. Science, Physics)"));
          gap += n - hits.length;
        }
      }
    });
    var need = Math.max(0, c.count - slots), have = free().length;
    if (have >= need) r.met.push(t("Sekurang-kurangnya " + c.count + " kepujian (anda ada " + creds.length + ")", "At least " + c.count + " credits (you have " + creds.length + ")"));
    else {
      r.missing.push(t("Perlu " + (need - have) + " lagi kepujian (" + C + ") — perlu " + c.count + ", anda ada " + creds.length,
        "Needs " + (need - have) + " more credit(s) (" + C + ") — needs " + c.count + ", you have " + creds.length));
      gap += need - have;
    }
    return gap;
  };

  /* ---------- one programme ---------- */
  Engine.prototype.evaluate = function (p, grades, prof) {
    var res = { met: [], missing: [], checks: [], notes: [], route: null, route_text: null, gap: 0, status: "not" };
    if (prof.qualification !== "spm") {
      var keys = ROUTE_KEYS[prof.qualification], r = p.other.filter(function (o) {
        var f = fold(o.raw);
        return f.indexOf("tidak dibuka") < 0 && keys.some(function (k) { return new RegExp("\\b" + fold(k) + "\\b").test(f); });
      })[0];
      if (r) {
        res.status = "almost"; res.route = r.route; res.route_text = r.raw;
        res.checks.push(t("Laluan " + r.route + ": syarat PNGK, kompeten dan bidang berkaitan perlu disemak",
          "Route " + r.route + ": GPA, competency and related-field conditions must be checked"));
      } else res.missing.push(t("Tiada laluan untuk kelayakan anda dalam syarat program ini", "No route for your qualification in this programme's requirements"));
      return res;
    }
    if (p.kat === "k" || p.kat === "kk") {  // Sijil Khas: students with special needs (OKU card)
      res.route = p.first.route;
      if (prof.special_needs) {
        res.status = "eligible";
        res.checks = p.first.raw.split("\n").filter(function (x) { return x.trim(); })
          .map(function (x) { return t(x + " (perlu disemak)", x + " (to be checked)"); });
      } else res.missing.push(t("Program khas untuk pelajar berkeperluan khas (" + (res.route || "OKU") + ")",
        "Special programme for students with special needs (" + (res.route || "OKU") + ")"));
      return res;
    }
    if (!p.spm) {
      res.route = p.routes.join(", ");
      res.missing.push(p.lg === "Sarjana Muda"
        ? t("Untuk lulusan Diploma; tiada laluan terus lepasan SPM", "For Diploma graduates; no direct route for SPM leavers")
        : t("Tiada laluan lepasan SPM dalam syarat program ini", "No SPM route in this programme's requirements"));
      return res;
    }
    var s = this.checkSpm(p.spm, grades, prof);
    Object.assign(res, s, { route: "Lepasan SPM" });
    if (prof.special_needs) res.checks.push(t("Pelajar berkeperluan khas: semak kemudahan dengan institusi", "Special needs: check support with the institution"));
    res.status = s.gap === 0 ? "eligible" : s.gap === 1 ? "almost" : "not";
    return res;
  };

  /* ---------- location ---------- */
  function hav(a, b) {
    var R = Math.PI / 180, dla = (b[0] - a[0]) * R, dlo = (b[1] - a[1]) * R;
    var h = Math.pow(Math.sin(dla / 2), 2) + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.pow(Math.sin(dlo / 2), 2);
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  }
  Engine.prototype.origin = function (state, town) {
    var all = Object.values(this.inst).filter(function (i) { return i.lat; });
    if (town) {
      var ft = fold(town), m = all.filter(function (i) { return fold(i.town) === ft; })[0];
      if (m) return [m.lat, m.lon];
    }
    if (state) {
      var ps = all.filter(function (i) { return i.state === state; });
      if (ps.length) return [ps.reduce(function (a, i) { return a + i.lat; }, 0) / ps.length, ps.reduce(function (a, i) { return a + i.lon; }, 0) / ps.length];
    }
    return null;
  };
  Engine.prototype.offered = function (p, here) {
    var self = this;
    return p.off.map(function (nm, n) {
      var i = self.inst[p.offIds[n]], row = { name: nm, short: null, state: null, town: null, website: null, distance_km: null };
      if (i) {
        Object.assign(row, { short: i.short, state: i.state, town: i.town, website: i.website, type: i.type });
        if (here && i.lat) row.distance_km = Math.round(hav(here, [i.lat, i.lon]));
      }
      return row;
    }).sort(function (a, b) { return (a.distance_km == null) - (b.distance_km == null) || (a.distance_km || 0) - (b.distance_km || 0); });
  };

  /* ---------- interests ---------- */
  Engine.prototype.interest = function (p, interests, qWords) {
    var s = 0;
    (interests || []).forEach(function (k) { s = Math.max(s, p.int[k] || 0); });
    if (qWords.length) {  // free text: share of query words found in the programme (prefix match for Malay affixes)
      var kw = " " + p.kw, hit = qWords.filter(function (w) { return kw.indexOf(" " + w.slice(0, Math.max(4, w.length - 2))) >= 0; }).length;
      s = Math.max(s, hit / qWords.length);
    }
    return s;
  };

  /* ---------- check ---------- */
  Engine.prototype.clean = function (b) {
    var self = this, grades = {}, errs = [];
    Object.keys(b.grades || {}).slice(0, 30).forEach(function (c) {
      var g = String(b.grades[c]).toUpperCase().trim();
      if (!self.subj[c]) errs.push("kod subjek tidak sah: " + c);
      else if (!(g in self.rank)) errs.push("gred tidak sah: " + g);
      else grades[c] = g;
    });
    var q = QUALS.indexOf(b.qualification) >= 0 ? b.qualification : "spm";
    return { grades: grades, errors: errs, prof: { qualification: q, gender: b.gender === "L" || b.gender === "P" ? b.gender : "",
      special_needs: !!b.special_needs, interests: (b.interests || []).slice(0, 12) },
      state: STATES.indexOf(b.state) >= 0 ? b.state : "", town: String(b.town || "").slice(0, 60),
      level: ["Asasi", "Sijil", "Diploma", "Sarjana Muda"].indexOf(b.level) >= 0 ? b.level : "", q: String(b.q || "").slice(0, 300) };
  };

  Engine.prototype.check = function (input) {
    var self = this, b = this.clean(input || {}), here = this.origin(b.state, b.town);
    var qWords = fold(b.q).split(" ").filter(function (w) { return w.length > 2; });
    var cards = this.progs.filter(function (p) { return !b.level || p.lg === b.level; }).map(function (p) {
      var ev = self.evaluate(p, b.grades, b.prof), off = self.offered(p, here);
      var near = off.filter(function (o) { return o.distance_km != null; })[0];
      return { key: p.key, id: p.id, kat: p.kat, level: p.level, level_group: p.lg, name: p.name, dept: p.dept,
        status: ev.status, met: ev.met, missing: ev.missing, checks: ev.checks, notes: ev.notes, route: ev.route,
        route_text: ev.route_text, gap: ev.gap, interest: Math.round(self.interest(p, b.prof.interests, qWords) * 1000) / 1000,
        distance_km: near ? near.distance_km : null, offered_at: off,
        states: Array.from(new Set(off.map(function (o) { return o.state; }).filter(Boolean))).sort(),
        duration: p.dur, wbl: p.wbl, january_intake: p.jan, careers: p.car, synopsis: p.syn, url: p.url, fee: FEE, alternatives: [] };
    });
    // an 'almost' card that misses the Maths credit points to the ETAC programmes that accept a D/E
    var ok = {};
    cards.forEach(function (c) { if (c.status === "eligible") ok[c.key] = c; });
    var alt = this.etac.filter(function (k) { return ok[k]; }).map(function (k) { return { key: k, name: ok[k].name }; });
    cards.forEach(function (c) {
      if (c.status === "almost" && c.missing.some(function (m) { return /kredit Matematik/.test(m.ms); })) {
        c.notes.push(ETAC); c.alternatives = alt.slice(0, 6);
      }
    });
    var rank = { eligible: 0, almost: 1, not: 2 };
    function score(c) { return c.interest * 100 - (c.distance_km == null ? 2000 : c.distance_km) / 20; }
    cards.sort(function (a, b) { return rank[a.status] - rank[b.status] || score(b) - score(a) || a.name.localeCompare(b.name); });
    var counts = { eligible: 0, almost: 0, not: 0 };
    cards.forEach(function (c) { counts[c.status]++; });
    return { guidance: GUIDANCE, assumptions: ASSUMPTIONS, fee: FEE, links: this.links, errors: b.errors,
      route_note: b.prof.qualification === "spm" ? null : t("Anda memilih laluan bukan SPM: syarat ditunjukkan sebagai teks rasmi; semak dengan alat Pemetaan Lulusan Selain SPM.",
        "You chose a non-SPM route: requirements are shown as the official text; check with the non-SPM mapping tool."),
      grades: b.grades, origin: { state: b.state || null, town: b.town || null, latlon: here }, counts: counts, results: cards };
  };

  /* ---------- timeline ---------- */
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function days(a, b) { return Math.round((Date.parse(a) - Date.parse(b)) / 864e5); }
  function rel(n) {
    if (n === 0) return t("hari ini", "today");
    if (n === 1) return t("esok", "tomorrow");
    if (n === -1) return t("semalam", "yesterday");
    return n > 0 ? t(n + " hari lagi", "in " + n + " days") : t(-n + " hari lalu", -n + " days ago");
  }
  function status(start, end, today) {
    var st = end < today ? "closed" : start <= today ? "open" : "upcoming";
    return { status: st, relative: rel(st === "upcoming" ? days(start, today) : st === "closed" ? days(end, today) : 0) };
  }
  var KEEP = { I: 1, II: 1, III: 1, SPM: 1, MYPOLYCC: 1 };
  function sentence(s) {
    var x = s.split(/\s+/).map(function (w) { return /\d/.test(w) || KEEP[w] ? w : w.toLowerCase(); }).join(" ");
    return x.charAt(0).toUpperCase() + x.slice(1);
  }
  function dateLabel(text, dt) {  // what a notice date is for, from the words just before it
    var i = text.indexOf(dt.split("\n")[0]), before = i >= 0 ? fold(text.slice(Math.max(0, i - 90), i)) : "", best = null, at = -1;
    [["permohonan", t("Permohonan", "Applications")], ["semakan penawaran semula", t("Semakan penawaran semula", "Re-offer results")],
      ["semakan keputusan", t("Semakan keputusan", "Results")], ["cetakan", t("Cetak surat tawaran", "Print offer letter")],
      ["pendaftaran", t("Pendaftaran", "Registration")]].forEach(function (k) {
      var p = before.lastIndexOf(k[0]);
      if (p > at) { at = p; best = k[1]; }
    });
    return best || t("Tarikh", "Date");
  }
  var SYS = { "eborangv2/login22627.aspx": "eBorang MyPOLYCC", "semakantawaran/polycc_semakan": "Semakan Tawaran",
    "Semakan Syarat Kelayakan": "e-Semak (Semakan Syarat Kelayakan)", "MOHON SEKARANG": "Pautan 'MOHON SEKARANG' (Matematik Pengukuhan)",
    "asimilasi/index.asp": "Laluan Asimilasi", "Pensijilan Micro-Credentials": "Micro-Credentials" };

  Engine.prototype.timeline = function (now) {
    var D = this.dates, today = iso(now || new Date());
    var steps = D.steps.map(function (s) { return Object.assign({}, s, status(s.start, s.end, today)); });
    var notices = (D.notices || []).filter(function (n) { return n.dates && n.dates.length; }).map(function (n) {
      var title = sentence(n.title);
      return { no: n.no, title: title, badge: n.badge, pengukuhan: /PENGUKUHAN/i.test(n.title),
        dates: n.dates.map(function (d) {
          return Object.assign({ text: d.text.replace(/\s+/g, " "), start: d.start, end: d.end, label: dateLabel(n.text, d.text) }, status(d.start, d.end, today));
        }) };
    });
    var events = [];
    notices.forEach(function (n) { n.dates.forEach(function (d) { events.push({ start: d.start, status: d.status, title: n.title + ": " + d.label.ms, title_en: n.title + ": " + d.label.en, date_text: d.text }); }); });
    steps.forEach(function (s) { events.push({ start: s.start, status: s.status, title: s.channel + ": " + s.step, title_en: s.channel + ": " + s.step, date_text: s.date_text }); });
    var open = events.filter(function (e) { return e.status === "open"; });
    var next = events.filter(function (e) { return e.status === "upcoming"; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0] || null;
    if (next) next.relative = rel(days(next.start, today));
    var closed = steps.filter(function (s) { return /^Saluran eBorang/.test(s.channel); }).every(function (s) { return s.status === "closed"; });
    var systems = (D.systems || []).filter(function (s) { return SYS[s.name]; }).map(function (s) { return { name: SYS[s.name], url: s.url }; });
    systems.push({ name: "Pemetaan Lulusan Selain SPM", url: MAPPING });
    var summary = t(
      "Hari ini " + today + ". " + (closed ? "Permohonan utama " + D.session + " telah ditutup. " : "") +
      (open.length ? "Dibuka sekarang: " + open.length + " langkah. " : "Tiada permohonan dibuka sekarang. ") +
      (next ? "Seterusnya: " + next.title + " (" + next.date_text + ", " + next.relative.ms + ")." : "Tarikh sesi seterusnya belum diumumkan di portal."),
      "Today is " + today + ". " + (closed ? "Main applications for " + D.session + " have closed. " : "") +
      (open.length ? "Open now: " + open.length + " step(s). " : "Nothing is open for applications right now. ") +
      (next ? "Next: " + next.title_en + " (" + next.date_text + ", " + next.relative.en + ")." : "Dates for the next session are not yet on the portal."));
    return { today: today, session: D.session, updated: D.updated, source: D.source, summary: summary, steps: steps,
      notices: notices, open_now: open, next: next, systems: systems, links: this.links,
      stale_buttons: closed ? (D.status_buttons || []).filter(function (b) { return b.status === "DIBUKA" && /eBorang/.test(b.label); }).map(function (b) { return b.label; }) : [],
      next_session: t("Tarikh Sesi I 2027/2028 belum diterbitkan di portal ambilan (data dikemas kini " + D.updated + ").",
        "Sesi I 2027/2028 dates are not yet published on the admissions portal (data updated " + D.updated + ").") };
  };

  var loading = null;
  window.CPEngine = {
    DATA: DATA,
    load: function () {
      if (!loading) {
        loading = Promise.all(["programmes", "institutions", "subjects", "key_dates"].map(function (n) {
          return fetch(DATA + n + ".json").then(function (r) { if (!r.ok) throw new Error(n + ".json " + r.status); return r.json(); });
        })).then(function (a) { return new Engine({ programmes: a[0], institutions: a[1], subjects: a[2], key_dates: a[3] }); });
      }
      return loading;
    }
  };
})();
