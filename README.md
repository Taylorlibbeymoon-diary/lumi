# Lumi ☀️

A kind movement companion: a 10-second check-in, then one doable plan for today. No streaks, no guilt, no weight talk. See [SPEC.md](SPEC.md) for the full plan and [CARE-GUIDE.md](CARE-GUIDE.md) for looking after it.

**Live app:** https://taylorlibbeymoon-diary.github.io/lumi/

## Put it on your iPhone

1. Open the link above in **Safari**.
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Open Lumi from your home screen.

## What's built (phases 0–3)

- **Check-in:** big tap tiles with sensible answers already chosen, so one tap on Done works. It opens by itself if you haven't checked in today.
- **Today:** one plan card with its one-line "why", plus Start, Swap, Gentler and Not today. Also walk breaks, tonight's yoga from your saved videos, and "Log something I did".
- **Plan engine:** Gentle / Steady / Strong levels, a cycle nudge of at most one step, no two hard days in a row, no type three days running, about 2 strength sessions a week (A/B), joint-safe moves with gentler swaps, session templates and strength progression. 47 tests.
- **Week, Insights, Library, Settings**, offline support, light and dark mode, and keepsake backups.

## For Claude or a developer

There's no build step. To try it on a computer, run this in this folder and open http://localhost:8000:

```bash
python3 -m http.server 8000
```

Run the tests (needs Node 20 or later):

```bash
node --test
```
