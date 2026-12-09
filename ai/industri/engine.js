/* Rakan Industri POLYCC engine: local rules only, runs in the browser over data/*.json (tools/ind_build.py).
   RI.load() -> Promise<Engine>.  E.match({sector, state, need}) ranks institutions with reasons;
   E.directory({q, sector, state, type, year}) filters partners; E.email(result, query, lang); E.parse(text). */
(function () {
  "use strict";
  var SCRIPT = document.currentScript && document.currentScript.src;
  var DATA = SCRIPT ? new URL("data/", SCRIPT).href : "data/";

  var NEEDS = [
    { id: "wbl", ms: "Latih pelajar / WBL / latihan industri", en: "Train students / WBL / industrial training", do_ms: "menempatkan pelajar untuk latihan industri / WBL", do_en: "host students for industrial training / WBL",
      types: ["wbl", "li", "ioc"], kw: /\bWBL\b|latih(an)? pelajar|latihan industri|pelatih|intern|praktikal|train(ing)? students|placement/i },
    { id: "upskill", ms: "Upskill / reskill pekerja", en: "Upskill / reskill employees", do_ms: "menaik taraf kemahiran pekerja kami", do_en: "upskill our employees",
      types: ["cert", "kerja", "cot"], kw: /upskill|reskill|kursus|pekerja|staf|latihan pekerja|employee|short course|sijil profesional|pensijilan/i },
    { id: "rnd", ms: "R&D / perundingan / CoT", en: "R&D / consultancy / CoT", do_ms: "menjalankan R&D atau perundingan teknikal", do_en: "run R&D or technical consultancy",
      types: ["cot", "mou", "moa", "loi"], kw: /R&D|R ?& ?D|penyelidikan|research|perundingan|consult|\bCoT\b|centre of technology|inovasi|innovation|prototaip|prototype/i },
    { id: "rekrut", ms: "Rekrut graduan", en: "Recruit graduates", do_ms: "merekrut graduan", do_en: "recruit graduates",
      types: ["li", "wbl", "kerja"], kw: /rekrut|recruit|graduan|graduate|ambil (kerja|pekerja)|hire|hiring|jawatan kosong|kerjaya|career/i }
  ];
  var STATES = ["Johor", "Kedah", "Kelantan", "Kuala Lumpur", "Melaka", "Negeri Sembilan", "Pahang", "Perak", "Perlis",
    "Pulau Pinang", "Sabah", "Sarawak", "Selangor", "Terengganu"];
  var STATE_ALIAS = { "penang": "Pulau Pinang", "pinang": "Pulau Pinang", "kl": "Kuala Lumpur", "malacca": "Melaka",
    "n9": "Negeri Sembilan", "nismilan": "Negeri Sembilan" };

  function km(a, b) {
    if (a == null || b == null || a.lat == null || b.lat == null) return null;
    var r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
    var h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return Math.round(12742 * Math.asin(Math.sqrt(h)));
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function has(a, x) { return a && a.indexOf(x) >= 0; }

  function Engine(d) {
    var self = this;
    this.partners = d.partners; this.links = d.links; this.insts = d.institutions; this.meta = d.meta;
    this.needs = NEEDS; this.states = STATES;
    this.P = {}; d.partners.forEach(function (p) { self.P[p.id] = p; });
    this.I = {}; d.institutions.forEach(function (i) { self.I[i.id] = i; });
    this.S = {}; d.meta.sectors.forEach(function (s) { self.S[s.id] = s; s.rx = s.kw ? new RegExp(s.kw, "i") : null; });
    this.T = {}; d.meta.types.forEach(function (t) { self.T[t.id] = t; });
    this.byInst = {}; this.byPartner = {};
    d.links.forEach(function (l) {
      if (l.inst) (self.byInst[l.inst] = self.byInst[l.inst] || []).push(l);
      (self.byPartner[l.partner] = self.byPartner[l.partner] || []).push(l);
    });
    this.centroid = {};
    STATES.forEach(function (s) {
      var pts = d.institutions.filter(function (i) { return i.state === s && i.lat != null; });
      if (pts.length) self.centroid[s] = { lat: pts.reduce(function (a, i) { return a + i.lat; }, 0) / pts.length,
        lon: pts.reduce(function (a, i) { return a + i.lon; }, 0) / pts.length };
    });
  }

  Engine.prototype.need = function (id) { return NEEDS.filter(function (n) { return n.id === id; })[0] || NEEDS[0]; };

  /* Free text ("syarikat semikonduktor di Pulau Pinang mahu latih pelajar WBL") -> {sector, state, need, rest}. */
  Engine.prototype.parse = function (text) {
    var t = String(text || ""), out = { sector: null, state: null, need: null }, best = 0, self = this;
    this.meta.sectors.forEach(function (s) {
      if (!s.rx) return;
      var m = t.match(new RegExp(s.kw, "gi")), n = m ? m.length : 0;
      if (n > best) { best = n; out.sector = s.id; }
    });
    var low = t.toLowerCase();
    STATES.forEach(function (s) { if (!out.state && low.indexOf(s.toLowerCase()) >= 0) out.state = s; });
    Object.keys(STATE_ALIAS).forEach(function (k) { if (!out.state && new RegExp("\\b" + k + "\\b").test(low)) out.state = STATE_ALIAS[k]; });
    NEEDS.forEach(function (n) { if (!out.need && n.kw.test(t)) out.need = n.id; });
    return out;
  };

  /* Rank institutions for a company. Every point comes with a reason the user can read. */
  Engine.prototype.match = function (q) {
    var self = this, sec = q.sector, need = this.need(q.need), home = this.centroid[q.state] || null, res = [];
    this.insts.forEach(function (i) {
      var score = 0, rel = 0, why = [], links = self.byInst[i.id] || [];
      var secLinks = links.filter(function (l) { var p = self.P[l.partner]; return p && p.sector === sec; });
      var secPartners = uniq(secLinks.map(function (l) { return l.partner; }));
      if (secPartners.length) {
        var pts = Math.min(secPartners.length, 4) * 3; score += pts; rel += pts;
        why.push({ ms: secPartners.length + " rakan industri sedia ada dalam sektor ini (" + secPartners.slice(0, 3).map(function (id) { return self.P[id].name; }).join(", ") + ")",
          en: secPartners.length + " existing industry partner(s) in this sector (" + secPartners.slice(0, 3).map(function (id) { return self.P[id].name; }).join(", ") + ")" });
      }
      var fit = secLinks.filter(function (l) { return l.types.some(function (t) { return has(need.types, t); }); });
      if (fit.length) {
        score += Math.min(fit.length, 3) * 1.5;
        var tt = uniq([].concat.apply([], fit.map(function (l) { return l.types.filter(function (t) { return has(need.types, t); }); })));
        why.push({ ms: "Sudah buat " + tt.map(function (t) { return self.T[t].ms; }).join(", ") + " dengan industri sektor ini",
          en: "Has done " + tt.map(function (t) { return self.T[t].en; }).join(", ") + " with industry in this sector" });
      }
      var progs = i.programmes.filter(function (p) { return has(p.sectors, sec); });
      if (progs.length) {
        var pp = Math.min(progs.length, 5) * 1.2 * (need.id === "rekrut" ? 1.6 : 1); score += pp; rel += pp;
        why.push({ ms: progs.length + " program berkaitan (" + progs.slice(0, 2).map(function (p) { return p.name; }).join("; ") + ")",
          en: progs.length + " related programme(s) (" + progs.slice(0, 2).map(function (p) { return p.name; }).join("; ") + ")" });
      }
      var wbl = progs.filter(function (p) { return p.wbl; });
      if (need.id === "wbl" && wbl.length) {
        score += Math.min(wbl.length, 2) * 2;
        why.push({ ms: wbl.length + " program berkaitan sudah ditawarkan secara WBL", en: wbl.length + " related programme(s) already run as WBL" });
      }
      var cots = i.cot.filter(function (c) { return has(c.sectors, sec); });
      if (cots.length) {
        var cp = need.id === "rnd" ? 8 : (need.id === "upskill" ? 4 : 2.5); score += cp; rel += cp;
        why.push({ ms: "Ada Centre of Technology: " + cots.map(function (c) { return c.name + " (" + c.rating + ")"; }).join("; "),
          en: "Has a Centre of Technology: " + cots.map(function (c) { return c.name + " (" + c.rating + ")"; }).join("; ") });
      }
      var iocs = i.ioc.filter(function (c) { return has(c.sectors, sec); });
      if (iocs.length) {
        var ip = need.id === "wbl" ? 3 : 2; score += ip; rel += ip;
        why.push({ ms: "Industry on Campus (IOC): " + iocs.map(function (c) { return c.niche_ms + " bersama " + c.industry; }).join("; "),
          en: "Industry on Campus (IOC): " + iocs.map(function (c) { return c.niche_en + " with " + c.industry; }).join("; ") });
      }
      if (!rel) return;
      if (need.id === "upskill" && i.type === "kk") {
        score += 1.5;
        why.push({ ms: "Kolej komuniti menawarkan kursus pendek dan pembelajaran sepanjang hayat", en: "Community colleges run short courses and lifelong learning" });
      }
      var d = home ? km(home, i) : null, near = (need.id === "wbl" || need.id === "rekrut") ? 12 : 8;  // students and graduates travel less
      if (q.state && i.state === q.state) {
        score += near; why.push({ ms: "Dalam negeri yang sama (" + i.state + ")", en: "Same state (" + i.state + ")" });
      } else if (d != null) {
        var dp = Math.max(0, (near - 2) * (1 - d / 300)); score += dp;
        if (dp >= 1) why.push({ ms: "Berhampiran: kira-kira " + d + " km dari " + q.state, en: "Nearby: about " + d + " km from " + q.state });
      }
      res.push({ inst: i, score: Math.round(score * 10) / 10, reasons: why, distance_km: d,
        partners: secPartners.map(function (id) { return self.P[id]; }), evidence: secLinks.concat(links.filter(function (l) { return secLinks.indexOf(l) < 0; })).slice(0, 8),
        programmes: progs, cot: cots, ioc: iocs, allCot: i.cot });
    });
    res.sort(function (a, b) { return b.score - a.score || (a.distance_km || 9999) - (b.distance_km || 9999) || a.inst.name.localeCompare(b.inst.name); });
    return res;
  };

  /* Draft enquiry e-mail (template, placeholders in [brackets]). */
  Engine.prototype.email = function (r, q, lang) {
    var i = r.inst, s = this.S[q.sector] || { ms: q.sector, en: q.sector }, n = this.need(q.need), en = lang === "en";
    var short = i.short || i.name, who = [];
    if (r.partners.length) who.push(en ? "has worked with " + r.partners.slice(0, 2).map(function (p) { return p.name; }).join(" and ")
      : "pernah bekerjasama dengan " + r.partners.slice(0, 2).map(function (p) { return p.name; }).join(" dan "));
    if (r.cot.length) who.push(en ? "runs the " + r.cot[0].name : "mempunyai " + r.cot[0].name);
    if (r.programmes.length) who.push(en ? "offers " + r.programmes[0].name : "menawarkan " + r.programmes[0].name);
    var subj = en ? "Industry collaboration enquiry: " + n.en + " (" + s.en + ")" : "Pertanyaan kerjasama industri: " + n.ms + " (" + s.ms + ")";
    var body = en ? [
      "To: The Director, " + i.name,
      "",
      "Dear Sir/Madam,",
      "",
      subj.toUpperCase(),
      "",
      "I am [name], [position] at [company name], a company in the " + s.en + " sector in " + (q.state || "[state]") + ".",
      "We would like to " + n.do_en + " together with " + short + ".",
      who.length ? "We understand that " + short + " " + who.join(", ") + "." : "",
      "",
      "Could you please let us know the right officer to contact (for example the Industry Liaison / Industrial Training unit) and the next steps?",
      "",
      "Thank you.",
      "",
      "[Name]", "[Position, company]", "[Phone / e-mail]"
    ] : [
      "Kepada: Pengarah, " + i.name,
      "",
      "Tuan/Puan,",
      "",
      subj.toUpperCase(),
      "",
      "Saya [nama], [jawatan] di [nama syarikat], sebuah syarikat dalam sektor " + s.ms + " di " + (q.state || "[negeri]") + ".",
      "Kami berminat untuk " + n.do_ms + " bersama " + short + ".",
      who.length ? "Kami difahamkan " + short + " " + who.join(", ") + "." : "",
      "",
      "Mohon jasa baik pihak tuan/puan memaklumkan pegawai yang boleh dihubungi (contohnya Unit Perhubungan dan Latihan Industri) serta langkah seterusnya.",
      "",
      "Sekian, terima kasih.",
      "",
      "[Nama]", "[Jawatan, syarikat]", "[Telefon / e-mel]"
    ];
    return { to: i.contact.email || "", subject: subj, body: body.filter(function (l, k, a) { return l !== "" || a[k - 1] !== ""; }).join("\n") };
  };

  /* Partner directory with filters. A partner matches when at least one of its links passes the link filters. */
  Engine.prototype.directory = function (f) {
    var self = this, q = (f.q || "").toLowerCase().trim();
    return this.partners.map(function (p) {
      if (f.sector && p.sector !== f.sector) return null;
      if (q && (p.name + " " + p.aliases.join(" ")).toLowerCase().indexOf(q) < 0) {
        var s = self.S[p.sector]; if (!(s && (s.ms + " " + s.en).toLowerCase().indexOf(q) >= 0)) return null;
      }
      var ls = (self.byPartner[p.id] || []).filter(function (l) {
        return (!f.state || l.state === f.state) && (!f.type || has(l.types, f.type)) && (!f.year || l.year === f.year);
      });
      return ls.length ? { partner: p, links: ls } : null;
    }).filter(Boolean);
  };

  Engine.prototype.stats = function () {
    var self = this, st = this.meta.stats, perInst = {};
    this.links.forEach(function (l) { if (l.inst) perInst[l.inst] = (perInst[l.inst] || 0) + 1; });
    var top = Object.keys(perInst).map(function (k) { return { inst: self.I[k], n: perInst[k] }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
    var agree = this.links.filter(function (l) { return l.types.some(function (t) { return t === "mou" || t === "moa" || t === "loi"; }); }).length;
    var mou = this.links.filter(function (l) { return has(l.types, "mou"); }).length;
    var sec = {};
    this.partners.forEach(function (p) { if (p.sector !== "other") sec[p.sector] = (sec[p.sector] || 0) + 1; });
    var secs = Object.keys(sec).map(function (k) { return { sector: self.S[k], n: sec[k] }; }).sort(function (a, b) { return b.n - a.n; });
    var news = this.partners.filter(function (p) { return (self.byPartner[p.id] || []).some(function (l) { return l.src === "news"; }); }).length;
    return { partners: this.partners.length, partners_news: news, links: this.links.length, mou: mou, agreements: agree,
      ioc: this.links.filter(function (l) { return has(l.types, "ioc"); }).length, cot: st.cot, posts: st.posts,
      top: top, sectors: secs, dates: st.dates };
  };

  var loading = null;
  window.RI = window.RI || {};
  window.RI.load = function () {
    if (!loading) {
      loading = Promise.all(["partners", "links", "institutions", "meta"].map(function (n) {
        return fetch(DATA + n + ".json").then(function (r) { if (!r.ok) throw new Error(n + ".json " + r.status); return r.json(); });
      })).then(function (a) { return new Engine({ partners: a[0], links: a[1], institutions: a[2], meta: a[3] }); });
    }
    return loading;
  };
})();
