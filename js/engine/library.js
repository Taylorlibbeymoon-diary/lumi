/*
  Lumi — exercise library
  =======================
  Dumbbells up to 35 lb, a basic cable station, her ankle straps, and bodyweight.

  Each move has:
  - load: how much it loads each joint (0 = none, 1 = some, 2 = a lot)
  - cues: the short how-to shown on screen
  - swap: the id of a gentler move for the same area (every loaded move has one)

  You can add moves here. Keep ids unique and lowercase-with-dashes.
*/

const m = (id, name, equipment, muscle, load, cues, swap = null, opts = {}) => ({
  id, name, equipment, muscle,
  load: { lowBack: load[0] ?? 0, knees: load[1] ?? 0, shouldersNeck: load[2] ?? 0 },
  cues, swap,
  usesWeight: opts.usesWeight ?? equipment !== "bodyweight",
  unilateral: opts.unilateral ?? false,
});

// load is [lowBack, knees, shouldersNeck]
export const EXERCISES = [
  // Glutes and legs
  m("glute-bridge", "Glute bridge", "bodyweight", "glutes", [], "Feet hip-width, press through heels, ribs down, squeeze at the top."),
  m("db-hip-thrust", "Dumbbell hip thrust", "dumbbell", "glutes", [1], "Shoulders on the bench, chin tucked, drive hips up and pause.", "glute-bridge"),
  m("single-leg-bridge", "Single-leg glute bridge", "bodyweight", "glutes", [1], "Hips level, slow on the way down.", "glute-bridge", { unilateral: true }),
  m("cable-kickback", "Cable glute kickback", "ankleStrap", "glutes", [], "Ankle strap on, soft standing knee, kick back without arching.", "glute-bridge", { unilateral: true }),
  m("cable-abduction", "Cable hip abduction", "ankleStrap", "glutes", [], "Stand tall, lift the leg out to the side, slow return.", "side-lying-leg-lift", { unilateral: true }),
  m("side-lying-leg-lift", "Side-lying leg lift", "bodyweight", "glutes", [], "Hips stacked, toes forward, lift with control."),
  m("cable-pull-through", "Cable pull-through (light)", "cable", "glutes", [1], "Hinge at the hips, soft knees, stand tall by squeezing glutes.", "glute-bridge"),
  m("box-squat", "Box squat", "dumbbell", "legs", [1, 1], "Sit back to the box at a comfy depth, chest proud, stand through heels.", "glute-bridge"),
  m("goblet-squat", "Goblet squat", "dumbbell", "legs", [1, 2], "Hold the bell at your chest, knees track over toes.", "box-squat"),
  m("low-step-up", "Low step-up", "dumbbell", "legs", [0, 1], "Low step, whole foot on it, drive through the heel.", "glute-bridge", { unilateral: true }),
  m("db-rdl", "Dumbbell Romanian deadlift", "dumbbell", "legs", [2], "Bells close to legs, hinge until hamstrings stretch, flat back.", "cable-pull-through"),
  m("reverse-lunge", "Reverse lunge", "dumbbell", "legs", [0, 2], "Step back softly, front shin vertical.", "low-step-up", { unilateral: true }),
  m("wall-sit", "Wall sit", "bodyweight", "legs", [0, 1], "Back flat on the wall, sit only as low as feels good.", "glute-bridge"),

  // Pull
  m("chest-supported-row", "Chest-supported dumbbell row", "dumbbell", "pull", [], "Chest on an incline bench, pull elbows toward hips."),
  m("cable-row", "Seated cable row", "cable", "pull", [1], "Sit tall, shoulders down and back, pull to your belly.", "chest-supported-row"),
  m("single-arm-cable-row", "Single-arm cable row", "cable", "pull", [1], "Stagger stance, rotate slightly, elbow to hip.", "chest-supported-row", { unilateral: true }),
  m("lat-pulldown-bar", "Cable lat pulldown", "cable", "pull", [0, 0, 1], "Bar to upper chest, lead with elbows, no swinging.", "straight-arm-pulldown"),
  m("straight-arm-pulldown", "Straight-arm pulldown", "cable", "pull", [], "Soft elbows, sweep the bar to your thighs, ribs down."),
  m("face-pull", "Cable face pull", "cable", "shoulders", [], "Rope or handles to eye level, elbows high, squeeze shoulder blades."),
  m("bent-over-row", "Bent-over dumbbell row", "dumbbell", "pull", [2], "Hinge, flat back, row to hips.", "chest-supported-row"),
  m("reverse-fly", "Incline reverse fly", "dumbbell", "shoulders", [], "Chest on the bench, light bells, open the arms wide.", "face-pull"),
  m("db-curl", "Dumbbell curl", "dumbbell", "pull", [], "Elbows by your sides, curl and lower slowly."),
  m("cable-curl", "Cable curl", "cable", "pull", [], "Bar or handles, smooth all the way up and down."),

  // Push
  m("incline-db-press", "Incline dumbbell press", "dumbbell", "push", [0, 0, 1], "Low incline, wrists stacked, press up and slightly in.", "floor-press"),
  m("floor-press", "Dumbbell floor press", "dumbbell", "push", [], "Lie on the floor, elbows at 45°, press up."),
  m("cable-chest-press", "Standing cable chest press", "cable", "push", [0, 0, 1], "Split stance, press forward, ribs down.", "floor-press"),
  m("incline-pushup", "Incline push-up", "bodyweight", "push", [0, 0, 1], "Hands on a bench, body in one line.", "floor-press"),
  m("db-overhead-press", "Dumbbell overhead press", "dumbbell", "shoulders", [1, 0, 2], "Seated, light weight, press without arching.", "half-kneeling-press"),
  m("half-kneeling-press", "Half-kneeling single-arm press", "dumbbell", "shoulders", [0, 0, 1], "Press up and slightly forward, core tight.", "lateral-raise", { unilateral: true }),
  m("lateral-raise", "Light lateral raise", "dumbbell", "shoulders", [], "Light bells, lift to shoulder height, thumbs slightly up."),
  m("upright-row", "Upright row", "dumbbell", "shoulders", [0, 0, 2], "Avoid unless you mark it as fine.", "lateral-raise"),
  m("triceps-pushdown", "Cable triceps pushdown", "cable", "push", [], "Elbows pinned, push down, slow up."),

  // Core
  m("dead-bug", "Dead bug", "bodyweight", "core", [], "Low back gently pressed down, opposite arm and leg reach."),
  m("bird-dog", "Bird dog", "bodyweight", "core", [], "Hands under shoulders, reach long, keep hips level."),
  m("pallof-press", "Cable Pallof press", "cable", "core", [], "Side-on to the cable, press out and resist the twist.", "dead-bug"),
  m("side-plank-knees", "Side plank from knees", "bodyweight", "core", [0, 0, 1], "Elbow under shoulder, hips lifted.", "dead-bug"),
  m("forearm-plank", "Forearm plank", "bodyweight", "core", [1, 0, 1], "Squeeze glutes, long line from head to heels.", "dead-bug"),
  m("cable-woodchop", "Cable woodchop (light)", "cable", "core", [1], "Rotate through the upper back, hips quiet.", "pallof-press"),

  // Mobility (warm-ups, cool-downs, gentle days)
  m("cat-cow", "Cat-cow", "bodyweight", "mobility", [], "Slow breath, move one vertebra at a time."),
  m("hip-flexor-stretch", "Half-kneeling hip flexor stretch", "bodyweight", "mobility", [], "Tuck the tailbone, gentle lean forward, breathe."),
  m("thread-the-needle", "Thread the needle", "bodyweight", "mobility", [], "From all fours, slide one arm under, rest the shoulder down."),
  m("figure-four", "Figure-four hip stretch", "bodyweight", "mobility", [], "On your back, ankle over knee, draw the legs in."),
  m("band-pull-apart", "Cable pull-apart (very light)", "cable", "mobility", [], "Arms long, open wide, shoulders away from ears."),
  m("childs-pose", "Child's pose", "bodyweight", "mobility", [], "Knees wide, arms long, let your breath widen your back."),
  m("supine-twist", "Supine twist", "bodyweight", "mobility", [], "Knees to one side, shoulders heavy, look the other way."),
];

export const MUSCLE_LABELS = {
  legs: "Legs", glutes: "Glutes", push: "Push", pull: "Pull",
  shoulders: "Shoulders", core: "Core", mobility: "Mobility",
};

export const EQUIPMENT_LABELS = {
  dumbbell: "Dumbbells", cable: "Cable", ankleStrap: "Cable + ankle strap", bodyweight: "Bodyweight",
};

export const isLowerBody = (muscle) => muscle === "legs" || muscle === "glutes";

const byId = new Map(EXERCISES.map((e) => [e.id, e]));
export const exercise = (id) => byId.get(id);

export const maxLoad = (e) => Math.max(e.load.lowBack, e.load.knees, e.load.shouldersNeck);
export const totalLoad = (e) => e.load.lowBack + e.load.knees + e.load.shouldersNeck;
