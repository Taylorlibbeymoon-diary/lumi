# Lumi – iPhone Exercise App Build Plan

Nov 30, 2026 · @Taylor

## Name and vision

Lumi is a personal iPhone movement companion that asks how you feel, then offers one kind, doable plan for today. It never scolds, counts streaks or talks about weight loss. Its job is to help you move more, get outside often and enjoy life more.

**Working name: Lumi.** Other options to choose from:

- **Bloom**: growth that happens naturally, in season
- **Soleil**: sunny, outdoorsy, fits life near the beach
- **Sway**: easy, rhythmic, feminine movement
- **Lumi**: light and glow, short and friendly
- **Daylight**: get outside, move through the day

Renaming later only means changing the display name and app icon.

## Who it's for

One person: an intermediate lifter who does yoga daily, works at a desk, and wants to feel healthy, balanced, feminine and fulfilled. Seed the app with this profile. All of it should be editable in Settings.

**Goals**

- Intentional movement every day, often outdoors
- Short walks between stretches of sitting at work
- Evening yoga every night (YouTube now, classes maybe later)
- More Bikram classes, planned weekly
- 4–5 "workouts" a week. A Bikram class counts as one, so does a swim, a cardio session or a strength session.
- Strength that slowly creeps up

**Places and equipment**

| Place | What's there | Notes |
| --- | --- | --- |
| Condo gym | Dumbbells up to 35 lb, basic cable station (handles, bar), her own ankle straps | Main strength space |
| Condo cardio | Treadmill, bike, elliptical | Cardio she enjoys |
| Condo pool | Laps | Swim sessions and easy recovery swims |
| Outdoors | Walks | Encourage often, any length |
| Bikram studio | 9:00am or 11:30am classes | Counts as a workout |
| Other gym membership | Full gym | Occasional option only, never guilt |

**Body care.** Be gentle with the **lower back, knees, and shoulders/neck**. Every exercise in the library is tagged by the joints it stresses, and every move has a gentler swap.

**Session length.** Non-yoga workouts run 30–45 minutes.

## Design principles

The rule for every screen and every line of copy: invite, never punish. Claude Code should treat these as hard requirements.

1. **No streaks, no guilt.** Never show "missed" days, red marks, broken chains or "you haven't worked out in 3 days." A skipped day just doesn't appear.
2. **Every day has a yes.** On low days the plan shrinks, to a 10-minute walk or a gentle swim, but it is always something she can say yes to.
3. **She's in charge.** Every suggestion has "Swap," "Make it gentler" and "Not today" buttons. Choosing those is information the app learns from, not failure.
4. **No weight talk.** No weight, calories burned or body measurements anywhere. Progress means feeling better, getting stronger and moving more.
5. **Bright and uplifting.** Warm sunrise colors (coral, peach, golden yellow, sky blue on a soft cream background), rounded shapes, friendly words, light motion. Joyful, not childish.
6. **Copy voice.** Short, warm, specific. For example: "Energy's low and your hips feel tight. How about a sunset walk and yin yoga tonight?" Never "crush it," "no excuses" or "burn."
7. **Private by default.** All data stays on her phone (plus her own iCloud if enabled). No accounts, no ads, no analytics.

## Features for version 1

Version 1 includes eight features, all working offline on the phone.

1. **Daily check-in (about 10 seconds).** Tap to rate energy (1–5), mood (calm, happy, anxious, sad, restless, flat), sleep feel (rested, okay, tired), and body (tags such as tight hips, sore legs, achy back, stiff neck, cramps, bloated, feeling strong). Add how much time she has (15 / 30 / 45 / 60+ min) and an optional free-text note. The app also pulls sleep hours, steps and cycle day from Apple Health.
2. **Today's plan.** One card with today's main movement (a workout, a walk, a swim or Bikram), the walk breaks for the day, and tonight's yoga. Each piece has Swap, Gentler and Not today buttons.
3. **Guided workouts.** Strength, cardio and swim sessions shown as a calm list, plus a step-by-step mode: one move at a time, a big timer, rest countdowns, and voice cues for each step (e.g. "Next: cable row, 3 sets of 10. Shoulders down and back."). Voice keeps working with the screen locked so she can play her own music. A logging step after each set records the weight used and how it felt (easy / just right / hard).
4. **Weekly Bikram planner.** Every Sunday evening (configurable), suggest 2–3 class days for the week at 9:00 or 11:30, based on recent energy, cycle phase and her calendar. She taps to accept; the app adds the classes to Apple Calendar and plans lighter days around them.
5. **Evening yoga library.** Save favorite YouTube videos (paste a link, add a title, length and style: vinyasa, yin, restorative, hips, back care, flow). Each evening, suggest one from her library that fits her day. It opens in the YouTube app, and a gentle reminder comes at her chosen time (default 8:00pm). A space for logging studio classes is ready for later.
6. **Walk breaks during work.** During work hours she sets (e.g. 9:00–17:00 weekdays), if Apple Health shows few steps in the last 60–90 minutes, send one soft nudge: "Five-minute walk? The sun is out." Cap at 4 nudges a day and stop as soon as she moves. Easy to pause for a day.
7. **Cycle-aware suggestions.** Read cycle data from Apple Health (or let her log her period start in Lumi). Use the phase as one gentle input, never a rule (details in the plan rules below).
8. **Insights.** Patterns in how she feels plus strength progress (details in the learning section below).

