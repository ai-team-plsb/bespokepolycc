// Checks ai/px/microc.js: Micro-C ranking for Kursus Pendek and college lookup by state.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const here = new URL("../ai/px/", import.meta.url);
const window = {};
const ctx = vm.createContext({ window });
vm.runInContext(readFileSync(new URL("microc-data.js", here), "utf8"), ctx);
vm.runInContext(readFileSync(new URL("microc.js", here), "utf8"), ctx);
const M = window.PXMicroC;
const course = (id) => M.data.courses.find((c) => c.id === id);
const base = { tt: {}, has: false, profile: "pekerja", budget: 250, state: "" };

test("url builds portal link", () => {
  assert.equal(M.url(1), "https://ambilan.mypolycc.edu.my/MCV2/course_detail.asp?id=1#senarai_pakej");
});

test("rank uses detected interests", () => {
  const r = M.rank({ ...base, tt: { kecantikan: 3 }, has: true, profile: "usahawan" });
  assert.match(r[0].course.name, /Dandanan Rambut/);
});

test("rank flags over budget", () => {
  const r = M.rank({ ...base, budget: 150 });
  assert.ok(r.length > 0);
  r.forEach((x) => assert.equal(x.over, true));
});

test("rank prefers courses in the chosen state", () => {
  const r = M.rank({ ...base, tt: { jahitan: 4 }, has: true, state: "JOHOR" });
  const f = r.find((x) => x.course.id === 1);
  assert.equal(f.inState, true);
  assert.equal(r[0].course.id, 1);
});

test("rank: unrelated courses score below matching ones when an interest is given", () => {
  const r = M.rank({ ...base, tt: { bakeri: 4 }, has: true });
  assert.equal(r[0].course.field, "bakeri");
  assert.ok(r.filter((x) => x.course.field !== "bakeri").every((x) => x.s < r[0].s));
});

// Review finding: with no interest picked, every Micro-C course outscored matching demo courses (s=4 vs 3).
test("rank gives no fit bonuses when no interest matches", () => {
  M.rank(base).forEach((x) => assert.ok(x.s <= 1, x.course.name + " s=" + x.s));
  M.rank({ ...base, state: "JOHOR" }).forEach((x) => assert.ok(x.s <= 2, x.course.name + " s=" + x.s));
});

test("collegesIn same state", () => {
  const g = M.collegesIn(course(1), "PERAK", {});
  assert.equal(g.mode, "same");
  const names = g.colleges.map((c) => c.college);
  ["Kolej Komuniti Gerik", "Kolej Komuniti Batu Gajah", "Kolej Komuniti Manjung"].forEach((n) => assert.ok(names.includes(n), n));
});

test("collegesIn falls back to neighbour states", () => {
  const nb = { PERLIS: ["KEDAH"], KEDAH: ["PERLIS", "PULAU PINANG", "PERAK"] };
  const g = M.collegesIn(course(1), "KEDAH", nb);
  assert.equal(g.mode, "near");
  assert.ok(g.colleges.length > 0);
  g.colleges.forEach((c) => assert.notEqual(c.state, "KEDAH"));
  const far = M.collegesIn(course(1), "PERLIS", nb);
  assert.equal(far.mode, "any");
  assert.equal(far.states.length, Object.keys(course(1).states).length);
});

test("collegesIn with no state", () => {
  const g = M.collegesIn(course(1), "", {});
  assert.equal(g.mode, "any");
  assert.equal(g.states.length, Object.keys(course(1).states).length);
});
