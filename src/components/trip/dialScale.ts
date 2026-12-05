/**
 * Dial labels. The scale is progressive: every label has the same distance on the dial,
 * so the often-used city/country speeds get more room than the motorway range.
 */
export const DIAL_KMH = [0, 30, 50, 70, 90, 100, 110, 120, 130, 180, 210, 230, 260];
export const DIAL_MPH = [0, 20, 30, 40, 50, 60, 65, 70, 80, 110, 130, 145, 160];

/** Speed → position on the dial, 0…1 (piecewise linear between the labels). */
export function dialFraction(speed: number, scale: number[]): number {
  if (speed <= 0) return 0;
  const n = scale.length - 1;
  for (let i = 0; i < n; i++) {
    if (speed <= scale[i + 1]) return (i + (speed - scale[i]) / (scale[i + 1] - scale[i])) / n;
  }
  return 1;
}