**Not in version 1:** dog walks, social features, nutrition, weight tracking, Apple Watch app.

## Screens

There are four tabs plus a full-screen workout player. Opening the app goes straight to the check-in if she hasn't checked in today, otherwise to Today.

| Screen | What it shows | Key actions |
| --- | --- | --- |
| Check-in | Big friendly tap tiles: energy, mood, sleep, body, time available, optional note | Done (one tap), skip |
| Today (tab 1) | Warm greeting, today's main movement card, walk-break count, tonight's yoga, Bikram class if planned | Start, Swap, Gentler, Not today, Log something I did |
| Workout player | One move at a time, timer, rest countdown, voice on/off, set logger | Next, Pause, Swap move, End early (always fine) |
| Week (tab 2) | A soft 7-day strip: Bikram days, planned workouts, what she actually did, as colored dots. Never empty-state shaming. | Plan my Bikram week, move a day |
| Insights (tab 3) | Feel patterns, strength progress charts, a monthly "moments" highlight | Tap a pattern for detail |
| Library (tab 4) | Saved yoga videos, the exercise library with how-to cues, places and equipment | Add video, edit equipment, favorite moves |
| Settings | Profile, work hours, reminder times, joints to protect, Apple Health permissions, cycle tracking on/off, voice choice |  |

**Log something I did** handles anything outside the plan: a spontaneous swim, a beach walk, a class at the other gym. It always counts and always shows up kindly.

## How the daily plan is built

A transparent rules engine running on the phone builds each day's plan in five steps. Rules are easier to trust, test and tweak than a black box, and learned preferences get layered on top. Every plan card shows a one-line "why" so she can see the reasoning.

(Diagram in the original doc: daily loop · 7 steps, learning feeds back into choosing.)

The safety rules always run first; learned preferences only decide between options that are already safe and fitting.

**Step 1: gather inputs.** Today's check-in, sleep hours and steps from Apple Health, cycle phase, the week so far (workouts done, last hard day, Bikram booked), time available, and learned preferences.

**Step 2: pick today's level: Gentle, Steady or Strong.**

- Energy 1–2, feeling tired, or under 6 hours of sleep → Gentle
- Energy 3 → Steady
- Energy 4–5 and rested → Strong
- Body tags adjust it: cramps or an achy back → Gentle that day; sore legs → keep the level but focus on upper body or swimming
- Cycle phase can shift the level by **one step at most**, and only as a suggestion: period days 1–3 lean gentler; the follicular and ovulation weeks are good for strength or Bikram; the late luteal week leans toward walking, swimming and restorative yoga. Research on cycle-syncing is still mixed, so her check-in always wins, and cycle sync can be turned off.

**Step 3: choose the main movement.**

- Weekly target is 4–5 workouts. Bikram, strength, cardio and swim sessions all count.
- Aim for about 2 strength sessions a week (full-body A and B, alternating).
- No two hard days in a row. Bikram and Strong-level sessions count as hard.
- Don't repeat the same workout type 3 days running.
- Bikram day → Bikram is the main movement, plus a short walk, and restorative yoga in the evening.
- Rest from workouts doesn't mean nothing: an outdoor walk or easy swim is always the default "movement" on non-workout days.
- When there's a tie, use learned preferences (what she tends to accept and feel good after).

**Step 4: build the session from templates.**

