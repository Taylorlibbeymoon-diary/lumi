/*
  Lumi — tonight's yoga
  =====================
  Picks a video from her own library: best style match first (earlier styles
  in the list matter more), favorites get a little nudge, and on a tie the one
  she hasn't done for the longest wins.
*/

export function pickVideo(videos, styles, maxMinutes = null) {
  if (!videos.length) return null;
  const fitting = maxMinutes ? videos.filter((v) => v.minutes <= maxMinutes) : videos;
  const pool = fitting.length ? fitting : videos;

  const rank = (v) => {
    let score = 0;
    styles.forEach((s, i) => { if (v.styles.includes(s)) score += (styles.length - i) * 10; });
    if (v.favorite) score += 3;
    return score;
  };
  return [...pool].sort((a, b) => {
    const d = rank(b) - rank(a);
    if (d !== 0) return d;
    return (a.lastUsed ?? "") < (b.lastUsed ?? "") ? -1 : (a.lastUsed ?? "") > (b.lastUsed ?? "") ? 1 : 0;
  })[0];
}
