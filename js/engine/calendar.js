/*
  Lumi — Google Calendar links
  ============================
  Builds a link that opens Google Calendar with a Bikram class filled in,
  ready to save. Nothing is sent anywhere until you tap Save in Google Calendar.
*/

export const BIKRAM_TIMES = ["9:00", "11:30"];
export const BIKRAM_MINUTES = 90;

const pad = (n) => String(n).padStart(2, "0");

/** "2026-12-03" + "9:00" → { start: "20261203T090000", end: "20261203T103000" } */
export function classTimes(day, time, minutes = BIKRAM_MINUTES) {
  const [h, m] = time.split(":").map(Number);
  const startMin = h * 60 + m;
  const endMin = startMin + minutes;
  const date = day.replaceAll("-", "");
  const stamp = (min) => `${date}T${pad(Math.floor(min / 60))}${pad(min % 60)}00`;
  return { start: stamp(startMin), end: stamp(endMin) };
}

export function googleCalendarLink(day, time, timeZone = null) {
  const { start, end } = classTimes(day, time);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Bikram yoga 🔥",
    dates: `${start}/${end}`,
    details: "Planned with Lumi. Hydrate before and after.",
  });
  if (timeZone) params.set("ctz", timeZone);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** "9:00" → "9:00am", "11:30" → "11:30am" */
export const timeLabel = (time) => {
  const [h, m] = time.split(":").map(Number);
  const suffix = h < 12 ? "am" : "pm";
  return `${((h + 11) % 12) + 1}:${pad(m)}${suffix}`;
};