| Type | Strong | Steady | Gentle |
| --- | --- | --- | --- |
| Strength (30–45 min) | Warm-up, 5–6 moves, 3 sets of 8–12, core finisher, cool-down | 4–5 moves, 2–3 sets | 4 moves, 2 sets, lighter weights, extra mobility |
| Cardio (treadmill, bike, elliptical) | Intervals, e.g. 6 × 1 min hard / 2 min easy | Steady 30 min, conversational | Easy 20 min, or an incline walk |
| Swim | Lap sets with short rests | Steady laps | Easy laps and floating, 15–20 min |
| Outdoor walk | Brisk 40–45 min | 30 min | 10–20 min "sunshine walk" |

**Joint-friendly exercise rules.** Every exercise is tagged with how much it loads the low back, knees and shoulders/neck (0 = none, 1 = some, 2 = a lot). By default, prefer 0–1 moves, and exclude any move that loads a joint she flagged as achy today.

- **Low back:** favor chest-supported rows, glute bridges, cable pull-throughs (light), bird dogs, dead bugs. Avoid heavy bent-over rows and heavy deadlifts.
- **Knees:** favor glute bridges, cable kickbacks with her ankle straps, box squats to a comfortable depth, low step-ups. Avoid jumping and deep lunges unless she marks them as fine.
- **Shoulders/neck:** favor cable face pulls, light lateral raises, incline dumbbell press, straight-arm pulldowns. Avoid heavy overhead pressing and upright rows.
- Every move has a gentler swap available one tap away.

**Strength progression.** If she logs a move as "easy" at the top of the rep range twice in a row, suggest the next dumbbell size or 2 more reps. If she logs it as "hard," keep or lower the weight. Never increase on Gentle days. At 35 lb, progress with reps, slower tempo or single-arm/single-leg versions.

**Step 5: offer it kindly.** Show the plan with its one-line why. "Not today" offers a 10-minute walk or stretch once, then accepts whatever she says with no further nudging.

## How it learns and what it shows

Lumi learns from what she accepts, swaps and how she feels afterwards. It shows a pattern only once there's enough data to be honest about it.

**What it records**

- Each check-in (energy, mood, sleep, body tags, time, note)
- Each plan: what was suggested, and whether she accepted, swapped, made it gentler or said not today
- A one-tap "How do you feel now?" after each session (better / same / worse, plus a mood)
- Next-morning check-in, to link yesterday's movement to today's feeling

**How preferences are learned (version 1, simple and explainable).** Keep a score per workout type for each situation (level × cycle phase × weekday × time of day). Accepting and feeling better raises the score, swapping lowers it slightly, and feeling worse lowers it more. Scores break ties in Step 3; they never override safety rules.

**Feel patterns (Insights tab).** Compare her average mood or energy after a type of day against her usual. Show a pattern only when it is based on at least 6 occurrences and the difference is clear. Write it as a friendly sentence, for example:

- "You tend to feel calmer on days you swim."
- "Morning Bikram days come with your best sleep."
- "Walk breaks at work line up with brighter afternoons."
- "Tuesdays usually start lower energy, so Lumi keeps them light."

No scores, grades or rankings. Patterns are framed as observations, never instructions.

**Strength progress.** For each key lift, a soft line chart of the weight she used for her best set over time, plus gentle milestones ("First time pressing the 25s!"). Hide any move she has done fewer than 3 times.

**Monthly moments.** A short, warm recap: favorite movement, most outdoor time, a strength highlight, and the pattern of the month. No totals to beat.

## Tech stack, Apple Health and data model

Lumi is a native SwiftUI app with no server. Everything is stored on the device with SwiftData and synced only through her own iCloud if she turns it on.

| Area | Choice |
| --- | --- |
| Language / UI | Swift, SwiftUI, iOS 18 or later |
| Storage | SwiftData (optional CloudKit sync to her iCloud) |
| Health | HealthKit |
| Voice cues | AVSpeechSynthesizer, audio session set to mix with and lower her music, background audio enabled |
| Calendar | EventKit, for adding Bikram classes |
| Reminders | UserNotifications (evening yoga, walk breaks, Sunday planning) |
| Background | HealthKit background delivery for steps, BGAppRefreshTask |
| Charts | Swift Charts |
| Tests | Unit tests for the plan engine and progression rules |

**Apple Health permissions**

