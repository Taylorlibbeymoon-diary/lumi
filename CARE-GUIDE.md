# Caring for Lumi

A gentle guide to looking after your app yourself. You don't need to remember any of this. Come back to it whenever you need it.

Live app: **https://taylorlibbeymoon-diary.github.io/lumi/**

---

## 1. The most important things

- **Your check-ins and plans live only on your phone**, inside the Lumi app on your home screen. They aren't on GitHub, and they aren't in this folder.
- **Never delete the Lumi icon from your home screen** without saving a keepsake first. On iPhone, deleting a home-screen app also deletes everything stored inside it.
- **Clearing Safari's history and website data** can also remove everything in Lumi.
- **Save a keepsake now and then:** ⚙️ Settings → **Save a keepsake**. Save it to **iCloud Drive** so a copy lives off your phone. To bring it back: Settings → **Restore from a keepsake**.
- **This project's code is public on GitHub.** Your check-ins never are, but any words you type into the files in this folder can be seen by anyone. Keep anything private out of them.

---

## 2. What's where

### Words and lists you can edit freely

| File | What it holds |
|---|---|
| `js/engine/vocab.js` | Moods, body tags, sleep words, yoga styles and their labels |
| `js/engine/library.js` | The exercise library: names, how-to cues, joint loads, gentler swaps |
| `js/engine/reason.js` | How the one-line "why" is worded, and the words Lumi must never use |
| `css/style.css` | The colours (at the very top) and the look |

### The thinking (change with care)

| File | What it does |
|---|---|
| `js/engine/plan.js` | Picks today's level and movement, Swap, Gentler, yoga and walk breaks |
| `js/engine/sessions.js` | Builds each session from templates and keeps moves kind to your joints |
| `js/engine/progression.js` | When to suggest a heavier dumbbell, more reps, or easing off |
| `js/engine/walks.js` | When a "little walk?" card shows (work hours, how often, 4 a day at most) |
| `js/engine/player.js` | How a workout becomes steps, and what the voice says |
| `js/engine/insights.js` | The patterns Lumi notices (only after 6 times), monthly moments, and what it learns you like |
| `tests/` | Checks that every rule still works |

### The app itself

`index.html`, `js/app.js`, `js/screens/`, `js/store.js`, `js/planner.js`, `sw.js` and `manifest.webmanifest`.

---

## 3. Changing something

The easiest way is to ask Claude: "In Lumi, change …". Claude knows to run the tests and to bump the version so your phone picks up the change.

If you edit a file yourself on GitHub:

1. Make your change and commit it.
2. Open `sw.js` and change the version (for example `lumi-v2` to `lumi-v3`), and in `js/app.js` change `APP_VERSION` to match.
3. Wait a minute or two, then open Lumi on your phone. Close it fully and open it again if you don't see the change yet.

---

## 4. If something goes wrong

- **Lumi shows yesterday's version:** close it fully (swipe it away) and open it again. Updates arrive on the second open.
- **Lumi opened empty:** if you have a keepsake, Settings → Restore from a keepsake.
- **A change broke something:** every change is saved in GitHub's history, so any version can be brought back. Ask Claude to "undo the last change to Lumi".

---

## 5. What a web app can't do

Lumi is a web app (like Moon Diary), so it doesn't need a Mac or an Apple Developer account. The trade-off is that iPhone doesn't let web apps:

- read or write **Apple Health** (sleep hours are an optional tap in the check-in instead)
- keep **talking with the screen locked** (the workout player keeps the screen awake instead)
- send **reminders** when the app is closed (Lumi shows a gentle "little walk?" card when you open it)
- add events to your calendar by itself (Bikram classes open Google Calendar ready to save, one tap each)
