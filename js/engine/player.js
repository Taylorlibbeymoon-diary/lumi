/*
  Lumi — workout player steps
  ===========================
  Turns a session into a simple list of steps for the step-by-step player:

  - "set":   one set of a strength move (then a quick log, then rest)
  - "timed": a countdown (stretches, cardio blocks, interval rounds)
  - "free":  something you do at your own pace, then tap Next (laps, a class)
*/

export function buildSteps(session) {
  const steps = [];
  for (const block of session.blocks) {
    for (const item of block.items) {
      const base = { block: block.title, item };
      if (item.reps) {
        for (let set = 1; set <= item.sets; set++) {
          steps.push({ ...base, kind: "set", set, sets: item.sets, rest: item.restSeconds ?? 0 });
        }
      } else if (item.intervals) {
        const rounds = item.sets ?? 1;
        for (let r = 1; r <= rounds; r++) {
          for (const phase of item.intervals) {
            steps.push({ ...base, kind: "timed", seconds: phase.seconds, label: `Round ${r} of ${rounds} · ${phase.label}`, phase: phase.label });
          }
        }
      } else if (item.seconds) {
        steps.push({ ...base, kind: "timed", seconds: item.seconds });
      } else {
        steps.push({ ...base, kind: "free" });
      }
    }
  }
  // No rest after the very last step.
  const last = steps.at(-1);
  if (last?.kind === "set") last.rest = 0;
  return steps;
}

/** The words the voice says when a step starts. Short and warm. */
export function stepCue(step, isFirst = false) {
  const lead = isFirst ? "Let's begin." : "Next:";
  const { item } = step;
  if (step.kind === "set") {
    const side = item.detail.includes("each side") ? " each side" : "";
    const reps = item.reps ? `${item.reps[0]} to ${item.reps[1]} reps${side}` : "";
    if (step.set === 1) return `${lead} ${item.name}. ${step.sets} sets of ${reps}. ${item.cue ?? ""}`.trim();
    return `Set ${step.set} of ${step.sets}. ${item.name}.`;
  }
  if (step.kind === "timed" && step.phase) return `${step.phase}. ${Math.round(step.seconds / 60)} minute${step.seconds === 60 ? "" : "s"}.`;
  if (step.kind === "timed") return `${lead} ${item.name}. ${spokenTime(step.seconds)}. ${item.cue ?? ""}`.trim();
  return `${lead} ${item.name}. ${item.detail}. ${item.cue ?? ""}`.trim();
}

export function spokenTime(seconds) {
  if (seconds < 60) return `${seconds} seconds`;
  const m = Math.round(seconds / 60);
  return `${m} minute${m === 1 ? "" : "s"}`;
}

export const clock = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