- **Read:** sleep analysis, step count, menstrual flow and cycle data, workouts, resting heart rate (optional, for later readiness tuning)
- **Write:** workouts she completes (strength training, yoga, swimming, walking, cycling, elliptical, and hot yoga as yoga), so they show up in the Health and Fitness apps
- If she declines any permission, the app still works: it just asks in the check-in instead.

**Walk-break nudges, technical note.** A local notification can't check steps at the moment it fires. Use HealthKit background delivery on step count to decide when to nudge. As a fallback, schedule gentle nudges at fixed times during work hours and cancel the rest of the day's nudges whenever the app sees she has been walking.

**Core data model**

- **Profile:** name, work hours, reminder times, protected joints, equipment list, cycle sync on/off, voice settings
- **CheckIn:** date, energy, mood, sleep feel, body tags, time available, note, plus Health snapshot (sleep hours, steps, cycle day/phase)
- **DayPlan:** date, level, main movement, walk-break target, yoga suggestion, reason text, her response (accepted / swapped / gentler / not today)
- **Session:** type, start, duration, place, feel after, linked plan, written to HealthKit (yes/no)
- **Exercise:** name, equipment, muscle group, joint load (low back / knees / shoulders 0–2), cues, gentler swap
- **SetLog:** session, exercise, weight (lb), reps, feel (easy / just right / hard)
- **YogaVideo:** YouTube URL, title, minutes, style tags, favorite, times used
- **BikramClass:** date, time (9:00 or 11:30), status (planned / went / skipped, shown kindly), calendar event ID
- **PreferenceScore:** workout type, situation key, score

**Accounts and cost.** Building needs a Mac with Xcode (free). To run Lumi on her own iPhone long term with HealthKit, join the Apple Developer Program ($99/year). With a free account, apps stop working after 7 days and must be reinstalled from Xcode.

## Build order for Claude Code

Build in 10 small phases, testing on your iPhone after each one.

- **Phase 0: project rules.** CLAUDE.md summarizing principles, stack and data model; SPEC.md is the source of truth.
- **Phase 1: foundations.** SwiftData models, bright theme, 4-tab shell, seeded profile and ~40-move exercise library with joint-load tags, cues and gentler swaps.
- **Phase 2: check-in.** Big tap tiles, ~10 seconds, optional note. Shown on launch if there's no check-in today.
- **Phase 3: plan engine and Today.** Pure Swift module with unit tests for every rule (levels, cycle nudge, no two hard days in a row, joint filtering, progression). Today screen with Start, Swap, Gentler, Not today and the one-line why.
- **Phase 4: workout player.** List + step-by-step mode, timers, rest countdowns, voice cues that duck music and work with the screen locked, set logger. "Log something I did".
- **Phase 5: Apple Health.** Read/write permissions, prefill check-in, write sessions as workouts. Works with permissions declined.
- **Phase 6: evening yoga.** YouTube library, evening suggestion, open in YouTube app, reminder.
- **Phase 7: Bikram planner.** Sunday suggestion of 2–3 classes, one-tap accept, EventKit, feeds the plan engine.
- **Phase 8: walk breaks.** HealthKit background delivery, fallback schedule, 4/day cap, "pause today".
- **Phase 9: learning and insights.** Preference scores, feel patterns (≥6 occurrences), strength charts, monthly moments.
- **Phase 10: polish and install.** App icon, copy review, light/dark, Dynamic Type, install walkthrough.

## Done checklist

- [ ] Check-in takes 10 seconds or less
- [ ] Today always offers something doable, even on the lowest-energy day
- [ ] No screen shows streaks, missed days, weight or calories
- [ ] Voice cues work with the screen locked and music playing
- [ ] Exercises respect low back, knees and shoulders/neck, with a gentler swap on every move
- [ ] Bikram classes can be planned on Sunday and appear in Apple Calendar
- [ ] Evening yoga reminder arrives and opens a saved video
- [ ] Walk nudges stop as soon as you move and never exceed 4 a day
- [ ] Completed sessions appear in Apple Health
- [ ] The app works fully with Health permissions turned off

**Ideas for later:** Apple Watch app with a one-tap check-in and heart rate during workouts; studio yoga class schedule; outdoor walk routes and sunrise/sunset reminders; swim lap counting from the Watch; on-device AI (Apple's Foundation Models) to read her free-text notes and write warmer plan messages; a home-screen widget showing today's plan.
