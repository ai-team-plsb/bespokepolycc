# Real Micro-C courses in Kursus Pendek: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kursus Pendek recommends the 18 real Micro-C courses (with colleges, packages, requirements and a link to register on the official portal) alongside its demo courses, and Pembantu Maya answers Micro-C questions from the portal FAQ.

**Architecture:** A one-off Node script copies the public Micro-C portal into a static data file. A small pure module ranks Micro-C courses and finds colleges by state; `px.js` (Kursus Pendek, agent `psh`) merges its results with the demo courses and renders a "Micro-C rasmi" card. Pembantu Maya gets a `microc` intent answering from the FAQ copied into its data file.

**Tech Stack:** Plain browser JS (ES5 style, IIFEs, as in `ai/px/px.js`), static JSON, Node 24 for the extraction script and `node --test` tests. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-10-micro-c-kursus-pendek-design.md`

## Global Constraints

- Source: `https://ambilan.mypolycc.edu.my/MCV2/` (`courses.asp`, `course_detail.asp?id=N`, `faq.asp`); record extraction date `2026-12-10` and source URL in the data.
- Real values only under the "Micro-C rasmi" badge: fee `RM 200`, `Teori 30% · Praktikal 70%`, `Norma 10 pelajar`, "dalam talian teradun atau bersemuka", "Diiktiraf MQA & MBOT", entry requirements as published. No hours, income or intake dates for Micro-C courses (not published): show nothing rather than a guess.
- Registration always finishes on the portal: button **"Daftar / Lihat pakej"** → `https://ambilan.mypolycc.edu.my/MCV2/course_detail.asp?id=<id>#senarai_pakej`, `target="_blank" rel="noopener"`.
- Demo courses keep their existing values and stay labelled as demo/example.
- The page never calls the portal at runtime; data is static.
- Static site, relative paths only (works on GitHub Pages and from `npx serve`).
- Code style matches the surrounding file (px.js: compact ES5; assistant.js: readable ES5). BM user-facing text.
- Do not `git commit` unless the user asks.

## Review Focus

1. **Pages that load `px.js` without the Micro-C files** (banding-program, latihan-industri, cari-bantuan, industri): Kursus Pendek code must not throw when `window.PXMicroC` is missing; other agents unaffected. → Task 3 Step 4.
2. **State with no Micro-C college** (e.g. Perlis, Sabah): the card says the course is not offered in that state and lists the nearest states that offer it, never an empty list. → Task 2 test `collegesIn falls back to neighbour states`.
3. **No state chosen**: card lists the number of states and colleges, no "nearest" wording. → Task 2 test `collegesIn with no state`.
4. **Interest typed in free text only** (e.g. "nak buka kedai gunting rambut"): Micro-C Dandanan Rambut must still surface through the field keywords. → Task 2 test `rank uses detected interests`.
5. **Budget below RM 200**: Micro-C courses are marked "atas bajet", not hidden. → Task 2 test `rank flags over budget`.

---

### Task 1: Extract the Micro-C portal into a data file

**Files:**
- Create: `tools/microc_extract.mjs`
- Create: `ai/px/microc-data.js` (generated)
- Test: `tests/microc-data.test.mjs`

**Interfaces:**
- Produces: `ai/px/microc-data.js` assigning `window.PX_MICROC_DATA = { source, extracted, faq: [{q, a}], courses: [Course] }` where
  `Course = { id: number, name: string, field: string, synopsis: string, outcomes: string[], requirements: string[], states: { [STATE_UPPER]: [{ college: string, pakej: string, modules: string[] }] } }`.
  A `.js` global (not `.json`) so `runPsh` stays synchronous and works without fetch; this is the builder call replacing the spec's `microc.json`.

