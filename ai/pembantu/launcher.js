/* Pembantu Maya POLYCC 2.0: floating launcher + chat panel (static, self-contained).

   One include on any page:  <script src="<base>/ai/pembantu/launcher.js"></script>
   It injects its own CSS, copies the look and place of the site's "Ada soalan?" launcher (plugin
   polycc-faq-assistant: bottom-left, navy #303b82, 100 px avatar), and loads ../kit/search.js and
   assistant.js (the answer engine) on first use. On a page with [data-pembantu-mount] it renders the
   chat inline there instead of the floating button. ?demo=1 on that page (or ?pembantu=demo on any
   page) plays the scripted demo.
     PembantuMaya.open(); PembantuMaya.ask("kk dekat kuantan"); PembantuMaya.demo();
*/
(function () {
  "use strict";
  if (window.PembantuMaya) return;
  var SCRIPT = document.currentScript && document.currentScript.src;
  var HERE = SCRIPT ? new URL(".", SCRIPT).href : new URL("ai/pembantu/", location.href).href;
  var KIT = new URL("../kit/", HERE).href;
  var AVATAR = HERE + "avatar.png";
  var PRIMARY = "#303b82";

  var T = {
    ms: { greet: "Assalamualaikum. Saya pembantu maya POLYCC. Apakah maklumat yang anda perlukan?",
          placeholder: "Taip soalan anda...", send: "Hantar soalan", admin: "Chat dengan admin",
          sent: "Mesej dihantar ke admin (demo)", adminReply: "Terima kasih. Admin POLYCC akan membalas dalam waktu pejabat. (Demo: tiada mesej sebenar dihantar.)",
          sources: "Sumber", suggest: "Cadangan soalan", open: "Buka", badge: "Jawapan AI (prototaip)",
          note: "Prototaip: jawapan dibina daripada kandungan rasmi POLYCC dengan peraturan tempatan, tanpa perkhidmatan AI luar. Sila semak sumber.",
          error: "Maaf, data pembantu tidak dapat dimuatkan. Sila cuba sekali lagi.", page: "m/s",
          weak: "Padanan lemah", launcher: "Ada soalan?", close: "Tutup pembantu maya", openLabel: "Buka pembantu maya",
          feature: { "cari-program": "Cari Program", "tanya-dokumen": "Tanya Dokumen", "statistik": "Statistik POLYCC", "latihan-industri": "Latihan Industri", navigator: "Programme Navigator", "kursus-pendek": "Kursus Pendek", admin: "Chat dengan admin" },
          samples: ["Bila pendaftaran Sesi II 2026/2027?", "Boleh saya masuk Diploma Kejuruteraan Awam dengan SPM saya?",
                    "Kolej komuniti dekat Kuantan", "Pelajar boleh merokok di kampus?"] },
    en: { greet: "Hello. I am the POLYCC virtual assistant. What information do you need?",
          placeholder: "Type your question...", send: "Send question", admin: "Chat dengan admin",
          sent: "Mesej dihantar ke admin (demo)", adminReply: "Thank you. A POLYCC admin will reply during office hours. (Demo: no real message was sent.)",
          sources: "Sources", suggest: "Suggested questions", open: "Open", badge: "Jawapan AI (prototaip)",
          note: "Prototype: answers are built from official POLYCC content with local rules, no external AI service. Please check the sources.",
          error: "Sorry, the assistant data could not load. Please try again.", page: "p.",
          weak: "Weak match", launcher: "Ada soalan?", close: "Close the virtual assistant", openLabel: "Open the virtual assistant",
          feature: { "cari-program": "Cari Program", "tanya-dokumen": "Tanya Dokumen", "statistik": "Statistik POLYCC", "latihan-industri": "Latihan Industri", navigator: "Programme Navigator", "kursus-pendek": "Kursus Pendek", admin: "Chat dengan admin" },
          samples: ["When is Sesi II 2026/2027 registration?", "Can I enter Diploma Kejuruteraan Awam with my SPM?",
                    "Community college near Kuantan", "Can students smoke on campus?"] }
  };
  var lang = (function () { try { return localStorage.getItem("pmb-lang") === "en" ? "en" : "ms"; } catch (e) { return "ms"; } })();

  // ------------------------------------------------------------ styles (copied from the plugin's frontend.css)
  var CSS = [
    ".pmb-fab,.pmb-fab *,.pmb-chat,.pmb-chat *{box-sizing:border-box}",
    ".pmb-fab{position:fixed;left:24px;bottom:22px;z-index:999990;font-family:Montserrat,Arial,sans-serif;letter-spacing:0;--pmb-primary:" + PRIMARY + ";--pmb-avatar:100px}",
    ".pmb-launcher{position:relative;display:grid;width:var(--pmb-avatar);height:var(--pmb-avatar);padding:3px;border:3px solid #fff;border-radius:50%;background:var(--pmb-primary);box-shadow:0 12px 32px rgba(22,32,75,.25);cursor:pointer;transition:transform .2s ease,box-shadow .2s ease}",
    ".pmb-launcher:hover,.pmb-launcher:focus-visible{transform:translateY(-3px);box-shadow:0 16px 38px rgba(22,32,75,.32)}",
    ".pmb-launcher:focus-visible,.pmb-chat button:focus-visible,.pmb-chat textarea:focus-visible,.pmb-chat a:focus-visible{outline:3px solid rgba(74,104,230,.35);outline-offset:3px}",
    ".pmb-launcher img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:50% 9%;background:#eef2fb}",
    ".pmb-launcher__status{position:absolute;right:1px;bottom:5px;width:15px;height:15px;border:3px solid #fff;border-radius:50%;background:#51d88a}",
    ".pmb-fab.has-admin .pmb-launcher__status{background:#39b96f}",
    ".pmb-launcher__label{position:absolute;left:calc(100% + 10px);top:50%;width:max-content;padding:8px 11px;border-radius:6px;color:#fff;background:#19265f;box-shadow:0 6px 18px rgba(20,28,61,.16);font-size:12px;font-weight:700;line-height:1;transform:translateY(-50%);pointer-events:none}",
    ".pmb-launcher__label::after{content:'';position:absolute;right:100%;top:50%;border:5px solid transparent;border-right-color:#19265f;transform:translateY(-50%)}",
    ".pmb-fab.is-open .pmb-launcher__label{display:none}",
    ".pmb-fab .pmb-chat{position:absolute;left:0;bottom:calc(var(--pmb-avatar) + 16px);width:min(390px,calc(100vw - 28px));height:min(620px,calc(100vh - 130px));min-height:440px;opacity:0;visibility:hidden;transform:translateY(14px) scale(.98);transform-origin:bottom left;transition:opacity .2s ease,visibility .2s ease,transform .2s ease;box-shadow:0 24px 70px rgba(23,35,79,.24)}",
    ".pmb-fab.is-open .pmb-chat{opacity:1;visibility:visible;transform:none}",
    ".pmb-chat{--pmb-primary:" + PRIMARY + ";display:flex;flex-direction:column;overflow:hidden;border:1px solid #dfe4f2;border-radius:8px;background:#fff;font-family:Montserrat,Arial,sans-serif;color:#27304f;text-align:left}",
    ".pmb-chat [hidden]{display:none!important}",
    ".pmb-head{display:grid;grid-template-columns:58px minmax(0,1fr) auto 38px;align-items:center;gap:11px;min-height:84px;padding:12px 13px;color:#fff;background:var(--pmb-primary)}",
    ".pmb-chat--inline .pmb-head{grid-template-columns:58px minmax(0,1fr) auto}",
    ".pmb-head__avatar{display:block;width:58px;height:58px;border:2px solid rgba(255,255,255,.8);border-radius:50%;object-fit:cover;object-position:50% 9%;background:#eef2fb}",
    ".pmb-head__id{min-width:0}.pmb-head__id strong{display:block;overflow:hidden;font-size:15px;font-weight:700;line-height:1.3;text-overflow:ellipsis;white-space:nowrap;color:#fff}",
    ".pmb-badge{display:inline-flex;align-items:center;gap:5px;margin-top:4px;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.16);color:#fff;font-size:10.5px;font-weight:600;line-height:1.5}",
    ".pmb-badge i{width:7px;height:7px;border-radius:50%;background:#51d88a}",
    ".pmb-lang{display:flex;border:1px solid rgba(255,255,255,.45);border-radius:5px;overflow:hidden}",
    ".pmb-lang button{padding:4px 7px;border:0;background:transparent;color:#fff;font:600 11px/1.2 Montserrat,Arial,sans-serif;cursor:pointer}",
    ".pmb-lang button[aria-pressed=true]{background:#fff;color:var(--pmb-primary)}",
    ".pmb-close{display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:50%;color:#fff;background:rgba(255,255,255,.12);font:400 27px/1 Arial,sans-serif;cursor:pointer}",
    ".pmb-close:hover{background:rgba(255,255,255,.22)}",
    ".pmb-msgs{flex:1;min-height:0;padding:16px 14px 10px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;background:#f5f7fc;scrollbar-width:thin;scrollbar-color:#c6cde2 transparent}",
    ".pmb-msg{display:flex;align-items:flex-end;gap:8px;margin-bottom:12px;animation:pmbIn .25s ease}",
    "@keyframes pmbIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
    ".pmb-msg>img{flex:0 0 34px;width:34px;height:34px;border-radius:50%;object-fit:cover;object-position:50% 9%;background:#e6ebf7}",
    ".pmb-bubble{max-width:calc(100% - 50px);padding:10px 12px;border-radius:6px 6px 6px 2px;color:#27304f;background:#fff;box-shadow:0 2px 8px rgba(29,42,88,.08);font-size:13px;line-height:1.55;overflow-wrap:anywhere}",
    ".pmb-bubble p,.pmb-bubble li,.pmb-bubble blockquote{font-family:inherit;font-weight:400;letter-spacing:0}.pmb-bubble p{margin:0 0 6px;color:inherit;font-size:inherit;line-height:inherit}.pmb-bubble p:last-child{margin-bottom:0}",
    ".pmb-bubble ul{margin:2px 0 6px;padding-left:16px}.pmb-bubble li{margin:2px 0}",
    ".pmb-bubble blockquote{margin:4px 0 8px;padding:6px 9px;border-left:3px solid #f7b500;background:#fbf8ee;color:#3a3f55;font-size:12.5px}",
    ".pmb-bubble a{color:var(--pmb-primary);font-weight:700;text-decoration:underline}",
    ".pmb-bubble .pmb-tag{display:inline-block;margin-bottom:5px;color:var(--pmb-primary);font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.3px}",
    ".pmb-bubble .pmb-tag--weak{color:#b4530b}",
    ".pmb-msg--user{justify-content:flex-end}.pmb-msg--user .pmb-bubble{color:#fff;background:var(--pmb-primary);border-radius:6px 6px 2px 6px;box-shadow:none}",
    ".pmb-msg--system{justify-content:center}.pmb-msg--system .pmb-bubble{max-width:100%;background:#e8f6ee;color:#1f6b43;box-shadow:none;font-size:11.5px;font-weight:600;text-align:center;border-radius:999px;padding:5px 12px}",
    ".pmb-typing .pmb-bubble{display:flex;gap:4px;padding:13px 15px}",
    ".pmb-typing i{width:6px;height:6px;border-radius:50%;background:#98a1bd;animation:pmbDot 1s infinite ease-in-out}",
    ".pmb-typing i:nth-child(2){animation-delay:.15s}.pmb-typing i:nth-child(3){animation-delay:.3s}",
    "@keyframes pmbDot{0%,60%,100%{transform:translateY(0);opacity:.55}30%{transform:translateY(-4px);opacity:1}}",
    ".pmb-extra{margin:-4px 0 14px 42px}",
    ".pmb-label{display:block;margin:0 0 5px;color:#737d9c;font-size:10px;font-weight:700;text-transform:uppercase}",
    ".pmb-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}",
    ".pmb-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;padding:5px 9px;border:1px solid #cdd5ec;border-radius:999px;background:#fff;color:var(--pmb-primary)!important;font:600 11px/1.3 Montserrat,Arial,sans-serif;text-decoration:none!important;transition:background .15s,border-color .15s}",
    ".pmb-chip:hover{border-color:var(--pmb-primary);background:#f0f3ff}",
    ".pmb-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:210px}",
    ".pmb-chip b{padding:1px 5px;border-radius:4px;background:#eef1fb;color:#4a5684;font-size:9.5px;font-weight:700;text-transform:uppercase}",
    ".pmb-card{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;margin-bottom:8px;padding:10px 12px;border:1px solid #cdd5ec;border-left:4px solid #f7b500;border-radius:6px;background:#fff}",
    ".pmb-card strong{display:block;color:var(--pmb-primary);font-size:12.5px}.pmb-card small{display:block;color:#5d6685;font-size:11px;line-height:1.4}",
    ".pmb-card a,.pmb-card button{padding:7px 11px;border:0;border-radius:5px;background:var(--pmb-primary);color:#fff!important;font:600 11px/1.2 Montserrat,Arial,sans-serif;text-decoration:none!important;cursor:pointer;white-space:nowrap}",
    ".pmb-sugg{display:grid;gap:7px}",
    ".pmb-sugg button{width:fit-content;max-width:100%;padding:7px 10px;border:1px solid #cdd5ec;border-radius:5px;color:var(--pmb-primary);background:#fff;font:600 11px/1.4 Montserrat,Arial,sans-serif;text-align:left;cursor:pointer}",
    ".pmb-sugg button:hover{border-color:var(--pmb-primary);background:#f0f3ff}",
    ".pmb-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 12px;background:#fff;border-top:1px solid #eef0f6}",
    ".pmb-actions button{padding:6px 10px;border:1px solid #cdd5ec;border-radius:5px;color:var(--pmb-primary);background:#f0f3ff;font:600 11px/1.4 Montserrat,Arial,sans-serif;cursor:pointer}",
    ".pmb-actions span{color:#626d87;font-size:11px;line-height:1.4}",
    ".pmb-form{display:grid;grid-template-columns:minmax(0,1fr) 42px;align-items:end;gap:8px;padding:10px 12px;border-top:1px solid #e2e6f1;background:#fff;margin:0}",
    ".pmb-form textarea{display:block;width:100%;min-height:42px;max-height:104px;margin:0;padding:10px 12px;resize:none;border:1px solid #d2d8e7;border-radius:6px;color:#242c4a;background:#fff;font:400 13px/1.5 Montserrat,Arial,sans-serif;box-shadow:none}",
    ".pmb-form textarea:focus{border-color:var(--pmb-primary);outline:0}",
    ".pmb-form button{display:grid;place-items:center;width:42px;height:42px;padding:0;border:0;border-radius:6px;color:#fff;background:var(--pmb-primary);cursor:pointer}",
    ".pmb-form button:disabled{opacity:.55;cursor:wait}",
    ".pmb-note{margin:0;padding:0 12px 8px;color:#8b93aa;background:#fff;font-size:9.5px;line-height:1.35;text-align:center}",
    "@media (max-width:600px){.pmb-fab{left:auto;right:12px;bottom:12px;--pmb-avatar:62px}.pmb-launcher__label{display:none}",
    ".pmb-fab .pmb-chat{position:fixed;right:8px;left:8px;bottom:calc(62px + 20px);width:auto;height:min(620px,calc(100dvh - 94px));min-height:390px;transform-origin:bottom right}",
    ".pmb-head{grid-template-columns:50px minmax(0,1fr) auto 36px;min-height:74px;padding:10px 11px}.pmb-chat--inline .pmb-head{grid-template-columns:50px minmax(0,1fr) auto}",
    ".pmb-head__avatar{width:50px;height:50px}.pmb-msgs{padding:13px 11px 8px}.pmb-bubble{font-size:12.5px}.pmb-extra{margin-left:0}}",
    "@media (prefers-reduced-motion:reduce){.pmb-launcher,.pmb-fab .pmb-chat,.pmb-msg,.pmb-typing i{transition:none;animation:none}}"
  ].join("\n");

  function injectCss() {
    if (document.getElementById("pmb-style")) return;
    var st = document.createElement("style");
    st.id = "pmb-style";
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  // ------------------------------------------------------------ engine loading
  function loadScript(url) {
    return new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = url;
      s.onload = ok;
      s.onerror = function () { fail(new Error("cannot load " + url)); };
      document.head.appendChild(s);
    });
  }
  var engine = null;
  function getEngine() {
    if (!engine) {
      engine = (window.POLYCCSearch ? Promise.resolve() : loadScript(KIT + "search.js").catch(function (e) { console.warn(e); }))
        .then(function () { return window.PembantuEngine ? null : loadScript(HERE + "assistant.js"); })
        .then(function () { return window.PembantuEngine.load(); });
      engine.catch(function () { engine = null; });
    }
    return engine;
  }

  // ------------------------------------------------------------ rendering helpers
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function linkify(s) {
    return esc(s).replace(/https?:\/\/[^\s|<)]+/g, function (u) {
      var clean = u.replace(/[.,;:]+$/, "");
      return '<a href="' + clean + '" target="_blank" rel="noopener">' + clean.replace(/^https?:\/\//, "").replace(/\/$/, "") + "</a>" + u.slice(clean.length);
    });
  }
  function formatAnswer(text) {
    var out = [], list = [];
    function flush() { if (list.length) { out.push("<ul>" + list.join("") + "</ul>"); list = []; } }
    String(text).split("\n").forEach(function (line) {
      if (/^•\s*/.test(line)) { list.push("<li>" + linkify(line.replace(/^•\s*/, "")) + "</li>"); return; }
      flush();
      if (/^“[\s\S]*”$/.test(line)) out.push("<blockquote>" + linkify(line.slice(1, -1)) + "</blockquote>");
      else if (line.trim()) out.push("<p>" + linkify(line) + "</p>");
    });
    flush();
    return out.join("");
  }
  var SRC_TAG = { dokumen: "PDF", laman: "Laman", berita: "Berita", program: "Program", institusi: "Institusi", ambilan: "Ambilan", luar: "Luar" };

  // ------------------------------------------------------------ chat widget
  function Chat(mode) {
    var self = this;
    this.mode = mode;
    this.history = [];
    this.busy = false;
    var root = this.root = el("section", "pmb-chat pmb-chat--" + mode);
    root.id = mode === "panel" ? "pmb-panel" : "pmb-inline";
    root.setAttribute("aria-label", "Pembantu Maya POLYCC");
    root.innerHTML =
      '<header class="pmb-head"><img class="pmb-head__avatar" src="' + AVATAR + '" alt="" width="58" height="58">' +
      '<div class="pmb-head__id"><strong>Pembantu Maya POLYCC</strong><span class="pmb-badge"><i></i><span data-t="badge"></span></span></div>' +
      '<div class="pmb-lang" role="group" aria-label="Bahasa / Language"><button type="button" data-lang="ms">BM</button><button type="button" data-lang="en">EN</button></div>' +
      (mode === "panel" ? '<button type="button" class="pmb-close">&times;</button>' : "") + "</header>" +
      '<div class="pmb-msgs" role="log" aria-live="polite" aria-relevant="additions"></div>' +
      '<div class="pmb-actions"><button type="button" data-admin></button><span data-notice role="status"></span></div>' +
      '<form class="pmb-form"><label class="screen-reader-text" for="pmb-input-' + mode + '" style="position:absolute;left:-9999px">Soalan anda</label>' +
      '<textarea id="pmb-input-' + mode + '" maxlength="500" rows="1" required></textarea>' +
      '<button type="submit"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg></button></form>' +
      '<p class="pmb-note" data-t="note"></p>';
    this.msgs = root.querySelector(".pmb-msgs");
    this.input = root.querySelector("textarea");
    this.sendBtn = root.querySelector(".pmb-form button");
    root.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); self.send(self.input.value); });
    this.input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); self.send(self.input.value); }
    });
    root.querySelector("[data-admin]").addEventListener("click", function () { self.admin(); });
    Array.prototype.forEach.call(root.querySelectorAll("[data-lang]"), function (b) {
      b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
    });
    this.applyLang();
    this.greet();
  }
  Chat.prototype.applyLang = function () {
    var t = T[lang], r = this.root;
    Array.prototype.forEach.call(r.querySelectorAll("[data-t]"), function (n) { n.textContent = t[n.getAttribute("data-t")]; });
    Array.prototype.forEach.call(r.querySelectorAll("[data-lang]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang)); });
    r.querySelector("[data-admin]").textContent = t.admin;
    this.input.placeholder = t.placeholder;
    this.sendBtn.setAttribute("aria-label", t.send);
    var c = r.querySelector(".pmb-close");
    if (c) c.setAttribute("aria-label", t.close);
  };
  Chat.prototype.scroll = function () { this.msgs.scrollTop = this.msgs.scrollHeight; };
  Chat.prototype.bot = function (html) {
    var m = el("div", "pmb-msg pmb-msg--bot");
    m.innerHTML = '<img src="' + AVATAR + '" alt="" width="34" height="34"><div class="pmb-bubble">' + html + "</div>";
    this.msgs.appendChild(m);
    this.scroll();
    return m;
  };
  Chat.prototype.user = function (text) {
    var m = el("div", "pmb-msg pmb-msg--user", '<div class="pmb-bubble">' + esc(text) + "</div>");
    this.msgs.appendChild(m);
    this.scroll();
  };
  Chat.prototype.system = function (text) {
    this.msgs.appendChild(el("div", "pmb-msg pmb-msg--system", '<div class="pmb-bubble">' + esc(text) + "</div>"));
    this.scroll();
  };
  Chat.prototype.suggestions = function (list, label) {
    var self = this, box = el("div", "pmb-extra");
    box.appendChild(el("span", "pmb-label", esc(label || T[lang].suggest)));
    var g = el("div", "pmb-sugg");
    list.forEach(function (q) {
      var b = el("button", "", esc(q));
      b.type = "button";
      b.addEventListener("click", function () { if (q === "Chat dengan admin") self.admin(); else self.send(q); });
      g.appendChild(b);
    });
    box.appendChild(g);
    this.msgs.appendChild(box);
    this.scroll();
  };
  Chat.prototype.greet = function () {
    this.bot("<p>" + esc(T[lang].greet) + "</p>");
    this.suggestions(T[lang].samples);
  };
  // Unanswered questions and admin requests go to the Admin Enquiry Copilot's manual queue (polycc-ai/admin-enquiry/).
  function queueForAdmin(q, reason) {
    q = String(q || "").trim();
    if (!q) return;
    try {
      var list = JSON.parse(localStorage.getItem("polycc-admin-queue") || "[]");
      var same = list.filter(function (x) { return x.q === q; })[0];
      if (same) { if (reason === "admin") same.reason = "admin"; }
      else list.push({ id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), q: q, reason: reason, page: location.pathname, at: Date.now() });
      localStorage.setItem("polycc-admin-queue", JSON.stringify(list.slice(-50)));
      window.dispatchEvent(new Event("polycc-admin-queue"));
    } catch (e) { /* private mode */ }
  }
  Chat.prototype.admin = function () {
    var self = this, t = T[lang];
    var asked = this.history.filter(function (h) { return h.role === "user"; }).pop();
    if (asked) queueForAdmin(asked.text, "admin");
    this.system(t.sent);
    this.root.querySelector("[data-notice]").textContent = t.sent;
    var fab = this.root.closest(".pmb-fab");
    if (fab) fab.classList.add("has-admin");
    setTimeout(function () { self.bot("<p>" + esc(t.adminReply) + "</p>"); }, 700);
  };
  Chat.prototype.render = function (r) {
    var self = this, t = T[lang];
    var tag = r.weak ? '<span class="pmb-tag pmb-tag--weak">' + t.weak + "</span>" : '<span class="pmb-tag">' + t.badge + "</span>";
    this.bot(tag + formatAnswer(r.answer));
    var box = el("div", "pmb-extra");
    if (r.sources && r.sources.length) {
      box.appendChild(el("span", "pmb-label", t.sources));
      var chips = el("div", "pmb-chips");
      r.sources.forEach(function (s) {
        var a = el("a", "pmb-chip");
        a.href = s.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.title = s.title + (s.page ? " (" + t.page + " " + s.page + ")" : "");
        a.innerHTML = "<b>" + esc(SRC_TAG[s.source] || s.source) + "</b><span>" + esc(s.title) + "</span>" +
          (s.page ? "<em style='font-style:normal;color:#737d9c'>" + t.page + " " + s.page + "</em>" : "");
        chips.appendChild(a);
      });
      box.appendChild(chips);
    }
    if (r.handoff) {
      var h = r.handoff, card = el("div", "pmb-card");
      card.setAttribute("data-handoff", h.feature);
      card.innerHTML = "<div><strong>" + esc(t.feature[h.feature] || h.feature) + "</strong><small>" + esc(h.reason || "") + "</small></div>";
      if (h.feature === "admin") {
        var b = el("button", "", esc(t.admin));
        b.type = "button";
        b.addEventListener("click", function () { self.admin(); });
        card.appendChild(b);
      } else {
        var a = el("a", "", esc(t.open + " " + (t.feature[h.feature] || "")) + " &rarr;");
        a.href = h.url;
        card.appendChild(a);
      }
      box.appendChild(card);
    }
    if (box.childNodes.length) this.msgs.appendChild(box);
    if (r.suggestions && r.suggestions.length) this.suggestions(r.suggestions);
    this.scroll();
  };
  Chat.prototype.send = function (text) {
    var self = this;
    text = String(text || "").trim();
    if (!text || this.busy) return Promise.resolve();
    if (/^chat dengan admin$/i.test(text)) { this.input.value = ""; this.user(text); this.admin(); return Promise.resolve(); }
    this.busy = true;
    this.sendBtn.disabled = true;
    this.input.value = "";
    this.user(text);
    var typing = el("div", "pmb-msg pmb-msg--bot pmb-typing", '<img src="' + AVATAR + '" alt="" width="34" height="34"><div class="pmb-bubble"><i></i><i></i><i></i></div>');
    this.msgs.appendChild(typing);
    this.scroll();
    var started = Date.now(), hist = this.history.slice(-6);
    return getEngine().then(function (e) { return e.answer(text, lang, hist); }).then(function (r) {
      return new Promise(function (ok) { setTimeout(function () { ok(r); }, Math.max(0, 450 - (Date.now() - started))); });
    }).then(function (r) {
      typing.remove();
      self.history.push({ role: "user", text: text }, { role: "bot", text: r.answer });
      self.root.setAttribute("data-last-intent", r.intent);
      if (r.weak) queueForAdmin(text, "weak");
      self.render(r);
      return r;
    }).catch(function (err) {
      console.error(err);
      typing.remove();
      self.bot("<p>" + esc(T[lang].error) + "</p>");
    }).then(function (r) {
      self.busy = false;
      self.sendBtn.disabled = false;
      return r;
    });
  };
  Chat.prototype.type = function (text) {
    var self = this, i = 0;
    this.input.focus({ preventScroll: true });
    return new Promise(function (ok) {
      (function step() {
        self.input.value = text.slice(0, ++i);
        if (i < text.length) setTimeout(step, 22); else setTimeout(ok, 200);
      })();
    });
  };
  Chat.prototype.demo = function (questions) {
    var self = this, qs = questions || ["Bila pendaftaran Sesi II 2026/2027?",
      "Boleh saya masuk Diploma Kejuruteraan Awam dengan SPM saya?", "Pelajar boleh merokok di kampus?"];
    this.root.setAttribute("data-demo", "running");
    return qs.reduce(function (p, q) {
      return p.then(function () { return self.type(q); }).then(function () { return self.send(q); })
        .then(function () { return new Promise(function (ok) { setTimeout(ok, 900); }); });
    }, getEngine()).then(function () { self.root.setAttribute("data-demo", "done"); });
  };

  // ------------------------------------------------------------ mounting
  var chats = [], fab = null;
  function setLang(l) {
    lang = l === "en" ? "en" : "ms";
    try { localStorage.setItem("pmb-lang", lang); } catch (e) { /* private mode */ }
    chats.forEach(function (c) { c.applyLang(); });
    document.dispatchEvent(new CustomEvent("pembantu:lang", { detail: lang }));
  }
  function primary() { return chats[0]; }

  function mountFloating() {
    fab = el("div", "pmb-fab");
    fab.setAttribute("data-pembantu-launcher", "");
    var btn = el("button", "pmb-launcher", '<img src="' + AVATAR + '" alt="" width="68" height="68">' +
      '<span class="pmb-launcher__status" aria-hidden="true"></span><span class="pmb-launcher__label">' + T[lang].launcher + "</span>");
    btn.type = "button";
    btn.setAttribute("aria-label", T[lang].openLabel);
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "pmb-panel");
    var chat = new Chat("panel");
    chats.push(chat);
    fab.appendChild(chat.root);
    fab.appendChild(btn);
    chat.root.setAttribute("aria-hidden", "true");
    btn.addEventListener("click", function () { toggle(); });
    chat.root.querySelector(".pmb-close").addEventListener("click", function () { toggle(false); btn.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && fab.classList.contains("is-open")) toggle(false); });
    document.body.appendChild(fab);
    function toggle(force) {
      var open = force == null ? !fab.classList.contains("is-open") : force;
      fab.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      chat.root.setAttribute("aria-hidden", String(!open));
      if (open) { getEngine(); setTimeout(function () { chat.input.focus({ preventScroll: true }); }, 220); }
    }
    fab._toggle = toggle;
  }

  function mountInline(host) {
    var chat = new Chat("inline");
    chats.push(chat);
    host.appendChild(chat.root);
    getEngine();
    Array.prototype.forEach.call(document.querySelectorAll("[data-pmb-ask]"), function (b) {
      b.addEventListener("click", function () {
        chat.root.scrollIntoView({ behavior: "smooth", block: "nearest" });
        chat.send(b.getAttribute("data-pmb-ask"));
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-pmb-demo]"), function (b) {
      b.addEventListener("click", function () { b.disabled = true; chat.demo().then(function () { b.disabled = false; }); });
    });
  }

  function init() {
    injectCss();
    var host = document.querySelector("[data-pembantu-mount]");
    var params = new URLSearchParams(location.search);
    if (host) {
      mountInline(host);
      if (params.get("demo") === "1") setTimeout(function () { primary().demo(); }, 300);
    } else {
      mountFloating();
      if (params.get("pembantu") === "demo") { fab._toggle(true); primary().demo(); }
    }
  }

  window.PembantuMaya = {
    open: function () { if (fab) fab._toggle(true); },
    close: function () { if (fab) fab._toggle(false); },
    ask: function (q) { if (fab) fab._toggle(true); return primary().send(q); },
    demo: function (qs) { if (fab) fab._toggle(true); return primary().demo(qs); },
    setLang: setLang,
    lang: function () { return lang; },
    engine: getEngine
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
