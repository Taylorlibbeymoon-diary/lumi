/*
  Lumi — shared words
  ===================
  The lists the check-in, the plan engine and the screens all use.
  The "label" text is what you see on screen: edit it freely.
  The keys (like "tightHips") are what gets saved: don't rename those.
*/

export const MOODS = [
  { key: "calm", label: "Calm", emoji: "🌊" },
  { key: "happy", label: "Happy", emoji: "☀️" },
  { key: "anxious", label: "Anxious", emoji: "🌪️" },
  { key: "sad", label: "Sad", emoji: "🌧️" },
  { key: "restless", label: "Restless", emoji: "🦋" },
  { key: "flat", label: "Flat", emoji: "☁️" },
];

export const SLEEP = [
  { key: "rested", label: "Rested", emoji: "🌅" },
  { key: "okay", label: "Okay", emoji: "🌤️" },
  { key: "tired", label: "Tired", emoji: "😴" },
];

// joint: which joint the tag asks us to protect today
export const BODY_TAGS = [
  { key: "tightHips", label: "Tight hips" },
  { key: "soreLegs", label: "Sore legs" },
  { key: "achyBack", label: "Achy back", joint: "lowBack" },
  { key: "stiffNeck", label: "Stiff neck", joint: "shouldersNeck" },
  { key: "achyKnees", label: "Achy knees", joint: "knees" },
  { key: "cramps", label: "Cramps" },
  { key: "bloated", label: "Bloated" },
  { key: "feelingStrong", label: "Feeling strong" },
];

// 60 means "60+"
export const TIMES = [15, 30, 45, 60];
export const timeLabel = (m) => (m >= 60 ? "60+ min" : `${m} min`);

export const JOINTS = [
  { key: "lowBack", label: "Low back" },
  { key: "knees", label: "Knees" },
  { key: "shouldersNeck", label: "Shoulders & neck" },
];

// Levels are numbers so "one step gentler" is just -1.
export const GENTLE = 0, STEADY = 1, STRONG = 2;
export const LEVEL_LABELS = ["Gentle", "Steady", "Strong"];

export const MOVEMENTS = {
  strength: { label: "Strength", icon: "🏋️", countsAsWorkout: true },
  cardio: { label: "Cardio", icon: "🚴", countsAsWorkout: true },
  swim: { label: "Swim", icon: "🏊", countsAsWorkout: true },
  walk: { label: "Outdoor walk", icon: "🌞", countsAsWorkout: false },
  bikram: { label: "Bikram", icon: "🔥", countsAsWorkout: true },
};

export const YOGA_STYLES = [
  { key: "vinyasa", label: "Vinyasa" },
  { key: "yin", label: "Yin" },
  { key: "restorative", label: "Restorative" },
  { key: "hips", label: "Hips" },
  { key: "backCare", label: "Back care" },
  { key: "flow", label: "Flow" },
];
export const yogaLabel = (key) => YOGA_STYLES.find((s) => s.key === key)?.label ?? key;

export const SET_FEELS = [
  { key: "easy", label: "Easy" },
  { key: "justRight", label: "Just right" },
  { key: "hard", label: "Hard" },
];

export const FEEL_AFTER = [
  { key: "better", label: "Better", emoji: "🌞" },
  { key: "same", label: "About the same", emoji: "🌤️" },
  { key: "worse", label: "Not great", emoji: "🌥️" },
];

/**
 * Cycle day (1 = first day of period) → phase, scaled to her cycle length.
 * The luteal phase is roughly 14 days; ovulation sits just before it.
 */
export function cyclePhase(cycleDay, cycleLength = 28) {
  if (!cycleDay || cycleDay < 1) return null;
  const length = Math.max(21, Math.min(40, cycleLength));
  const ovulationDay = length - 14;
  const day = ((cycleDay - 1) % length) + 1;
  if (day <= 3) return "earlyPeriod";
  if (day < ovulationDay - 1) return "follicular";
  if (day <= ovulationDay + 1) return "ovulation";
  if (day < length - 6) return "earlyLuteal";
  return "lateLuteal";
}

export const PHASE_LABELS = {
  earlyPeriod: "Period",
  follicular: "Follicular",
  ovulation: "Ovulation",
  earlyLuteal: "Luteal",
  lateLuteal: "Late luteal",
};
