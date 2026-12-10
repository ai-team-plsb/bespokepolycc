# Real Micro-C courses in Kursus Pendek: design

Date: 2026-12-10 · Status: draft, waiting for approval

## Intent

The Micro-C portal (https://ambilan.mypolycc.edu.my/MCV2/) is POLYCC's lifelong-learning (pembelajaran sepanjang hayat)
short-course offer: RM 200 micro-credential courses at community colleges, open to anyone aged 16+, with a path to a
full certificate and diploma through credit transfer. The prototype's Kursus Pendek tool (`polycc-ai/kursus-pendek/`,
logic in `ai/px/px.js`, agent `psh`) recommends lifelong-learning courses, but every course in it is invented demo
data. Turn Kursus Pendek into an AI solution that recommends the **real** Micro-C courses, so the proposal can show
an AI working on JPPKK's own offer.

## What the portal holds (checked 2026-12-10)

- 18 courses (`courses.asp`), each RM 200, minimum 10 students, 30% theory / 70% practical, MQA/MBOT recognised.
- Each course page (`course_detail.asp?id=1..19`, id 4 unused) has: synopsis, learning outcomes, entry requirements
  (Malaysian, age 16+, can read/write/count, no disability that prevents practical work), and the colleges that offer
  it, grouped by state, each with one or more packages (Pakej 1, 2, 3) listing modules and a "Klik untuk Pra Daftar" link.
- FAQ (`faq.asp`): 10 questions with answers (what MC is, why, benefits, who can apply, fees, how classes run,
  recognition, how to apply, certificate and path after).

## Approaches considered

- **A. Upgrade Kursus Pendek with real Micro-C data (chosen).** One short-course tool; real courses marked
  "Micro-C rasmi", demo courses stay but stay labelled as demo.
- B. A separate Micro-C card and page. Most visible, but two hub tools would both recommend short courses.
- C. One lifelong-learning page with two tabs (Micro-C / other courses). Cleanest split, most work.

Picked A: it replaces invented data with real data, adds no card, and fixes the biggest weakness (the AI
recommends courses that do not exist).

## Design

1. **Data.** Extract the 18 courses once from the public portal into `ai/px/data/microc.json`: name, portal id,
   field (mapped to the tool's existing field chips, e.g. Pastri → bakeri, Dandanan Rambut → kecantikan),
   synopsis, learning outcomes, entry requirements, and per state the colleges with their packages and modules.
   Record the extraction date and source URL in the file. Re-runnable by hand; no live calls from the page.
2. **Recommendations.** Kursus Pendek scores Micro-C courses with the same answers it already asks (interest,
   who you are, time, budget, state). A Micro-C course that fits ranks with or above demo courses. When the user
   picked a state, the result names the colleges in that state that run it (or the nearest states if none).
3. **Result card for a Micro-C course.** Badge "Micro-C rasmi"; RM 200; 30/70 theory/practical; the package
   modules at the chosen college; entry requirements as a short checklist; "Laluan seterusnya: sijil penuh, then
   diploma through credit transfer"; button **Daftar / Lihat pakej** opening the course page on the portal at
   `#senarai_pakej` (the portal's own pre-register buttons are there). Demo courses keep their DATA DEMO label.
4. **Budget answer.** RM 200 is real; demo courses keep their example fees, labelled as examples.
5. **Pembantu Maya.** Add the 10 Micro-C FAQ answers so the chat can answer Micro-C questions, each citing the
   portal FAQ page, and point "which course" questions to Kursus Pendek.
6. **Hub text.** Kursus Pendek card says it now includes the real Micro-C courses.

## Goals / non-goals

- Goal: every Micro-C fact shown (name, fee, college, modules, requirements) matches the portal on the extraction date.
- Non-goal: no registering inside the prototype; the user always finishes on the official portal.
- Non-goal: intake dates and seat availability (the portal does not publish them).
- Anti-goal: an invented fact shown with the "Micro-C rasmi" badge.

## Left to the builder

Exact scoring weights; field mapping for borderline courses; card layout within the existing px.css style.