- [ ] **Step 1: Write the failing test** `tests/microc-data.test.mjs` (load the file in `node:vm` with a `window` object):
  - `18 courses, unique ids` — `courses.length === 18`, ids unique, ids ⊂ 1..19, 4 not present.
  - `every course is complete` — non-empty `name`, `synopsis`, `outcomes.length >= 3`, `requirements` includes an entry matching `/16 tahun/`, at least one state with at least one college, every package has `modules.length >= 1`.
  - `fields are known` — every `field` ∈ `["digital","bakeri","kulinari","jahitan","kecantikan","automotif","elektrik","pertanian","bahasa","pelancongan","binaan","mekanikal","bisnes"]`.
  - `Fesyen dan Pakaian matches the portal` — course id 1: `field === "jahitan"`, `states.JOHOR` has colleges `"Kolej Komuniti Pagoh"` and `"Kolej Komuniti Pasir Gudang"`, `states.PERAK` includes `"Kolej Komuniti Gerik"`.
  - `faq has 10 answers` — `faq.length === 10`, each `a.length > 40`.
  - `extracted === "2026-12-10"`, `source === "https://ambilan.mypolycc.edu.my/MCV2/"`.

- [ ] **Step 2: Run to verify it fails**
  Run: `node --test tests/microc-data.test.mjs` — Expected: FAIL (file not found).

- [ ] **Step 3: Implement `tools/microc_extract.mjs`**
  Node 24 global `fetch`; read `courses.asp` for the id list, each `course_detail.asp?id=N`, and `faq.asp`; parse with regex over the HTML (sections: "Sinopsis Program", "Ilmu yang akan dipelajari", "Syarat Kemasukan", "Senarai Pakej" grouped by state heading → college → "PAKEJ n" → "Modul:" list). Strip tags, collapse whitespace, decode entities. Upper-case state names. Field map (fixed):
  `Fesyen dan Pakaian→jahitan, Pastri→bakeri, Kulinari→kulinari, Teknologi Pemprosesan Makanan→kulinari, Dandanan Rambut→kecantikan, Teknologi Maklumat→digital, Teknologi Elektrik→elektrik, Teknologi Telekomunikasi→elektrik, Teknologi Penyejukan dan Penyamanan Udara→elektrik, Landskap→pertanian, Pengembaraan Pelancongan→pelancongan, Operasi Perhotelan→pelancongan, Teknologi Pembinaan Bangunan→binaan, Penyeliaan Tapak Bina→binaan, Rekabentuk dan Pembuatan Perabot→binaan, Teknologi Penyenggaraan Industri→mekanikal, Teknologi Pembuatan→mekanikal, Pengoperasian Perniagaan→bisnes`.
  Unknown name → exit non-zero. Write `ai/px/microc-data.js` with a header comment (source, date, "generated by tools/microc_extract.mjs; do not edit by hand"). Sleep 300 ms between requests.

- [ ] **Step 4: Run the script, then the test**
  Run: `node tools/microc_extract.mjs` then `node --test tests/microc-data.test.mjs` — Expected: script prints `18 courses, 10 FAQ`; tests PASS. If the parse disagrees with the portal, fix the parser, not the data.

### Task 2: Ranking and college lookup

**Files:**
- Create: `ai/px/microc.js`
- Test: `tests/microc.test.mjs`

**Interfaces:**
- Consumes: `window.PX_MICROC_DATA` (Task 1).
- Produces: `window.PXMicroC = { data, FEE: 200, url(id) -> string, rank(a) -> [{ course, s, over, inState }], collegesIn(course, state, nb) -> { mode: "same"|"near"|"any", states: string[], colleges: [{state, college, pakej, modules}] } }`
  where `a = { tt: {field: weight}, has: bool, profile: string, budget: number, state: string }` (`tt`/`has` are computed in `runPsh` exactly as today) and `nb` is px.js's `NB` neighbour map.
  Scoring (mirrors demo scoring so lists merge fairly): `s = tt[field] || 0`; if `has && !s` then `s = -1`; `+2` if `profile !== "oku"`; `over = FEE > budget`, `s += over ? -2 : 1`; `+1` real-course bonus; `inState = !!(state && course.states[state])`, `+1` if `inState`.

