/* Tanya Dokumen: JPPKK guideline library + Q&A with page citations. Runs fully in the browser
   (static hosting, local rules, no AI service).

   Retrieval: POLYCCSearch (shared BM25 + glossary + Malay stemming, /ai/kit/search.js) over source 'dokumen'.
   This layer re-ranks each page by how many of the question's own words it holds, boosts section headings
   and matching document titles, groups hits by document, quotes 1-3 passages verbatim and adds edition
   warnings from the document cards (data/cards.json, built by tools/docs_cards.py).
*/
(function () {
  "use strict";
  var SCRIPT = document.currentScript && document.currentScript.src;
  var HERE = SCRIPT ? new URL(".", SCRIPT).href : "";
  var CARDS_URL = HERE + "data/cards.json";
  var SEARCH_URL = HERE + "../kit/search.js";

  // ---------- rules ----------
  var QSTOP = ["bolehkah", "adakah", "apakah", "siapakah", "bagaimanakah", "berapakah", "bilakah", "manakah",
    "perlukah", "macam", "dibolehkah", "can", "may", "should", "must", "jppkk", "polycc"];
  var INTENT = {
    layak: "kelayakan syarat pemohon kriteria terbuka eligibility", siapa: "terbuka pemohon",
    syarat: "kelayakan kriteria", boleh: "dibenarkan dilarang", bolehkah: "dibenarkan dilarang",
    merokok: "rokok vape dilarang", rokok: "merokok dilarang", tuntutan: "borang tuntutan elaun",
    claim: "tuntutan borang", mohon: "permohonan borang", memohon: "permohonan pemohon",
    smoking: "merokok rokok dilarang", eligible: "kelayakan syarat pemohon", election: "pilihan raya kampus",
    grant: "geran", who: "pemohon"
  };
  // intent word -> wording of the clause that answers it (eligibility, prohibition)
  var ELIGIBLE = [/terbuka kepada/i, /syarat[- ](?:syarat )?(?:am|permohonan|kelayakan)/i, /kelayakan pemohon|layak memohon/i];
  var ALLOWED = [/dilarang/i, /tidak dibenarkan|adalah dibenarkan/i];
  var PHRASES = { layak: ELIGIBLE, siapa: ELIGIBLE, eligible: ELIGIBLE, who: ELIGIBLE, bolehkah: ALLOWED,
    boleh: ALLOWED, dibenarkan: ALLOWED, allowed: ALLOWED };
  // the yearly information books describe everything briefly; a guideline is the authority on its own topic
  var DOC_WEIGHT = { "Buku Informasi (Muat Turun)": 0.7 };
  // words every guideline title has (and their glossary expansions): no sign of a shared topic
  var GENERIC_TEXT = "garis panduan buku edisi versi terkini pindaan latihan pendidikan pelaksanaan politeknik kolej komuniti jppkk polycc pusat centre center jabatan tahun";
  var LEADER = /\.{4,}|…{2,}|_{4,}/g;

  var T = {
    ms: {
      none: "Maaf, tiada petikan yang jelas berkaitan soalan ini ditemui dalam {n} dokumen JPPKK yang telah dibaca. Cuba kata kunci lain, atau hubungi bahagian berkenaan.",
      none_doc: "Tiada petikan yang jelas berkaitan soalan ini dalam \"{title}\". Cuba tanya semua dokumen.",
      single: "Jawapan ditemui dalam {title}, muka surat {pages}.",
      compare: "Soalan ini dijawab oleh {n} garis panduan yang berasingan. Bandingkan petikan di bawah:",
      superseded: "\"{title}\" telah digantikan oleh \"{newer}\". Petikan daripada edisi baharu ditunjukkan juga.",
      newer: "Ada edisi lebih baharu: \"{newer}\". Sahkan sama ada \"{title}\" masih terpakai.",
      old: "\"{title}\" bertarikh {year}. Sahkan dengan bahagian berkenaan sama ada ia masih berkuat kuasa.",
      label: "Label dokumen ini di laman tidak tepat: {note}",
      verify: "Petikan disalin terus daripada dokumen. Sahkan dengan dokumen penuh sebelum membuat keputusan."
    },
    en: {
      none: "Sorry, no passage clearly related to this question was found in the {n} JPPKK documents read. Try other keywords, or contact the division concerned.",
      none_doc: "No passage clearly related to this question was found in \"{title}\". Try asking all documents.",
      single: "Answer found in {title}, page {pages}.",
      compare: "{n} separate guidelines answer this question. Compare the passages below:",
      superseded: "\"{title}\" has been superseded by \"{newer}\". A passage from the newer edition is shown too.",
      newer: "A newer edition exists: \"{newer}\". Check whether \"{title}\" still applies.",
      old: "\"{title}\" is dated {year}. Check with the division whether it is still in force.",
      label: "This document's label on the site is inaccurate: {note}",
      verify: "Passages are copied straight from the documents. Check the full document before deciding."
    }
  };

  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k] == null ? "" : o[k]; }); }
  function fold(s) { return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function uniq(a) { return Array.from(new Set(a)); }
  function inter(a, b) { var n = 0; a.forEach(function (x) { if (b.has(x)) n++; }); return n; }

  function Docs(engine, cards) {
    this.s = engine;
    this.list = cards;
    this.cards = {};
    var self = this;
    cards.forEach(function (c) { c.noiseSet = new Set(c.noise || []); self.cards[c.id] = c; });
    this.qstop = new Set([].concat.apply([], QSTOP.map(function (w) { return engine.tokens(w); })));
    this.read = cards.filter(function (c) { return c.has_text; }).length;
  }

  Docs.prototype.pageLink = function (id, page) {
    return this.cards[id].url + (page ? "#page=" + page : "");
  };
  Docs.prototype.core = function (q) {
    var self = this;
    return uniq(this.s.tokens(q)).filter(function (t) { return !self.qstop.has(t); });
  };
  Docs.prototype.intentWords = function (q) {
    return (fold(q).match(/[a-z0-9-]+/g) || []).filter(function (w) { return INTENT[w]; })
      .map(function (w) { return INTENT[w]; }).join(" ");
  };
  Docs.prototype.phrases = function (q) {
    var words = fold(q).match(/[a-z0-9-]+/g) || [];
    return uniq([].concat.apply([], Object.keys(PHRASES).filter(function (w) { return words.indexOf(w) >= 0; })
      .map(function (w) { return PHRASES[w]; })));
  };
  Docs.prototype.clean = function (id, text) {
    var bad = this.cards[id].noiseSet;
    return String(text || "").split("\n").map(function (l) { return l.trim(); })
      .filter(function (l) { return l && !bad.has(l); });
  };
  Docs.prototype.olderInSeries = function (id) {
    return this.cards[id].badges.some(function (b) { return b.key === "edisi_lama" && b.newer; });
  };
  Docs.prototype.titleToks = function (id) {
    var c = this.cards[id];
    if (!this.generic) this.generic = new Set(this.s.expand(GENERIC_TEXT));
    if (!c._tt) c._tt = new Set(this.s.tokens(c.title).concat(this.s.expand(c.title)));  // title words + glossary
    return c._tt;
  };
  Docs.prototype.titleWords = function (id) {  // one token set per specific title word (word + its glossary group)
    var self = this, c = this.cards[id];
    this.titleToks(id);
    if (!c._tw) {
      c._tw = uniq(this.s.tokens(c.title)).filter(function (w) { return !self.generic.has(w) && !/^\d+$/.test(w); })
        .map(function (w) { return new Set(self.s.expand(w).filter(function (t) { return !self.generic.has(t); })); });
    }
    return c._tw;
  };
  Docs.prototype.sameTopic = function (a, b) {  // 2+ specific words of one title appear (BM/EN glossary applied) in the other
    var wb = this.titleWords(b), used = new Set(), n = 0;
    this.titleWords(a).forEach(function (g) {  // one-to-one: each word of b matches once
      var j = wb.findIndex(function (h, k) { return !used.has(k) && inter(Array.from(g), h) > 0; });
      if (j >= 0) { used.add(j); n++; }
    });
    return n >= 2;
  };

  function isToc(text) {
    text = String(text || "");
    if ((text.match(LEADER) || []).length >= 3 || /\b(isi\s+)?kandungan\b/.test(fold(text).slice(0, 200))) return true;
    // a list of numbered headings with almost no sentences is a contents page
    var lines = text.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    var heads = lines.filter(function (l) { return l.length < 70 && /^\d+(\.\d+)+\.?\s+\S/.test(l); }).length;
    var ends = lines.filter(function (l) { return /[.;]$/.test(l); }).length;
    return heads >= 6 && ends <= heads / 4;
  }

  /* hits re-scored by coverage of the question's words, grouped by document, best first */
  Docs.prototype.rank = function (question, docId) {
    var self = this, s = this.s;
    var core = this.core(question), coreSet = new Set(core);
    var iw = this.intentWords(question);
    var q = (question + " " + iw).trim();
    var expanded = s.expand(q);
    var intent = new Set(s.tokens(iw).filter(function (t) { return !coreSet.has(t); }));
    var phrases = this.phrases(question);
    if (!core.length) return { core: core, expanded: expanded, groups: [] };
    var hits = s.search(q, { sources: ["dokumen"], k: docId ? 5000 : 150 });
    var groups = {};
    hits.forEach(function (h) {
      var id = h.meta.doc_id, page = h.meta.page;
      if (!self.cards[id] || (docId && id !== docId)) return;
      var lines = self.clean(id, h.text), body = lines.join(" ");
      var toks = new Set(s.tokens(body));
      var tt = self.titleToks(id);
      // a word of the document's own title counts as present on every page (running headers are stripped)
      var cover = core.filter(function (w) { return toks.has(w) || tt.has(w); }).length / core.length;
      var bonus = 0.15 * Math.min(inter(Array.from(intent), toks), 3);
      var said = phrases.filter(function (re) { return re.test(body); }).length;
      bonus += 0.6 * said;  // wording of the answering clause
      var head = new Set();
      lines.forEach(function (l) {
        if (l.length > 2 && l.length < 60) s.tokens(l).forEach(function (t) { if (coreSet.has(t) || intent.has(t)) head.add(t); });
      });
      bonus += 0.2 * Math.min(head.size, 2);  // a section heading names the topic
      var title = Math.min(inter(core, self.titleToks(id)), 2);  // the document's title names the topic
      var sc = h.score * (0.25 + cover + bonus) * (isToc(h.text) ? 0.3 : 1) * (1 + 0.25 * title);
      sc *= (DOC_WEIGHT[self.cards[id].division] || 1) * (self.olderInSeries(id) ? 0.6 : 1);
      (groups[id] = groups[id] || []).push({ page: page, score: sc, cover: cover, said: said, text: h.text });
    });
    var out = Object.keys(groups).map(function (id) {
      var pages = groups[id].sort(function (a, b) { return b.score - a.score; });
      // among the strong pages, the one in the answering clause's wording leads (eligibility, prohibition)
      var strong = pages.filter(function (p, i) { return i < 5 && p.score >= 0.5 * pages[0].score; });
      var lead = strong.slice().sort(function (a, b) { return b.said - a.said || b.score - a.score; })[0];
      pages = [lead].concat(pages.filter(function (p) { return p !== lead; }));
      var sorted = pages.slice().sort(function (a, b) { return b.score - a.score; });
      return { doc_id: id, pages: pages, score: sorted[0].score + 0.15 * (sorted[1] ? sorted[1].score : 0) };
    }).sort(function (a, b) { return b.score - a.score; });
    return { core: core, expanded: expanded, groups: out, phrases: phrases };
  };

  function sentences(text) {
    return text.split(/(?<=[.!?;:])\s+(?=["“(A-Z0-9])|\s(?=\d+\.\d+(?:\.\d+)*\s+[A-Z])/)
      .map(function (p) { return p.trim(); }).filter(function (p) { return p.length > 15; });
  }

  /* window of 1-2 consecutive sentences with the most question words; copied verbatim */
  Docs.prototype.bestQuote = function (id, text, core, expanded, phrases) {
    var s = this.s, LIMIT = 360, sents = [];
    sentences(this.clean(id, text).join(" ").replace(/\s+/g, " ")).forEach(function (x) {
      if (x.length <= LIMIT) { sents.push(x); return; }
      var w = x.split(" ");  // unpunctuated text (tables, all-caps slides): overlapping 40-word windows
      for (var i = 0; i < Math.max(w.length - 20, 1); i += 20) {
        sents.push((i ? "… " : "") + w.slice(i, i + 40).join(" ") + (i + 40 < w.length ? " …" : ""));
      }
    });
    if (!sents.length) return { quote: "", cover: 0 };
    var coreSet = new Set(core), expSet = new Set(expanded), best = null;
    for (var n = 1; n <= 2; n++) {
      for (var i = 0; i + n <= sents.length; i++) {
        var q = sents.slice(i, i + n).join(" ");
        if (n === 2 && (q.length > LIMIT || q.indexOf("…") >= 0)) continue;
        var toks = new Set(s.tokens(q));
        var sc = 2 * inter(Array.from(coreSet), toks) + inter(Array.from(expSet), toks) - (n > 1 ? 0.5 : 0)
          - (LEADER.test(q) ? 5 : 0) + ((phrases || []).some(function (re) { return re.test(q); }) ? 3 : 0);
        LEADER.lastIndex = 0;
        if (!best || sc > best.sc) best = { sc: sc, q: q };
      }
    }
    var quote = best.q;
    if (quote.length > LIMIT) quote = quote.slice(0, LIMIT - 1).replace(/\s+\S*$/, "") + "…";
    return { quote: quote, cover: inter(core, new Set(s.tokens(quote))) / Math.max(core.length, 1) };
  };

  Docs.prototype.citation = function (id, pageHit, core, expanded, phrases) {
    var c = this.cards[id], bq = this.bestQuote(id, pageHit.text, core, expanded, phrases);
    return { doc_id: id, title: c.title, page: pageHit.page, quote: bq.quote, cover: bq.cover,
      url: this.pageLink(id, pageHit.page), status: c.status, badge: c.badges[0], year: c.year,
      division: c.division, size_mb: c.size_mb };
  };

  Docs.prototype.ask = function (question, docId, lang) {
    var self = this, t = T[lang === "en" ? "en" : "ms"];
    question = String(question || "").trim().slice(0, 300);
    var r = this.rank(question, docId), core = r.core, expanded = r.expanded;
    var minCover = core.length >= 2 ? 0.5 : 1.0;
    var groups = r.groups.filter(function (g) {
      return g.pages.slice(0, 5).some(function (p) { return p.cover >= minCover; });
    });
    var base = { question: question, terms: core.concat(expanded), citations: [], other_docs: [], warnings: [] };
    if (!groups.length) {
      base.mode = "none";
      base.answer = docId ? fmt(t.none_doc, { title: this.cards[docId].title }) : fmt(t.none, { n: this.read });
      return base;
    }
    var best = groups[0], bdiv = this.cards[best.doc_id].division, cits;
    var peers = groups.slice(1, 4).filter(function (g) {
      var c = self.cards[g.doc_id];
      return g.score >= 0.4 * best.score && c.division === bdiv && !c.superseded_by && self.sameTopic(best.doc_id, g.doc_id);
    });
    if (peers.length && !docId) {  // several guides of one division answer it: one passage each, to compare
      cits = [best].concat(peers.slice(0, 2)).map(function (g) { return self.citation(g.doc_id, g.pages[0], core, expanded, r.phrases); });
      base.mode = "compare";
      base.answer = fmt(t.compare, { n: cits.length });
    } else {
      var top = best.pages[0].score;
      cits = best.pages.slice(0, 3).filter(function (p) { return p.score >= 0.5 * top; })
        .map(function (p) { return self.citation(best.doc_id, p, core, expanded, r.phrases); })
        .filter(function (c, i, a) { return a.findIndex(function (x) { return x.quote === c.quote; }) === i; });
      base.mode = "single";
      base.answer = fmt(t.single, { title: cits[0].title, pages: cits.map(function (c) { return c.page; }).join(", ") });
    }
    var used = new Set(cits.map(function (c) { return c.doc_id; }));
    uniq(cits.map(function (c) { return c.doc_id; })).forEach(function (id) {
      var card = self.cards[id], newer = card.superseded_by;
      if (newer && self.cards[newer]) {
        base.warnings.push({ key: "superseded", doc_id: id, newer: newer,
          text: fmt(t.superseded, { title: card.title, newer: self.cards[newer].title }) });
        var ng = self.rank(question, newer).groups;
        if (ng.length && !used.has(newer)) { cits.push(self.citation(newer, ng[0].pages[0], core, expanded, r.phrases)); used.add(newer); }
      }
      card.badges.forEach(function (b) {
        if (b.key === "edisi_lama" && b.newer) {
          base.warnings.push({ key: "newer", doc_id: id, newer: b.newer, text: fmt(t.newer, { title: card.title, newer: b.newer_title }) });
        } else if (b.key === "edisi_lama") {
          base.warnings.push({ key: "old", doc_id: id, text: fmt(t.old, { title: card.title, year: card.year }) });
        } else if (b.key === "label") {
          base.warnings.push({ key: "label", doc_id: id, text: fmt(t.label, { note: b.note }) });
        }
      });
    });
    base.citations = cits;
    base.other_docs = groups.filter(function (g) { return !used.has(g.doc_id); }).slice(0, 5).map(function (g) {
      var c = self.cards[g.doc_id];
      return { doc_id: g.doc_id, title: c.title, page: g.pages[0].page, url: self.pageLink(g.doc_id, g.pages[0].page), badge: c.badges[0] };
    });
    base.note = t.verify;
    return base;
  };

  /* library filters: division, audience, year, status (any badge), q (card words, then documents whose pages answer q) */
  Docs.prototype.filter = function (f) {
    var self = this, s = this.s, docs = this.list.slice();
    if (f.division) docs = docs.filter(function (c) { return c.division === f.division; });
    if (f.audience) docs = docs.filter(function (c) { return c.audience.indexOf(f.audience) >= 0; });
    if (f.year) docs = docs.filter(function (c) { return String(c.year || "") === String(f.year); });
    if (f.status) docs = docs.filter(function (c) { return c.badges.some(function (b) { return b.key === f.status; }); });
    if (f.q && f.q.trim()) {
      var words = s.tokens(f.q);
      var direct = docs.filter(function (c) {
        if (!c._hay) c._hay = new Set(s.tokens([c.title, c.label_on_site, c.division,
          c.summary.map(function (x) { return x.text; }).join(" "), c.toc.map(function (e) { return e.title; }).join(" ")].join(" ")));
        return words.every(function (w) { return c._hay.has(w); });
      });
      var ids = new Set(docs.map(function (c) { return c.id; }));
      var extra = this.rank(f.q).groups.slice(0, 12).map(function (g) { return self.cards[g.doc_id]; })
        .filter(function (c) { return ids.has(c.id) && direct.indexOf(c) < 0; });
      docs = direct.concat(extra);
    }
    return docs;
  };

  Docs.prototype.facets = function () {
    var L = this.list;
    return {
      division: uniq(L.map(function (c) { return c.division; })).sort(),
      audience: uniq([].concat.apply([], L.map(function (c) { return c.audience; }))).sort(),
      year: uniq(L.filter(function (c) { return c.year; }).map(function (c) { return String(c.year); })).sort().reverse(),
      status: uniq([].concat.apply([], L.map(function (c) { return c.badges.map(function (b) { return b.key; }); })))
    };
  };

  // ---------- loading ----------
  var ready = null;
  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var el = document.createElement("script");
      el.src = src; el.onload = ok; el.onerror = function () { fail(new Error("cannot load " + src)); };
      document.head.appendChild(el);
    });
  }
  function load() {
    if (!ready) {
      var search = window.POLYCCSearch ? Promise.resolve() : loadScript(SEARCH_URL);
      ready = Promise.all([
        search.then(function () { return window.POLYCCSearch.load(); }),
        fetch(CARDS_URL).then(function (r) { if (!r.ok) throw new Error("cards " + r.status); return r.json(); })
      ]).then(function (x) { return new Docs(x[0], x[1]); });
      ready.catch(function () { ready = null; });
    }
    return ready;
  }

  window.TanyaDokumen = { load: load };
})();
