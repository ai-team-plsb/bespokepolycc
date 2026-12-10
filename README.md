# POLYCC AI — prototype (static site for GitHub Pages)

A copy of the UI of https://mypolycc.edu.my/v2/ with five AI tools built in, for a proposal to JPPKK.
Not an official site. Every page is marked "Prototaip" and set to noindex.

The site is plain HTML, CSS, JS and JSON: no server, no API keys and no AI service. All logic runs in the browser.

## Upload to GitHub Pages

1. Create a repository (public), for example `polycc-ai`.
2. Upload **everything in this folder** to the repository root, keeping the folders as they are,
   including the hidden `.nojekyll` file. (With git: `git add .`, `git commit`, `git push`.
   The GitHub web uploader has a 100-file limit per upload, so git or GitHub Desktop is easier: about 490 files.)
3. In the repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save.**
4. Wait 1–2 minutes. The site opens at `https://<user-or-org>.github.io/<repo>/`.
   It works under any repository name, because all links are relative.

## Pages

| Page | Path | Demo |
|---|---|---|
| Site copy (home) | `v2/` | — |
| POLYCC AI hub | `polycc-ai/` | — |
| Pembantu Maya 2.0 (chat; also the "Ada soalan?" button on every page) | `polycc-ai/pembantu/` | `?demo=1` |
| Cari Program (eligibility advisor) | `polycc-ai/cari-program/` | `?demo=1` |
| Tanya Dokumen (guideline Q&A) | `polycc-ai/tanya-dokumen/` | `?demo=1` |
| Rakan Industri (industry partner finder) | `polycc-ai/rakan-industri/` | `?demo=1` |
| Statistik POLYCC (stats in plain words) | `polycc-ai/statistik/` | `?demo=1` |
| Banding Program (compare 2-3 programmes) | `polycc-ai/banding-program/` | `?demo=1` |
| Latihan Industri (student placement finder) | `polycc-ai/latihan-industri/` | `?demo=1` |
| Kursus Pendek (PSH course picker) | `polycc-ai/kursus-pendek/` | `?demo=1` |
| Cari Bantuan (financial aid finder) | `polycc-ai/cari-bantuan/` | `?demo=1` |

## Notes

- The last four tools (Banding Program, Latihan Industri, Kursus Pendek, Cari Bantuan) live in `ai/px/` and use built-in demo data (fees, salaries, companies, aid schemes are examples), shown as DATA DEMO.

- Kursus Pendek also recommends the 18 real Micro-C courses (fee, colleges by state, packages, entry requirements),
  copied from the public portal https://ambilan.mypolycc.edu.my/MCV2/ on 2026-12-10 into `ai/px/microc-data.js`.
  Pembantu Maya answers Micro-C questions from the same portal's FAQ (`microc` in `ai/pembantu/data/assistant.json`).
  To refresh both: `node tools/microc_extract.mjs` (Node 18+), then `node --test "tests/*.test.mjs"`.

- PDFs are not included. Links open the live PDF on mypolycc.edu.my at the cited page.
- Canva, Power BI, Google Maps and Facebook embeds load live from their own sites.
- Data was copied from the public site on 2026-12-09. Fees are not published by JPPKK, so none are shown.
