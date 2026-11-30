# Lumi – notes for Claude Code

**SPEC.md is the source of truth.** Read it before changing behavior. This file is a summary.

## What Lumi is
A personal iPhone movement companion for one person. It asks how she feels (≈10-second check-in), then offers one kind, doable plan for today: a main movement, walk breaks, and evening yoga.

## Design principles (hard requirements)
1. No streaks, no guilt. Never show missed days, red marks or "you haven't…". A skipped day just doesn't appear.
2. Every day has a yes. Low days shrink to a 10-minute walk or gentle swim.
3. She's in charge. Every suggestion has Swap, Gentler and Not today. Choosing them is information, not failure.
4. No weight talk. No weight, calories or body measurements anywhere.
5. Bright and uplifting. Coral, peach, golden yellow, sky blue on soft cream; rounded shapes; light motion.
6. Copy voice: short, warm, specific. Never "crush it", "no excuses", "burn". `ReasonWriter.bannedPhrases` is tested.
7. Private by default. On-device only (plus her own iCloud if enabled). No accounts, ads or analytics.

## Tech stack
Swift + SwiftUI, iOS 18+. SwiftData storage (CloudKit later). HealthKit, EventKit, UserNotifications, AVSpeechSynthesizer, Swift Charts, BGAppRefreshTask arrive in later phases.

## Layout
- `LumiCore/`: Swift package, Foundation only. The plan engine (`PlanEngine`), session templates (`SessionBuilder`), exercise library with joint-load tags (`ExerciseLibrary`), progression rules (`Progression`), yoga picker, and the "why" line (`ReasonWriter`). Every rule has unit tests.
- `Lumi/`: the iOS app. `Models/` (SwiftData models + `LumiStore`, which bridges SwiftData to the engine), `Theme/`, `Views/`.
- `project.yml`: XcodeGen spec. Run `xcodegen` to (re)generate `Lumi.xcodeproj`; don't commit the generated project.

## Data model
Profile, CheckIn, DayPlan (stores the full engine result as JSON), Session, Exercise (seeded from `ExerciseLibrary`), SetLog, YogaVideo, BikramClass, PreferenceScore. Enums are stored as raw strings; every property has a default (CloudKit-friendly; no unique constraints).

## Rules of thumb
- Keep plan logic in LumiCore, pure and deterministic. The app gathers inputs and shows results.
- Safety rules (joint filtering, no two hard days in a row, check-in beats cycle) always run first; learned preferences only break ties.
- Run engine tests with `swift test` inside `LumiCore/` (works on macOS or Linux), or ⌘U in Xcode.

## Build status
Phases 0–3 done: foundations, check-in, plan engine + Today. Next: phase 4 (workout player).
