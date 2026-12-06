# Handoff: Program analysis, Body distribution and the anatomy muscle map

**Start here.** This one file is enough to pick up the pending work in a new Claude Code session: what the features are,
where the code is, what is done, what is left, the owner's rules, and the images and prompts behind the muscle map.

Written 6 December 2026, updated after main's two updates that day (section 5b). Branch: `claude/exciting-dijkstra-3hitan`.

---

## 1. The owner's rules (follow these first)

1. **Nothing goes to `main` (the live app) without the owner's explicit approval.** Work on a branch, show a preview
   or a try-out, and open a pull request only when asked.
2. **"Do not make any changes yet, let me see a preview first."** For any visible change, build a preview (an Artifact
   page or the try-out) and wait for approval before changing the app.
3. **"Do not merge AI trainer."** The AI coach inside Program analysis must **not** go live. See section 6.
4. Keep the app's design. The owner approved the muscle map as it looks now (section 4); changes to it should be small.

---

## 2. Where everything is

| What | Where |
|---|---|
| The app (one file) | `index.html`. After any edit run `node tools/update-hashes.js` (script hash in the CSP, cache name in `sw.js`). |
| Tests | `tests/` (`cd tests && npm install && npm test`). See `tests/README.md`. |
| Held-back features, switched **on** | commit **`322a4e0`** "Bring back Program analysis and Body distribution, with the new artwork map, on the latest app" |
| Held-back features, switched **off** | commit **`656b093`** "Hold back Program analysis and Body distribution (pending), with the new artwork map" |
| This handoff | `design/pending/HANDOFF.md` |
| Older notes on Program analysis | `design/pending/program-analysis/README.md` |
| Muscle-map source images, traced regions, scripts, standalone preview | `design/pending/muscle-map/` (section 5) |

**The app on `main` today has none of these features.** The live site (GitHub Pages, `emoji254.github.io/Ombosu`)
was checked on 6 Dec 2026: it matches `main` exactly. Program analysis, Body distribution, the new map and the AI
coach are all absent.

### Bring the features back (on a branch, never on main directly)

```bash
git checkout claude/exciting-dijkstra-3hitan      # or a new branch from it
git revert --no-edit 656b093                      # switches all three features back on (one clean revert)
node tools/update-hashes.js
cd tests && npm install && npm test               # expect "All 280 checks passed" (161 with them off)
```

To hold them back again, revert that revert commit. `tests/analysis.js` comes back with the features and is set aside
with them.

If `main` has moved on since, merge `main` into the branch first, then revert `656b093`. A conflict there is usually
the CSP line, `sw.js` and neighbouring CSS: keep both sides' CSS, take the current script hash and cache name, then
run `node tools/update-hashes.js`. The `sw.js` SHELL list must keep the four `img/muscles-*.webp` files.

### Pull request already open

