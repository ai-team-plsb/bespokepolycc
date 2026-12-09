/* Tanya Dokumen page: ask box, answer with quotes, PDF side viewer, library grid, card detail, demo, BM/EN labels. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var root = $("dq");
  if (!root) return;

  var L = {
    ms: {
      proto: "Prototaip · jawapan dipetik terus daripada dokumen", title: "Tanya Dokumen",
      lead: "Cari jawapan dalam garis panduan rasmi JPPKK dan terus ke muka surat yang memetiknya.",
      demo: "▶ Main demo", ask: "Tanya", ask_label: "Soalan anda", placeholder: "Tanya apa-apa tentang garis panduan JPPKK",
      only_in: "Hanya dalam:", all_docs: "Tanya semua dokumen", library: "Perpustakaan garis panduan",
      filter_ph: "Tapis tajuk atau topik", all_div: "Semua bahagian", all_aud: "Semua pengguna", all_year: "Semua tahun",
      all_stat: "Semua status", new_tab: "Buka di tab baharu",
      viewer_note: "PDF dibuka terus dari mypolycc.edu.my. Jika paparan kosong, gunakan \"Buka di tab baharu\".",
      loading: "Memuatkan indeks dokumen…", searching: "Mencari dalam dokumen…", load_fail: "Indeks dokumen tidak dapat dimuatkan.",
      open_page: "Buka di muka surat {n}", page: "ms {n}", other: "Dokumen lain yang mungkin berkaitan",
      warn: "Perhatian", count: "{n} daripada {t} dokumen", pages: "{n} muka surat", npages: "Muka surat", summary: "Ringkasan",
      toc: "Kandungan", ask_doc: "Tanya dokumen ini", open_pdf: "Buka PDF", details: "Butiran", edition: "Edisi",
      year: "Tahun", effective: "Berkuat kuasa", division: "Bahagian", audience: "Pengguna", size: "Saiz",
      label_site: "Label di laman", no_summary: "Tiada ringkasan: dokumen ini belum dibaca (imbasan atau terlalu besar).",
      source: "Halaman sumber", none_found: "Tiada dokumen sepadan dengan penapis ini.", big: "Fail besar",
      aud: { pelajar: "Pelajar", pensyarah: "Pensyarah", staf: "Staf", institusi: "Institusi", industri: "Industri", penyelidik: "Penyelidik" },
      stat: { terkini: "Terkini", digantikan: "Digantikan", edisi_lama: "Edisi lama?", label: "Label tidak tepat",
        imbasan: "Tiada teks (imbasan)", terlalu_besar: "Terlalu besar -- belum dibaca" }
    },
    en: {
      proto: "Prototype · answers are quoted straight from the documents", title: "Ask the Documents",
      lead: "Find answers in official JPPKK guidelines and jump to the page that says it.",
      demo: "▶ Play demo", ask: "Ask", ask_label: "Your question", placeholder: "Ask anything about JPPKK guidelines",
      only_in: "Only in:", all_docs: "Ask all documents", library: "Guideline library",
      filter_ph: "Filter by title or topic", all_div: "All divisions", all_aud: "All audiences", all_year: "All years",
      all_stat: "All statuses", new_tab: "Open in new tab",
      viewer_note: "The PDF opens straight from mypolycc.edu.my. If the view stays blank, use \"Open in new tab\".",
      loading: "Loading document index…", searching: "Searching the documents…", load_fail: "The document index could not be loaded.",
      open_page: "Open at page {n}", page: "p. {n}", other: "Other documents that may be related",
      warn: "Note", count: "{n} of {t} documents", pages: "{n} pages", npages: "Pages", summary: "Summary",
      toc: "Contents", ask_doc: "Ask this document", open_pdf: "Open PDF", details: "Details", edition: "Edition",
      year: "Year", effective: "In force from", division: "Division", audience: "Audience", size: "Size",
      label_site: "Label on the site", no_summary: "No summary: this document has not been read (scanned or too large).",
      source: "Source page", none_found: "No document matches these filters.", big: "Large file",
      aud: { pelajar: "Students", pensyarah: "Lecturers", staf: "Staff", institusi: "Institutions", industri: "Industry", penyelidik: "Researchers" },
      stat: { terkini: "Current", digantikan: "Superseded", edisi_lama: "Old edition?", label: "Inaccurate label",
        imbasan: "No text (scanned)", terlalu_besar: "Too large -- not read yet" }
    }
  };
  var lang = "ms", D = null, scope = null, last = null;
  function t(k, o) {
    var s = L[lang][k];
    return o ? s.replace(/\{(\w+)\}/g, function (_, x) { return o[x]; }) : s;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function status(msg) { $("dq-status").textContent = msg || ""; }
  function badgeHtml(b) {
    return '<span class="dq-badge dq-b-' + esc(b.key) + '"' + (b.note ? ' title="' + esc(b.note) + '"' : "") + ">" +
      esc(lang === "en" ? b.label_en : b.label) + "</span>";
  }
  function mark(quote, terms) {
    var keys = new Set(terms);
    return quote.split(/([A-Za-zÀ-ÿ0-9][\w-]*)/).map(function (part, i) {
      if (i % 2 === 0) return esc(part);
      var tk = D.s.tokens(part)[0];
      return tk && keys.has(tk) ? "<mark>" + esc(part) + "</mark>" : esc(part);
    }).join("");
  }

  // ---------- language ----------
  function applyLang() {
    root.setAttribute("lang", lang);
    root.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    root.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.placeholder = t(el.getAttribute("data-i18n-ph")); });
    $("dq-lang").textContent = lang === "ms" ? "EN" : "BM";
    if (D) { fillFilters(); renderGrid(); if (last) ask(last.q, last.doc, true); }
  }
  $("dq-lang").addEventListener("click", function () { lang = lang === "ms" ? "en" : "ms"; applyLang(); });

  // ---------- PDF viewer (live file on mypolycc.edu.my, #page=N) ----------
  function openPdf(id, page) {
    var c = D.cards[id], url = D.pageLink(id, page);
    if (window.matchMedia("(max-width: 900px)").matches) {  // phones: the browser's own PDF viewer in a new tab
      window.open(url, "_blank", "noopener");
      return;
    }
    $("dq-viewer-title").textContent = c.title + (page ? " · " + t("page", { n: page }) : "");
    $("dq-viewer-tab").href = url;
    var f = $("dq-frame");
    f.src = "about:blank";  // a hash change alone does not move an embedded PDF to another page
    setTimeout(function () { f.src = url; }, 30);
    $("dq-viewer").hidden = false;
    $("dq-layout").classList.add("dq-has-viewer");
  }
  $("dq-viewer-x").addEventListener("click", function () {
    $("dq-viewer").hidden = true; $("dq-frame").src = "about:blank"; $("dq-layout").classList.remove("dq-has-viewer");
  });

  // ---------- ask ----------
  function setScope(id) {
    scope = id;
    $("dq-scope").hidden = !id;
    $("dq-scope-title").textContent = id ? D.cards[id].title : "";
  }
  $("dq-scope-x").addEventListener("click", function () { setScope(null); });

  function ask(q, docId, quiet) {
    q = (q || "").trim();
    if (!q || !D) return;
    last = { q: q, doc: docId };
    if (!quiet) status(t("searching"));
    var r = D.ask(q, docId, lang);
    status("");
    var box = $("dq-answer"), h = [];
    h.push('<p class="dq-a-lead dq-mode-' + r.mode + '">' + esc(r.answer) + "</p>");
    r.warnings.forEach(function (w) {
      h.push('<div class="dq-warn dq-w-' + esc(w.key) + '"><b>' + esc(t("warn")) + ":</b> " + esc(w.text) + "</div>");
    });
    r.citations.forEach(function (c) {
      h.push('<article class="dq-cite" data-doc="' + esc(c.doc_id) + '" data-page="' + c.page + '">' +
        '<div class="dq-cite-head"><span class="dq-cite-title">' + esc(c.title) + "</span> " + badgeHtml(c.badge) +
        '<span class="dq-cite-page">' + esc(t("page", { n: c.page })) + "</span></div>" +
        '<blockquote class="dq-quote">“' + mark(c.quote, r.terms) + "”</blockquote>" +
        '<div class="dq-cite-actions"><button type="button" class="dq-btn dq-btn-sm dq-open" data-doc="' + esc(c.doc_id) +
        '" data-page="' + c.page + '">' + esc(t("open_page", { n: c.page })) + "</button>" +
        '<a class="dq-link" href="' + esc(c.url) + '" target="_blank" rel="noopener">' + esc(t("new_tab")) + "</a>" +
        '<button type="button" class="dq-link dq-card-open" data-doc="' + esc(c.doc_id) + '">' + esc(t("details")) + "</button></div></article>");
    });
    if (r.other_docs.length) {
      h.push('<div class="dq-others"><h3>' + esc(t("other")) + "</h3><ul>" + r.other_docs.map(function (o) {
        return '<li><button type="button" class="dq-link dq-open" data-doc="' + esc(o.doc_id) + '" data-page="' + o.page + '">' +
          esc(o.title) + "</button> <span class=\"dq-muted\">" + esc(t("page", { n: o.page })) + "</span> " + badgeHtml(o.badge) + "</li>";
      }).join("") + "</ul></div>");
    }
    if (r.note) h.push('<p class="dq-note">' + esc(r.note) + "</p>");
    box.innerHTML = h.join("");
    box.hidden = false;
    box.setAttribute("data-mode", r.mode);
    return r;
  }
  $("dq-form").addEventListener("submit", function (e) { e.preventDefault(); ask($("dq-q").value, scope); });
  $("dq-samples").addEventListener("click", function (e) {
    var b = e.target.closest(".dq-chip");
    if (b) { $("dq-q").value = b.textContent; setScope(null); ask(b.textContent, null); }
  });
  root.addEventListener("click", function (e) {
    var o = e.target.closest(".dq-open");
    if (o) { openPdf(o.getAttribute("data-doc"), +o.getAttribute("data-page") || null); return; }
    var c = e.target.closest(".dq-card-open");
    if (c) openCard(c.getAttribute("data-doc"));
  });

  // ---------- library ----------
  function fillFilters() {
    var f = D.facets();
    function fill(id, values, label) {
      var sel = $(id), cur = sel.value, first = sel.options[0];
      first.textContent = t(first.getAttribute("data-i18n"));
      sel.innerHTML = "";
      sel.appendChild(first);
      values.forEach(function (v) {
        var o = document.createElement("option");
        o.value = v; o.textContent = label ? label(v) : v;
        sel.appendChild(o);
      });
      sel.value = cur;
    }
    fill("dq-fdiv", f.division);
    fill("dq-faud", f.audience, function (v) { return L[lang].aud[v] || v; });
    fill("dq-fyear", f.year);
    fill("dq-fstat", f.status, function (v) { return L[lang].stat[v] || v; });
  }
  function renderGrid() {
    var docs = D.filter({ q: $("dq-fq").value, division: $("dq-fdiv").value, audience: $("dq-faud").value,
      year: $("dq-fyear").value, status: $("dq-fstat").value });
    $("dq-count").textContent = t("count", { n: docs.length, t: D.list.length });
    $("dq-grid").innerHTML = docs.length ? docs.map(function (c) {
      var sum = c.summary[0] ? c.summary[0].text : t("no_summary");
      return '<article class="dq-card" data-id="' + esc(c.id) + '">' +
        '<div class="dq-badges">' + c.badges.map(badgeHtml).join("") + "</div>" +
        "<h3>" + esc(c.title) + "</h3>" +
        '<p class="dq-meta">' + esc(c.division) + (c.year ? " · " + c.year : "") +
        (c.pages ? " · " + esc(t("pages", { n: c.pages })) : "") + "</p>" +
        '<p class="dq-sum">' + esc(sum.length > 170 ? sum.slice(0, 168).replace(/\s+\S*$/, "") + "…" : sum) + "</p>" +
        '<div class="dq-card-foot"><span class="dq-aud">' + c.audience.map(function (a) { return esc(L[lang].aud[a] || a); }).join(" · ") +
        "</span>" + (c.size_warning ? '<span class="dq-size">' + esc(t("big")) + " " + Math.round(c.size_mb) + " MB</span>" : "") +
        '</div><button type="button" class="dq-card-open dq-stretch" data-doc="' + esc(c.id) + '" aria-label="' + esc(c.title) + '"></button></article>';
    }).join("") : '<p class="dq-muted">' + esc(t("none_found")) + "</p>";
  }
  var timer = null;
  $("dq-filters").addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(renderGrid, 180); });

  // ---------- card detail ----------
  function openCard(id) {
    var c = D.cards[id], h = [];
    h.push('<div class="dq-badges">' + c.badges.map(badgeHtml).join("") + "</div>");
    h.push('<h2 id="dq-d-title">' + esc(c.title) + "</h2>");
    c.badges.forEach(function (b) {
      if (b.newer) h.push('<p class="dq-warn">' + esc(lang === "en" ? b.label_en : b.label) + ': <button type="button" class="dq-link dq-card-open" data-doc="' +
        esc(b.newer) + '">' + esc(b.newer_title) + "</button></p>");
      else if (b.note) h.push('<p class="dq-warn">' + esc(b.note) + "</p>");
    });
    var rows = [[t("edition"), c.edition], [t("year"), c.year], [t("effective"), c.effective_date], [t("division"), c.division],
      [t("audience"), c.audience.map(function (a) { return L[lang].aud[a] || a; }).join(", ")],
      [t("npages"), c.pages], [t("size"), c.size_mb ? c.size_mb + " MB" + (c.size_warning ? " ⚠" : "") : null],
      [t("label_site"), c.label_on_site !== c.title ? c.label_on_site : null]];
    h.push('<dl class="dq-dl">' + rows.filter(function (r) { return r[1]; }).map(function (r) {
      return "<dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd>";
    }).join("") + "</dl>");
    h.push("<h3>" + esc(t("summary")) + "</h3>");
    h.push(c.summary.length ? '<ul class="dq-summary">' + c.summary.map(function (s) {
      return "<li>" + esc(s.text) + ' <button type="button" class="dq-link dq-open" data-doc="' + esc(c.id) + '" data-page="' + s.page + '">' +
        esc(t("page", { n: s.page })) + "</button></li>";
    }).join("") + "</ul>" : '<p class="dq-muted">' + esc(t("no_summary")) + "</p>");
    if (c.toc.length) {
      h.push("<h3>" + esc(t("toc")) + '</h3><ol class="dq-toc">' + c.toc.map(function (e) {
        return "<li><span>" + esc(e.num + " " + e.title) + "</span>" + (e.page ? '<button type="button" class="dq-link dq-open" data-doc="' +
          esc(c.id) + '" data-page="' + e.page + '">' + esc(t("page", { n: e.page })) + "</button>" : "") + "</li>";
      }).join("") + "</ol>");
    }
    h.push('<div class="dq-detail-actions">' + (c.has_text ? '<button type="button" class="dq-btn" id="dq-ask-doc">' + esc(t("ask_doc")) + "</button>" : "") +
      '<button type="button" class="dq-btn dq-btn-ghost2 dq-open" data-doc="' + esc(c.id) + '" data-page="">' + esc(t("open_pdf")) + "</button>" +
      '<a class="dq-link" href="' + esc(c.source_page) + '" target="_blank" rel="noopener">' + esc(t("source")) + "</a></div>");
    $("dq-detail").innerHTML = h.join("");
    $("dq-modal").hidden = false;
    $("dq-modal").setAttribute("data-doc", id);
    var a = $("dq-ask-doc");
    if (a) a.addEventListener("click", function () {
      closeCard(); setScope(id); $("dq-q").value = ""; $("dq-q").focus();
      $("dq-form").scrollIntoView({ behavior: "smooth", block: "center" });
    });
    $("dq-modal-x").focus();
  }
  function closeCard() { $("dq-modal").hidden = true; }
  $("dq-modal-x").addEventListener("click", closeCard);
  $("dq-modal").addEventListener("click", function (e) {
    if (e.target === $("dq-modal")) closeCard();
    else if (e.target.closest(".dq-open")) closeCard();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("dq-modal").hidden) closeCard(); });

  // ---------- demo (about 8 s) ----------
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function typeIn(text) {
    var el = $("dq-q"), i = 0;
    el.value = "";
    return new Promise(function (done) {
      (function step() {
        el.value = text.slice(0, ++i);
        if (i < text.length) setTimeout(step, 18); else done();
      })();
    });
  }
  function demo() {
    closeCard(); setScope(null);
    var steps = [["Bolehkah pelajar merokok di kawasan politeknik?", 2300], ["Siapa layak memohon geran penyelidikan TVET?", 2600]];
    var p = Promise.resolve();
    steps.forEach(function (s) {
      p = p.then(function () { $("dq-form").scrollIntoView({ block: "start" }); return typeIn(s[0]); })
        .then(function () { ask(s[0], null); return wait(s[1]); });
    });
    return p.then(function () {
      $("dq-lib").scrollIntoView({ behavior: "smooth", block: "start" });
      return wait(500);
    }).then(function () { openCard("garis-panduan-centre-of-technology-2020"); root.setAttribute("data-demo", "done"); });
  }
  $("dq-demo").addEventListener("click", function () { if (D) demo(); });

  // ---------- start ----------
  status(t("loading"));
  window.TanyaDokumen.load().then(function (docs) {
    D = docs;
    status("");
    fillFilters();
    renderGrid();
    root.setAttribute("data-ready", "1");
    var params = new URLSearchParams(location.search);
    if (params.get("lang") === "en") { lang = "en"; applyLang(); }
    if (params.get("q")) {  // hand-off from the assistant: ?q=...
      $("dq-q").value = params.get("q");
      ask(params.get("q"), params.get("doc") && D.cards[params.get("doc")] ? params.get("doc") : null);
    } else if (params.get("demo") === "1") {
      demo();
    }
  }, function () { status(t("load_fail")); });
})();
