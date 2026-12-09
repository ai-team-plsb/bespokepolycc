/* POLYCC AI shared search: runs fully in the browser (static hosting, no server, no AI service).
   Port of app/search.py: same tokenizer, light Malay stemming, BM/EN glossary expansion, BM25 (Okapi,
   as in rank_bm25), older editions down-ranked, extractive best sentences.

     const s = await POLYCCSearch.load();
     s.search("syarat diploma", {sources: ["program"], k: 5}) // [{source,title,url,score,snippet,meta}]
*/
(function () {
  "use strict";
  var SCRIPT = document.currentScript && document.currentScript.src;
  var INDEX_URL = SCRIPT ? new URL("search-index.json", SCRIPT).href : "search-index.json";
  var K1 = 1.5, B = 0.75, EPS = 0.25;
  var loading = null;

  function fold(s) {
    return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function Engine(data) {
    var self = this;
    this.items = data.items;
    this.stop = new Set(data.stop);
    this.prefixes = data.prefixes;
    this.suffixes = data.suffixes;
    this.glossary = data.glossary.map(function (terms) {
      var toks = new Set();
      terms.forEach(function (t) { self.tokens(t).forEach(function (x) { toks.add(x); }); });
      return { terms: terms.map(fold), toks: toks };
    });
    // BM25 statistics (title counted twice, as in the Python index)
    var df = new Map(), total = 0;
    this.docs = this.items.map(function (it) {
      var toks = self.tokens(it.t + " " + it.t + " " + it.x);
      if (!toks.length) toks = ["_"];
      var tf = new Map();
      toks.forEach(function (w) { tf.set(w, (tf.get(w) || 0) + 1); });
      tf.forEach(function (_, w) { df.set(w, (df.get(w) || 0) + 1); });
      total += toks.length;
      return { tf: tf, len: toks.length };
    });
    var N = this.docs.length, idfSum = 0, neg = [];
    this.idf = new Map();
    df.forEach(function (n, w) {
      var v = Math.log(N - n + 0.5) - Math.log(n + 0.5);
      self.idf.set(w, v);
      idfSum += v;
      if (v < 0) neg.push(w);
    });
    var floor = EPS * (idfSum / df.size);
    neg.forEach(function (w) { self.idf.set(w, floor); });
    this.avgdl = total / N;
  }

  Engine.prototype.stem = function (w) {
    if (w.length <= 5 || /^\d+$/.test(w)) return w;
    var i;
    for (i = 0; i < this.suffixes.length; i++) {
      var suf = this.suffixes[i];
      if (w.endsWith(suf) && w.length - suf.length >= 4) { w = w.slice(0, -suf.length); break; }
    }
    for (i = 0; i < this.prefixes.length; i++) {
      var pre = this.prefixes[i];
      if (w.startsWith(pre) && w.length - pre.length >= 4) { w = w.slice(pre.length); break; }
    }
    return w;
  };

  Engine.prototype.tokens = function (text) {
    var self = this, out = [];
    (fold(text).match(/[a-z0-9]+/g) || []).forEach(function (w) {
      if (w.length > 1 && !self.stop.has(w)) out.push(self.stem(w));
    });
    return out;
  };

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  Engine.prototype.expand = function (query) {
    var q = fold(query), toks = this.tokens(q), have = new Set(toks), extra = new Set();
    this.glossary.forEach(function (g) {
      var hit = g.terms.some(function (t) {
        return new RegExp("(^|[^a-z0-9])" + escapeRe(t) + "(?![a-z0-9])").test(q);
      });
      if (hit) g.toks.forEach(function (x) { if (!have.has(x)) extra.add(x); });
    });
    return toks.concat(Array.from(extra).sort());
  };

  Engine.prototype.score = function (q, i) {
    var d = this.docs[i], s = 0, self = this;
    q.forEach(function (w) {
      var f = d.tf.get(w);
      if (!f) return;
      s += (self.idf.get(w) || 0) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * d.len / self.avgdl));
    });
    return s;
  };

  Engine.prototype.search = function (query, opts) {
    opts = opts || {};
    var k = opts.k || 5, min = opts.minScore == null ? 0.5 : opts.minScore;
    var sources = opts.sources ? new Set(opts.sources) : null;
    var q = this.expand(query);
    if (!q.length) return [];
    var ranked = [];
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (sources && !sources.has(it.s)) continue;
      var s = this.score(q, i);
      if (it.m && it.m.superseded_by) s *= 0.6;
      if (s >= min) ranked.push([s, i]);
    }
    ranked.sort(function (a, b) { return b[0] - a[0]; });
    var self = this;
    return ranked.slice(0, k).map(function (r) {
      var it = self.items[r[1]];
      return { source: it.s, title: it.t, url: it.u, meta: it.m || {}, text: it.x,
               score: Math.round(r[0] * 100) / 100, snippet: self.bestSentences(it.x, q) };
    });
  };

  Engine.prototype.bestSentences = function (text, query, n, limit) {
    n = n || 2; limit = limit || 320;
    var self = this;
    var qs = new Set(Array.isArray(query) ? query : this.expand(query));
    var parts = String(text || "").split(/(?<=[.!?])\s+|\n+/).map(function (p) { return p.trim(); })
      .filter(function (p) { return p.length > 20; });
    if (!parts.length) return String(text || "").slice(0, limit);
    var scored = parts.map(function (p, i) {
      var hits = 0;
      new Set(self.tokens(p)).forEach(function (t) { if (qs.has(t)) hits++; });
      return [hits, i];
    });
    scored.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    var pick = scored.slice(0, n).map(function (x) { return x[1]; }).sort(function (a, b) { return a - b; });
    var snippet = pick.map(function (i) { return parts[i]; }).join(" ");
    if (snippet.length <= limit) return snippet;
    var cut = snippet.slice(0, limit - 1);
    return cut.slice(0, cut.lastIndexOf(" ")) + "…";
  };

  Engine.prototype.stats = function () {
    var c = {};
    this.items.forEach(function (it) { c[it.s] = (c[it.s] || 0) + 1; });
    return c;
  };

  window.POLYCCSearch = {
    indexUrl: INDEX_URL,
    load: function () {
      if (!loading) {
        loading = fetch(INDEX_URL).then(function (r) {
          if (!r.ok) throw new Error("search index " + r.status);
          return r.json();
        }).then(function (data) { return new Engine(data); });
        loading.catch(function () { loading = null; });
      }
      return loading;
    }
  };
})();
