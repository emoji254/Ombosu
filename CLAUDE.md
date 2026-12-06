# Nyaega (repo Ombosu)

A single-file coaching app: `index.html` is the whole app, served by GitHub Pages from `main`.

- After editing `index.html`, `sw.js`, the manifest or icons, run `node tools/update-hashes.js` (CSP script hash and
  service-worker cache name). GitHub checks it with `--check`.
- Tests: `cd tests && npm install && npm test` (Playwright, Chromium).
- Nothing goes to `main` without the owner's explicit approval; show a preview first.

**Pending work (Program analysis, Body distribution, the anatomy muscle map): read
[design/pending/HANDOFF.md](design/pending/HANDOFF.md) first.**