- [ ] **Step 1: Write failing tests** in `tests/microc.test.mjs` (vm-load `microc-data.js` then `microc.js`):
  - `url builds portal link` — `url(1) === "https://ambilan.mypolycc.edu.my/MCV2/course_detail.asp?id=1#senarai_pakej"`.
  - `rank uses detected interests` — `rank({tt:{kecantikan:3},has:true,profile:"usahawan",budget:250,state:""})[0].course.name` contains `"Dandanan Rambut"`.
  - `rank flags over budget` — with `budget:150` every result has `over === true` and results are not empty.
  - `rank prefers courses in the chosen state` — with `tt:{jahitan:4}`, `state:"JOHOR"`, Fesyen dan Pakaian has `inState === true`.
  - `collegesIn same state` — Fesyen dan Pakaian, `"PERAK"` → `mode "same"`, colleges include Gerik, Batu Gajah, Manjung.
  - `collegesIn falls back to neighbour states` — Fesyen dan Pakaian, `"PERLIS"` with `nb={PERLIS:["KEDAH"],KEDAH:["PERLIS","PULAU PINANG","PERAK"]}` → `mode "near"`, `colleges.length > 0`, every college's state ≠ `"PERLIS"`. If neither the state nor its neighbours offer it, `mode "any"` with all states.
  - `collegesIn with no state` — `mode "any"`, `states.length` equals number of keys in `course.states`.

- [ ] **Step 2: Run to verify they fail** — `node --test tests/microc.test.mjs` — Expected: FAIL.

- [ ] **Step 3: Implement `ai/px/microc.js`** as an IIFE; if `window.PX_MICROC_DATA` is missing, define nothing. "near" = the chosen state's `nb` neighbours that offer the course (one level only), falling back to "any".

- [ ] **Step 4: Run tests** — `node --test tests/` — Expected: all PASS.

### Task 3: Kursus Pendek shows Micro-C results

**Files:**
- Modify: `ai/px/px.js:272-289` (KURSUS PSH block), `ai/px/px.js:306` (FAQ entry "Micro-Credentials"), `ai/px/px.js:352` (`steps` text)
- Modify: `ai/px/px.css` (append Micro-C card rules)
- Modify: `polycc-ai/kursus-pendek/index.html:722-723` (load `microc-data.js` and `microc.js` before `px.js`)

**Interfaces:**
- Consumes: `window.PXMicroC` (Task 2). Must work when it is undefined (other pages load px.js alone).

- [ ] **Step 1: Add the four interest fields** to `PT` (chips appear automatically):
  `pelancongan:["🧳","Pelancongan & hotel",["pelancongan","hotel","homestay","tour","pelancong","resort"]]`,
  `binaan:["🏗️","Binaan & perabot",["bina","binaan","rumah","renovate","ubah suai","perabot","kayu","tukang","kontraktor"]]`,
  `mekanikal:["🔧","Mekanikal & kilang",["mesin","kilang","penyelenggaraan","pembuatan","mekanikal","operator"]]`,
  `bisnes:["📊","Perniagaan & pejabat",["bisnes","perniagaan","akaun","kedai","pejabat","jualan","pentadbiran"]]`.

- [ ] **Step 2: Merge Micro-C into `runPsh`.** Build the demo list as today, then if `window.PXMicroC` exists append `PXMicroC.rank({tt,has,profile:pp,budget:bud,state:st})` items, sort all by `s`, keep top 4. Micro-C items render with the existing `ring`/`px-card` shell plus:
  badge `✅ Micro-C rasmi`; meta `💰 RM200` (+ over/within budget class as demo), `📚 Teori 30% · Praktikal 70%`, `🌐 Dalam talian teradun / bersemuka`, `🏅 Diiktiraf MQA & MBOT`;
  `📍` colleges from `collegesIn(course, st, NB)` — "same": up to 3 college names in the state + "Pakej: <modules of first package>"; "near": `"Tiada di <State>. Terdekat: "` + up to 3 `college (State)`; "any": `"Ditawarkan di <n> kolej, <m> negeri"`;
  a 3-line requirement checklist (`✓ Warganegara Malaysia`, `✓ Umur 16 tahun ke atas`, `✓ Boleh membaca, menulis & mengira`);
  `Laluan: Micro-C → Sijil penuh Kolej Komuniti → Diploma (pindahan kredit)`;
  button `Daftar / Lihat pakej` → `PXMicroC.url(id)`.
  Demo cards are unchanged and get a small `DATA DEMO` tag.
