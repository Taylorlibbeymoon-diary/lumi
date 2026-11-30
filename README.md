# Lumi ☀️

A kind movement companion: a 10-second check-in, then one doable plan for today. No streaks, no guilt, no weight talk. See [SPEC.md](SPEC.md) for the full plan and [CARE-GUIDE.md](CARE-GUIDE.md) for looking after it.

**Live app:** https://taylorlibbeymoon-diary.github.io/lumi/

## Put it on your iPhone

1. Open the link above in **Safari**.
2. Tap the **Share** button, then **Add to Home Screen**, then **Add**.
3. Open Lumi from your home screen.

## What's built

- **Check-in:** big tap tiles with sensible answers already chosen, plus "My period started today". It opens by itself if you haven't checked in today.
- **Today:** one plan card with its one-line "why", plus Start, Swap, Gentler and Not today. Tonight's yoga (with its own Swap and Not today), walk breaks, Bikram, and "Log something I did". Tap anything you logged to fix or remove it.
- **Workout player:** one move at a time with a big timer, rest countdowns, interval rounds, voice cues, a gentler-move swap, and a quick log after each strength set. The screen stays awake while it runs.
- **Walk breaks:** a soft "little walk?" card during work hours (4 a day at most, pause anytime).
- **Week:** a soft 7-day strip, Bikram booking with a one-tap Google Calendar link, and this week's moments.
- **Insights:** patterns Lumi has noticed (only after 6 times), your energy chart, favorite ways to move, strength progress charts and monthly moments. Lumi also learns what you enjoy, to break ties.
- **Plan engine:** Gentle / Steady / Strong levels, a cycle nudge of at most one step, no two hard days in a row, no type three days running, about 2 strength sessions a week (A/B), joint-safe moves with gentler swaps, templates and strength progression. 64 tests.
- **Library, Settings**, offline support, light and dark mode, keepsake backups.

## For Claude or a developer

There's no build step. To try it on a computer, run this in this folder and open http://localhost:8000:

```bash
python3 -m http.server 8000
```

Run the tests (needs Node 20 or later):

```bash
node --test
```