[emoji254/Ombosu#4](https://github.com/emoji254/Ombosu/pull/4) "Fix CI after the move to on-demand export
libraries". It only fixes the checks and tests (no screen changes); the features stay held back in it. The owner
decides when to merge it.

### Tests need two CDN hosts

The tests serve the export libraries from npm, but `npm install` in `tests/` downloads SheetJS from
`cdn.sheetjs.com`. A Claude Code cloud environment must allow `cdn.sheetjs.com` (and `cdnjs.cloudflare.com` to
compare files with the live CDN). The owner's "Ombosu" cloud environment allows both, plus `emoji254.github.io`.

---

## 3. The features

### 3.1 Program analysis (Programs > a strength program > Analyse)

A read-only analysis of a program's planned work. Nothing changes the program unless the coach accepts a proposed
change, shown side by side.

- **Weekly working sets per muscle** (14 muscles), direct and indirect:
  - each set counts in full for the movement's primary muscles;
  - a secondary muscle gets set × the movement's weight for that muscle, else the coach's indirect credit
    (default 0.5).
- **Coach-set targets** per muscle, with these defaults (sets a week):

  | Muscle | Target | Muscle | Target |
  |---|---|---|---|
  | chest | 10–20 | biceps | 6–14 |
  | back | 10–20 | triceps | 6–14 |
  | quads | 10–20 | forearms | 0–12 |
  | hamstrings | 8–16 | core | 4–12 |
  | glutes | 8–16 | lowerBack | 0–10 |
  | frontDelts | 4–12 | calves | 0–12 |
  | sideDelts | 6–16 | | |
  | rearDelts | 6–16 | | |

  The other default rules:
  - dayRatio 2: the biggest day may have up to twice the sets of the smallest;
  - sessionMax 10: direct sets for one muscle in one session;
  - pairRatio 1.5: for chest/back, quads/hamstrings and front/rear shoulders, the larger side may be this many times
    the smaller;
  - recoveryMin 6: direct sets for one muscle on two days in a row.

  The settings are saved as `meta analysisSettings`, never on the program.
- **Statuses:** below, within, above, review, insufficient, none.
- **Findings:** imbalances, sessions too big, recovery, planned vs completed for a chosen client.
- **Muscles on each movement:** primary, secondary, and a share per secondary muscle, edited in the movement dialog.
  Schema v5 adds two calf-raise starter movements.
- **Muscle map:** the anatomy artwork, each muscle tinted in its status colour (section 4).

**Code** (line numbers are at `322a4e0`): `MUSCLES`/`MUSCLE_IDS` ~4867, `exerciseMuscles` ~4904,
`DEFAULT_ANALYSIS_SETTINGS`/`analysisSettingsFrom` ~4940, `analyzeProgram` ~4964, `muscleStatus` ~5013,
`clientWeeklySchedule` ~5029, `plannedVsCompleted` ~5043, `analysisFindings` ~5055, `analysisSettingsNow` ~7636,
`heatmapSVG` ~7682, `viewAnalysis` ~7688, events from ~9862 (`[data-hm]`). CSS block starts
`/* ---- Program analysis (.pa)`.

### 3.2 Body distribution (History > a client > "Body distribution")

What a client **actually trained** in a calendar week (Monday to Sunday), from saved sessions:
- Ticked working sets only (warm-ups and unticked sets left out); same direct/indirect rules as above.
- Week arrows; 7 day buttons (a dot on trained days); tap a day to see that day only, "Show the whole week" to go back.
- The map shaded by sets in **5 levels**: `lvl = !sets ? 0 : min(4, max(1, ceil(sets / max * 4)))`, where max is the
  most-trained muscle of the week.
- A key ("Fewer sets ... More"), a detail box for the picked muscle with the movements it came from, and a
  Muscle / Sets table with a Total row. Movements with no muscles set are listed as unmapped.

**Code:** `bodyDistribution` ~7837, `bodyMapSVG` ~7860, `bodyDistributionHTML` ~7866, entry from History
(`S.sel.historyBody`, button `#historyBody`) ~8216/8223, events `[data-bdm]` ~9920. CSS classes `.bd-*`.

---

## 4. The anatomy muscle map (approved design)

The old flat drawn map was replaced by front and back **anatomy artwork** (generated by the owner with ChatGPT).

**How it is drawn** (`artMapSVG(side, id, looks, hit, selected, dim)`, ~7658):
1. **Grey copy at the bottom:** `img/muscles-{side}-grey.webp`, an untrained "anatomy plate" look.
2. **Coloured muscles on top:** each muscle with a look shows the colour artwork `img/muscles-{side}.webp` through
   a soft-edged mask (its traced region, Gaussian blur 5).
3. **A picked muscle** has no outline. It lights up instead:
   - full colour, brightness 1.12 and contrast 1.15;
   - a soft-light "shine" layer;
   - a warm glow (`drop-shadow(0 0 7px rgba(255,170,140,.55))`).
   In Body distribution the other muscles dim while one is picked (`dim` true); in Program analysis they don't, so
   every status stays readable.
4. **Tappable regions:** one transparent `<g class="hm-region …" data-hm|data-bdm role="button" tabindex="0">` per
   muscle, with both halves. The left half is the path; the right half is the same path with
   `transform="translate(832 0) scale(-1 1)"`.
5. **The backdrop** is a dark slate gradient (`.pa-map`), the same in light and dark mode.

**Looks:**
- **Body distribution (`ART_LEVEL`):**
  - level 1: colour at 55%, lighter;
  - level 2: colour at 85%;
  - level 3: full colour, more contrast, plus a deep layer at 22%;
  - level 4: full colour, high contrast, plus a deep crimson layer at 50% (`.art-deep`).

  The key swatches are `#d9a090 #cf7461 #ad4b3d #7e2a22`.
- **Program analysis (`ART_STATUS`):** the grey artwork tinted with CSS filters, matching the key:
  - below: amber;
  - within: green;
  - above: the natural muscle colour;
  - review: purple;
  - insufficient or none: left grey.

**Coordinates.** The images are 624 × 1125 px and are shown at 832 × 1500 units (`viewBox="0 0 832 1500"`).
`ART_REGIONS` holds the left half of each body in those units (x < 416). That is the source tracing in
`design/pending/muscle-map/regions.json` (1024 × 1536 units, left half x < 512) with 96 subtracted from x. The key
`back2` is the traps, counted as **back**. Paths are smoothed with Catmull-Rom (`artPath`).

| Muscle | Front view | Back view |
|---|---|---|
| chest, frontDelts, biceps, core, quads | yes | no |
| sideDelts, triceps, forearms, back, calves | yes | yes |
| rearDelts, lowerBack, glutes, hamstrings | no | yes |

**Offline:** the four images are in `sw.js` SHELL, so they are cached. The CSP already allows `img-src 'self'`.

**Tests that cover the map** (`tests/analysis.js`): every muscle has a region on the map, chest is on the front and
lower back on the back, the shapes stay inside the viewBox, `bd-l0` for an untrained muscle and `bd-l4` for the
most-trained, and a muscle can be opened by keyboard.

---

## 5. Images, regions and prompts (`design/pending/muscle-map/`)

| File | What |
|---|---|
| `source/front.png`, `source/back.png` | The owner's original ChatGPT images, 1024 × 1536, light grey background. |
| `regions.json` | The traced muscle regions (left half), in source-image pixels. |
| `make-images.py` | Rebuilds `img/muscles-*.webp` from the sources: removes the background, crops x 96–928 and y 0–1500, scales to 624 × 1125, and saves colour and grey WebP. It reproduces the app's images pixel for pixel. |
| `check-regions.py` | Draws `regions.json` over the sources (both halves) to check the tracing by eye. |
| `preview/index.html` (+ 4 WebP) | The standalone preview page the owner approved (sample week, New/Current map switch). Open it from a local web server. |

**Changing the tracing:**
1. Edit `regions.json`.
2. Run `check-regions.py` and look at the overlays.
3. Copy the regions into `ART_REGIONS` in `index.html`, subtracting 96 from every x (keep the key `back2` for the
   traps).
4. Run update-hashes and the tests.

Spots that could be traced more tightly: the outer forearm edge and the top of the glutes.

**New artwork** must keep the same pose and framing, or the regions have to be traced again. These are the prompts
the owner used, in ChatGPT, both in the same chat so the two figures match:

> **Front:** Full-body anatomical écorché figure of an athletic adult, front view, standing straight and symmetrical,
> arms held slightly away from the body with palms facing forward, feet shoulder-width apart. Realistic, detailed
> skeletal muscles in natural muscle red with fine fibre texture, ivory tendons and fascia (linea alba, kneecaps,
> wrist and ankle bands). Soft studio lighting from the upper left, medical illustration quality. Plain light grey
> background, whole body in frame from head to feet with margin, no text, no labels, no grid, no shadow on the floor.

> **Back:** The same anatomical écorché figure, back view, identical pose, scale and framing: standing straight,
> arms slightly away from the body, feet shoulder-width apart. Realistic detailed muscles in natural muscle red with
> fine fibre texture, ivory tendons (scapular spine, lower-back fascia diamond, Achilles tendons). Soft studio
> lighting from the upper left, medical illustration quality. Plain light grey background, whole body in frame from
> head to feet with margin, no text, no labels, no grid.

Tips: use the largest size the tool offers. If the back view comes out in a different pose, regenerate it ("match the
pose of the previous image exactly").

---

## 5b. IMPORTANT: main changed on 6 Dec 2026, and the held-back code now overlaps it

Commit `272053b` on `main` (the owner's own work, live) added:
- an exercise catalogue (569 exercises, schema v5, `addCatalogueExercises`) and a redesigned Exercises page;
- **Progress analytics** on a client's History (`progressAnalyticsHTML`), with these sections:
  - Exercise performance
  - Training frequency
  - **Sets per muscle group**
  - **Muscle distribution: comparison**
  - **Muscle heat map**
  - Exercise leaderboard
- a muscle engine `TS` ("TRAINING STATS", ~line 11000): **10 muscle groups** (Chest, Back, Shoulders, Biceps,
  Triceps, Quadriceps, Hamstrings, Glutes, Calves, Core). Muscles are filled in automatically from the exercise name
  (`TS.autoMuscles`), as main / assisting / steadying. There is one app-wide "Assisting muscles count" setting.
- its own drawn heat map (`ANAT`, "E. anatomical heat map").

The held-back features were built on the older model. They use 14 muscles (`MUSCLES`: front, side and rear shoulders,
lower back and forearms are separate), their own `exerciseMuscles`, their own `indirectCredit`, and **also schema v5**
(for two calf raises).

**So `git revert 656b093` no longer applies cleanly.** It conflicts in `index.html` (9 places) and `sw.js`, and even
resolved it would leave two muscle models, two schema-v5 migrations and two body maps. Don't force it.

**Later the same day, `main` took step 1 below itself** (commit `d2aa648`, "Progress: heat map on the anatomy
artwork"):
- Progress's "Muscle heat map" is now drawn on the approved artwork (`artHeatSVG`, `ART_REGIONS`, `ART_GROUP`,
  `ART_HEAT`, ~line 11540), with the soft masks, glow selection and five heat levels.
- The images are built into `index.html` as data URLs (`ART_IMG_DATA`), not `img/` files, so the app has no
  `img/muscles-*.webp` and `sw.js` caches no images.
- `TS` now has **16 groups**: Back is split into Traps, Upper back, Lats and Lower back; Shoulders into Front, Side and
  Rear delts; Forearms are tracked (old data is moved over by `OLD_GROUPS`).

**Way forward now (ask the owner first):**
1. ~~Artwork map in Progress~~: done on `main`. **Body distribution** is covered by Progress (Sets per muscle group and
   the heat map), so don't bring it back unless the owner asks.
2. **Program analysis**: port it onto `TS`. Its 14 `MUSCLES` map almost one-to-one onto TS's 16 groups now. Use TS
   muscles and credits instead of `MUSCLES`/`exerciseMuscles`/`indirectCredit`, drop its schema-v5 calf-raise
   migration (the catalogue has calf raises), and reuse main's `ART_PATHS` / artwork images for the map, tinted with
   the status colours (`ART_STATUS`, section 4) instead of `ART_HEAT`. Leave the AI coach out (rule 3).
3. Build it as a preview first and get the owner's approval before anything goes to `main`.

The old code at `322a4e0` stays the reference for how the screens, findings and map were built.

---

## 6. What is done and what is left

**Done (on the branch, held back, tested):**
- [x] Program analysis: calculations, targets, findings, change previews, muscles per movement, schema v5.
- [x] Body distribution screen.
- [x] Anatomy artwork map in both screens; selection by glow; offline caching.
- [x] Merged with the latest `main` (6 Dec 2026); 280 checks pass with the features on, 161 with them off.
- [x] Try-out page with sample data, rebuilt 6 Dec 2026 (owner's private link:
      https://claude.ai/artifact/2CbnN3NUxPRS4jrwTXtHNm). The map preview is at
      https://claude.ai/artifact/XpxNaiTr2nxjYrNYoVoWMQ. Both are Claude Artifacts in the owner's account, not files in
      the repo.

**Left to do:** (read section 5b first: main's 6 Dec update changes the plan)
1. **Owner sign-off.** The owner approved the map. They have not yet said "release Program analysis / Body
   distribution". Ask before anything goes to `main`.
2. **Remove or switch off the AI coach before Program analysis is released** (rule 3). It is the "AI coach" button in
   the analysis header (`#paGoCoach`), the "AI coach (optional)" section (`#paAiH`, `#paAskCoach`), and the code
   `AI_COACH`, `coachSummary`, `validateCoachReply`, `coachPrompt` (~5139–5200) and `coachReplyHTML` (~7799). It
   needs a server endpoint anyway (`AI_COACH.endpoint` is empty). Tests in `tests/analysis.js` cover it, so update
   them too. Show the owner a preview of Program analysis without it.
3. **Release (only when asked):**
   1. On a branch from the latest `main`, port Program analysis onto `TS` and main's artwork map as section 5b says
      (a plain revert of `656b093` no longer applies), without the AI coach.
   2. Run `node tools/update-hashes.js` and the tests.
   3. Open a pull request and let the owner merge it.
4. **Optional, only if the owner wants:**
   - tighter tracing (section 5);
   - a small "this week" body map on a client's profile that opens Body distribution;
   - refresh the try-out after main changes.

**How the try-out is built** (if asked to refresh it):
1. Make a scratch copy with the features on and the latest `main` merged.
2. Add the try-out block from the current try-out page:
   - a sign-in skip at the top of the script;
   - sample clients, programs and sessions;
   - a guide panel on Today.
   The block runs after `S.bootState === 'ready'`.
3. Recompute the script hash in the CSP.
4. Publish it with the four images as `img/…` files.
