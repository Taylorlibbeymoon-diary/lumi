/*
  Lumi — the one-line "why"
  =========================
  Short, warm, specific. Never "crush it", "no excuses" or "burn".
  The tests check every combination against BANNED_PHRASES.
*/

import { GENTLE, STRONG, LEVEL_LABELS, yogaLabel } from "./vocab.js";

export const BANNED_PHRASES = ["crush", "no excuses", "burn", "missed", "streak", "calorie", "weight loss", "lazy", "should have"];

function feelingPhrase(ctx, decision) {
  const c = ctx.checkIn;
  const has = (t) => c.body.includes(t);
  const parts = [];

  if (c.energy <= 2) parts.push("Energy's low");
  else if (c.energy >= 4 && c.sleep === "rested") parts.push("You're rested and bright");
  else if (c.sleep === "tired" || (c.sleepHours ?? 8) < 6) parts.push("Sleep was short");
  else parts.push("You're feeling steady");

  if (has("tightHips")) parts.push("your hips feel tight");
  else if (has("achyBack")) parts.push("your back is achy");
  else if (has("soreLegs")) parts.push("your legs are sore");
  else if (has("cramps")) parts.push("cramps are around");
  else if (has("stiffNeck")) parts.push("your neck is stiff");
  else if (has("achyKnees")) parts.push("your knees are achy");

  let sentence = parts.join(" and ");
  if (decision.cappedAfterHardDay) {
    sentence += ", and yesterday was a big day";
  } else if (decision.cycleNudge) {
    sentence += {
      earlyPeriod: ", and it's early in your period",
      lateLuteal: ", and it's the week before your period",
      follicular: ", and this is a strong week in your cycle",
      ovulation: ", and this is a strong week in your cycle",
    }[decision.cycleNudge] ?? "";
  }
  return sentence + ".";
}

function movePhrase(ctx, session) {
  switch (session.type) {
    case "strength":
      return ctx.checkIn.body.includes("soreLegs")
        ? "an upper-body strength session"
        : session.level === STRONG ? "a full strength session" : `a ${LEVEL_LABELS[session.level].toLowerCase()} strength session`;
    case "cardio": return session.level === STRONG ? "some cardio intervals" : "easy-going cardio";
    case "swim": return session.level === GENTLE ? "a gentle swim" : "a swim";
    case "walk": return session.level === GENTLE ? "a sunshine walk" : "a walk outside";
    case "bikram": return "your Bikram class";
    default: return "a little movement";
  }
}

export function writeReason(ctx, decision, session, yoga) {
  const move = movePhrase(ctx, session);
  const ask = yoga
    ? `How about ${move} and ${yogaLabel(yoga).toLowerCase()} yoga tonight?`
    : `How about ${move}?`;
  return `${feelingPhrase(ctx, decision)} ${ask}`;
}