- [ ] **Step 3: Summary, stats and plan when #1 is Micro-C.** Stats: hours tile shows `Ikut pakej`; fee `RM200`. The 4-week plan becomes the real steps: `Pra-daftar di portal` → `Kelas bermula bila cukup 10 pelajar` → `Amali 70%` → `Sijil Micro-C & sambung sijil penuh`. Income sentence only uses demo courses with income data (unchanged rule). Step label: `"Menapis "+(PSHC.length+(window.PXMicroC?PXMicroC.data.courses.length:0))+" kursus"`.
- [ ] **Step 4: FAQ entry at line 306** — replace its answer with the real facts: 18 kursus Micro-C di Kolej Komuniti, RM200, teori 30%/praktikal 70%, diiktiraf MQA & MBOT, pindahan kredit ke diploma; keep the guideline mention.
- [ ] **Step 5: Verify in the browser** (`npx serve` on port 3000):
  - `/polycc-ai/kursus-pendek/?demo=1` (suri rumah, bakeri, Kedah): a "Micro-C rasmi" Pastri card appears with Kedah colleges or nearest states, and the button opens the portal page at `#senarai_pakej`.
  - Choose Kecantikan + Johor: Dandanan Rambut card shows Johor colleges.
  - Budget RM150: Micro-C cards show "atas bajet".
  - `/polycc-ai/banding-program/`, `/latihan-industri/`, `/cari-bantuan/`, `/industri/?tab=pelajar`: load and run with no console errors (Review Focus 1).

### Task 4: Pembantu Maya answers Micro-C questions

**Files:**
- Modify: `ai/pembantu/data/assistant.json` (add top-level `"microc"`)
- Modify: `ai/pembantu/assistant.js` (rule `MICROC`, `classify`, handler `H.microc`, `SUGGEST` entries)

**Interfaces:**
- Consumes: FAQ from `window.PX_MICROC_DATA.faq` (Task 1), copied into the JSON as
  `"microc": { "source": "https://ambilan.mypolycc.edu.my/MCV2/faq.asp", "portal": "https://ambilan.mypolycc.edu.my/MCV2/", "faq": [{q,a}] , "courses": [names] }` (extend `tools/microc_extract.mjs` to write it so both stay in sync).

- [ ] **Step 1:** `var MICROC = W("micro c", "micro credentials?", "microcredentials?", "mikro kredensial", "kredensial mikro", "mc kolej komuniti");` and in `classify`, directly after the `human_admin` check: `if (MICROC.test(t)) return "microc";`.
- [ ] **Step 2:** `H.microc(t, lang)`: pick the FAQ entry with the most shared non-stopword tokens with `t` (tie or zero → the "Apakah yang dimaksudkan…" entry); answer = that FAQ answer + a line listing course count and fee + a pointer to Kursus Pendek; in `en`, prefix BM content with the existing `BM_NOTE`; sources: FAQ page (`"Soalan Lazim Micro-C"`) and portal. Handoff `{feature:"kursus-pendek", url: "../kursus-pendek/"}` resolved like the other feature links in `launcher.js` (add `"kursus-pendek": "Kursus Pendek"` to both `feature` maps).
- [ ] **Step 3: Verify in the browser** via the "Ada soalan?" chat: "berapa yuran micro-c?" → RM200 answer citing the FAQ; "siapa layak mohon micro credential?" → eligibility answer; "apa itu micro-c" → definition; an unrelated question ("bila ambilan politeknik dibuka") still gets its old intent.

### Task 5: Hub card text

**Files:**
- Modify: `polycc-ai/index.html` (Kursus Pendek card paragraph)
- Modify: `README.md` (Notes: Kursus Pendek now includes real Micro-C data copied 2026-12-10; how to refresh with `node tools/microc_extract.mjs`)

- [ ] **Step 1:** Card text: `Termasuk 18 kursus Micro-C rasmi (RM200) di Kolej Komuniti. Cadangan ikut minat, masa, bajet dan negeri, terus ke pendaftaran.`
- [ ] **Step 2: Verify** `http://localhost:3000/polycc-ai/` shows the new text; run `node --test tests/` once more — all PASS.
