// Copies the public Micro-C portal (https://ambilan.mypolycc.edu.my/MCV2/) into static data for the prototype.
// Writes ai/px/microc-data.js (Kursus Pendek) and the "microc" key of ai/pembantu/data/assistant.json (Pembantu Maya).
// Run by hand: node tools/microc_extract.mjs [YYYY-MM-DD]   (date defaults to today)
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "https://ambilan.mypolycc.edu.my/MCV2/";
const DATE = process.argv[2] || new Date().toISOString().slice(0, 10);
const ROOT = new URL("../", import.meta.url);

// Course name (without "Sijil ") -> Kursus Pendek interest field (ai/px/px.js PT keys).
const FIELD = {
  "Fesyen dan Pakaian": "jahitan", "Pastri": "bakeri", "Kulinari": "kulinari", "Teknologi Pemprosesan Makanan": "kulinari",
  "Dandanan Rambut": "kecantikan", "Teknologi Maklumat": "digital", "Teknologi Elektrik": "elektrik",
  "Teknologi Telekomunikasi": "elektrik", "Teknologi Penyejukan dan Penyamanan Udara": "elektrik", "Landskap": "pertanian",
  "Pengembaraan Pelancongan": "pelancongan", "Operasi Perhotelan": "pelancongan", "Teknologi Pembinaan Bangunan": "binaan",
  "Penyeliaan Tapak Bina": "binaan", "Rekabentuk dan Pembuatan Perabot": "binaan", "Teknologi Penyenggaraan Industri": "mekanikal",
  "Teknologi Pembuatan": "mekanikal", "Pengoperasian Perniagaan": "bisnes"
};

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function get(path) {
  const r = await fetch(SOURCE + path);
  if (!r.ok) throw new Error(path + ": HTTP " + r.status);
  await sleep(300);
  return r.text();
}
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };
function text(html) {
  return html.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ")
    .replace(/&(#\d+|[a-z]+);/gi, (m, e) => e[0] === "#" ? String.fromCharCode(+e.slice(1)) : (ENT[e.toLowerCase()] ?? m))
    .replace(/[ \t\r]+/g, " ").replace(/ *\n */g, "\n").trim();
}
const one = (s) => text(s).replace(/\s+/g, " ").trim();
function panel(html, title) {
  const i = html.indexOf(title);
  if (i < 0) throw new Error("missing section: " + title);
  const m = html.slice(i).match(/class="accordion_panel">([\s\S]*?)<\/div>\s*<\/div>\s*(?:<div class="accordion_container"|<\/div>)/);
  if (!m) throw new Error("cannot read section: " + title);
  return m[1];
}

function parseCourse(id, html) {
  const tm = html.match(/<h2 class="section_title">([\s\S]*?)<\/h2>/);
  if (!tm) throw new Error("course " + id + ": title not found (portal layout changed?)");
  const title = one(tm[1]);
  const name = title.replace(/^Sijil\s+/i, "");
  if (!FIELD[name]) throw new Error("course " + id + ": no field mapping for '" + name + "'");
  const synopsis = one(panel(html, "Sinopsis Program"));
  const outcomes = [...panel(html, "Ilmu yang akan dipelajari").matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => one(m[1])).filter(Boolean);
  const rs = html.indexOf("Syarat Kemasukan"), re = html.indexOf('id="senarai_pakej"');
  if (rs < 0 || re < rs) throw new Error("course " + id + ": 'Syarat Kemasukan' or package list not found (portal layout changed?)");
  const reqHtml = html.slice(rs, re);
  const requirements = [...reqHtml.matchAll(/team_title"><a[^>]*>([\s\S]*?)<\/a><\/div>\s*<div class="team_subtitle">([\s\S]*?)<\/div>/g)]
    .map((m) => one(m[1]) + ": " + one(m[2]).replace(/^\(|\)$/g, ""));

  // Package list: state <h3>, college <h4>, "Pakej n", then "Modul:" lines.
  const start = html.indexOf('id="senarai_pakej"'), end = html.indexOf("<footer", start);
  const pk = html.slice(start, end > 0 ? end : undefined);
  const marked = pk.replace(/<h3[^>]*>([\s\S]*?)<\/h3>/g, (m, s) => "\n@S " + one(s) + "\n")
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/g, (m, s) => "\n@C " + one(s) + "\n");
  const states = {};
  let state = null, cur = null, inModules = false;
  for (const raw of text(marked).split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("@S ")) { state = line.slice(3).trim().toUpperCase(); states[state] = states[state] || []; cur = null; inModules = false; continue; }
    if (line.startsWith("@C ")) { cur = { college: line.slice(3).trim(), pakej: "", modules: [] }; states[state].push(cur); inModules = false; continue; }
    if (!cur) continue;
    if (/^Pakej\s+\d+$/i.test(line)) { cur.pakej = "Pakej " + line.match(/\d+/)[0]; continue; }
    if (/^Modul:?$/i.test(line)) { inModules = true; continue; }
    if (/Klik untuk Pra Daftar/i.test(line)) continue;
    if (inModules) cur.modules.push(line);
  }
  for (const s of Object.keys(states)) if (!states[s].length) delete states[s];
  return { id, name, field: FIELD[name], synopsis, outcomes, requirements, states };
}

function parseFaq(html) {
  return [...html.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<div class="faq-answer">([\s\S]*?)<\/div>/g)]
    .map((m) => ({ q: one(m[1]), a: text(m[2]).replace(/\n{2,}/g, "\n") }));
}

const list = await get("courses.asp");
const ids = [...new Set([...list.matchAll(/course_detail\.asp\?id=(\d+)/g)].map((m) => +m[1]))];
const courses = [];
for (const id of ids) courses.push(parseCourse(id, await get("course_detail.asp?id=" + id)));
courses.sort((a, b) => a.name.localeCompare(b.name, "ms"));
const faq = parseFaq(await get("faq.asp"));

const data = { source: SOURCE, extracted: DATE, faq, courses };
writeFileSync(new URL("ai/px/microc-data.js", ROOT),
  "/* Micro-C courses copied from " + SOURCE + " on " + DATE + ".\n" +
  "   Generated by tools/microc_extract.mjs; do not edit by hand. */\n" +
  "window.PX_MICROC_DATA = " + JSON.stringify(data, null, 1) + ";\n");

const aPath = new URL("ai/pembantu/data/assistant.json", ROOT);
const assistant = JSON.parse(readFileSync(aPath, "utf8"));
assistant.microc = { source: SOURCE + "faq.asp", portal: SOURCE, extracted: DATE, fee: 200, faq,
  courses: courses.map((c) => ({ id: c.id, name: c.name, states: Object.keys(c.states).length })) };
writeFileSync(aPath, JSON.stringify(assistant));

console.log(courses.length + " courses, " + faq.length + " FAQ");
