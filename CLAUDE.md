# Lumi – notes for Claude Code

**SPEC.md is the source of truth.** Read it before changing behavior. This file is a summary.

## What Lumi is
A personal movement companion for one person, used as a home-screen web app on her iPhone. It asks how she feels (≈10-second check-in), then offers one kind, doable plan for today: a main movement, walk breaks, and evening yoga.

Live app: https://taylorlibbeymoon-diary.github.io/lumi/

## Design principles (hard requirements)
1. No streaks, no guilt. Never show missed days, red marks or "you haven't…". A skipped day just doesn't appear.
2. Every day has a yes. Low days shrink to a 10-minute walk or gentle swim.
3. She's in charge. Every suggestion has Swap, Gentler and Not today. Choosing them is information, not failure.
4. No weight talk. No weight, calories or body measurements anywhere.
5. Bright and uplifting. Coral, peach, golden yellow, sky blue on soft cream; rounded shapes; light motion.
6. Copy voice: short, warm, specific. Never "crush it", "no excuses", "burn". `BANNED_PHRASES` in `js/engine/reason.js` is tested.
7. Private by default. Everything stays on the phone. No accounts, ads, analytics or third-party requests (not even web fonts).

## Tech stack
Plain HTML, CSS and JavaScript modules, no build step, hosted on GitHub Pages from `main` (root). Works offline via `sw.js`. Storage is localStorage (`js/store.js`) with keepsake JSON backups. The original native SwiftUI version was dropped (Nov 30, 2026) and lives only in git history; see SPEC.md for the web trade-offs (no Apple Health, no lock-screen voice, no background reminders).

## Layout
- `index.html`, `css/style.css`, `manifest.webmanifest`, `sw.js`, `icons/`
- `js/engine/`: the plan engine, pure functions with no storage or DOM: `plan.js` (levels, movement choice, swap, gentler, yoga, walk-break target), `sessions.js` (templates, joint filtering), `library.js` (exercises with joint loads and gentler swaps), `progression.js`, `reason.js` (the one-line why), `yoga.js`, `player.js` (workout player steps and voice cues), `walks.js` (when to show a walk-break prompt), `insights.js` (feel patterns ≥6 occurrences, charts data, monthly moments, learned preference scores), `calendar.js` (Google Calendar links for Bikram), `context.js`, `dates.js`, `vocab.js`.
- `js/store.js` (storage), `js/planner.js` (bridges storage and the engine), `js/app.js` (tabs, sheets, the ACTIONS table), `js/ui.js`, `js/screens/*.js` (each screen returns HTML; `player.js` is the full-screen workout player). Charts are hand-drawn SVG in `js/screens/insights.js`, one colour (`--chart`) each, with tap tooltips and "see as a list".
- `tests/engine.test.js`, `tests/features.test.js`: run `node --test`.
- `CARE-GUIDE.md`: plain-language guide for the owner.

## Rules of thumb
- Keep plan logic in `js/engine/`, pure and deterministic. Screens gather inputs and show results.
- Safety rules (joint filtering, no two hard days in a row, check-in beats cycle) always run first; learned preferences only break ties.
- Always escape user text with `esc()` when building HTML.
- Never name a form field `id` (it hides `form.id`); the submit handler reads `form.getAttribute("id")`.
- **When you change any app file, bump `CACHE` in `sw.js` and `APP_VERSION` in `js/app.js`,** and add new files to `APP_FILES` in `sw.js`, or phones keep the old version.
- Comments are written for a non-developer owner: explain what, in plain words.

## Build status
Done: phases 0–4 (foundations, check-in, plan engine + Today, workout player), Bikram booking with Google Calendar links, "my period started today", yoga Swap/Not today, edit/delete logs, phase 8 (in-app walk-break prompts) and phase 9 (insights with charts, learned preferences). Not yet: phase 7's Sunday Bikram suggestions, phase 10 polish.
