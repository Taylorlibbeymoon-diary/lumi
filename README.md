# Lumi ☀️

A kind iPhone movement companion: a 10-second check-in, then one doable plan for today. No streaks, no guilt, no weight talk. See [SPEC.md](SPEC.md).

## Run it on your Mac

1. Install Xcode 16 or later from the Mac App Store and open it once.
2. Install XcodeGen (one time): `brew install xcodegen` (needs [Homebrew](https://brew.sh)).
3. In this folder, run `xcodegen`. That creates `Lumi.xcodeproj`.
4. Open `Lumi.xcodeproj`, pick an iPhone simulator, and press ⌘R.
5. To run on your phone: select the **Lumi** target → **Signing & Capabilities** → choose your Team, change the bundle ID from `com.yourname.lumi` to something unique, plug in your iPhone and press ⌘R.

Run the plan-engine tests with ⌘U in Xcode, or `cd LumiCore && swift test`.

## What's built (phases 0–3)

- **Foundations:** SwiftData models, sunrise theme, 4 tabs (Today, Week, Insights, Library), Settings, seeded profile and a 45-move exercise library with joint-load tags, cues and gentler swaps.
- **Check-in:** big tap tiles with sensible defaults, so one tap on Done works. Opens on launch if you haven't checked in today.
- **Plan engine (LumiCore):** Gentle / Steady / Strong levels, a cycle nudge of at most one step, no two hard days in a row, no type three days running, about 2 strength sessions a week (A/B), joint filtering, session templates, progression, and the one-line "why". 47 unit tests.
- **Today:** plan card with Start, Swap, Gentler and Not today; walk-break target; tonight's yoga from your saved videos; "Log something I did".

## Next phases
4 workout player · 5 Apple Health · 6 evening yoga reminders · 7 Bikram planner · 8 walk breaks · 9 insights · 10 polish and install.
