import { computeAchievements, type AchievementState } from './achievements';
import { startOfWeek, weekSummary, type TripLike, type WeekSummary } from './week';

export interface WeekReview<T extends TripLike> {
  week: WeekSummary;
  prevDistanceM: number;
  prevTrips: number;
  /** Relative change in distance vs. the week before (0.25 = +25 %), null if the week before had no trips. */
  change: number | null;
  longest: T | null;
  busiestDay: { day: number; distanceM: number } | null;
  /** Achievements first unlocked during this week. */
  newAchievements: AchievementState[];
}

function shiftWeek(weekStart: number, weeks: number): number {
  const d = new Date(weekStart);
  d.setDate(d.getDate() + weeks * 7);
  return d.getTime();
}

/** The Monday of the most recent *finished* week (i.e. last week) relative to `now`. */
export function lastWeekStart(now = Date.now()): number {
  return shiftWeek(startOfWeek(now), -1);
}

/** Summary of the week starting at `weekStart`, compared to the week before. */
export function weekReview<T extends TripLike>(trips: T[], weekStart: number): WeekReview<T> {
  // weekSummary looks at "the week containing now" → pass a moment inside the wanted week.
  const inside = shiftWeek(weekStart, 0) + 12 * 3600 * 1000;
  const week = weekSummary(trips, inside);
  const weekEnd = shiftWeek(weekStart, 1);
  const prevStart = shiftWeek(weekStart, -1);
  const inWeek = trips.filter((t) => t.startedAt >= weekStart && t.startedAt < weekEnd);
  const prev = trips.filter((t) => t.startedAt >= prevStart && t.startedAt < weekStart);
  const prevDistanceM = prev.reduce((s, t) => s + t.distanceM, 0);

  const longest = inWeek.reduce<T | null>((best, t) => (!best || t.distanceM > best.distanceM ? t : best), null);
  const busiest = week.days.reduce<{ day: number; distanceM: number } | null>(
    (best, d) => (d.distanceM > 0 && (!best || d.distanceM > best.distanceM) ? { day: d.day, distanceM: d.distanceM } : best),
    null,
  );
  const upToWeekEnd = trips.filter((t) => t.startedAt < weekEnd);
  const newAchievements = computeAchievements(upToWeekEnd).filter(
    (a) => a.unlockedAt != null && a.unlockedAt >= weekStart && a.unlockedAt < weekEnd,
  );

  return {
    week,
    prevDistanceM,
    prevTrips: prev.length,
    change: prevDistanceM > 0 ? week.distanceM / prevDistanceM - 1 : null,
    longest,
    busiestDay: busiest,
    newAchievements,
  };
}
