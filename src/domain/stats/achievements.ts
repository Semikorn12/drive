import { startOfDay } from '../../utils/days';
import { startOfWeek, type TripLike } from './week';

export type AchievementId =
  | 'firstTrip'
  | 'km100'
  | 'km500'
  | 'km1000'
  | 'km5000'
  | 'trips10'
  | 'trips50'
  | 'trips100'
  | 'streak3'
  | 'streak7'
  | 'streak30'
  | 'longTrip'
  | 'week200'
  | 'earlyBird'
  | 'nightOwl'
  | 'weekend';

export type AchievementGroup = 'distance' | 'trips' | 'streak' | 'special';

export interface AchievementDef {
  id: AchievementId;
  group: AchievementGroup;
  /** Target value for the progress bar (km, trips, days or 1 for one-off badges). */
  target: number;
}

/** Order = display order. Never based on speed. */
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstTrip', group: 'trips', target: 1 },
  { id: 'trips10', group: 'trips', target: 10 },
  { id: 'trips50', group: 'trips', target: 50 },
  { id: 'trips100', group: 'trips', target: 100 },
  { id: 'km100', group: 'distance', target: 100 },
  { id: 'km500', group: 'distance', target: 500 },
  { id: 'km1000', group: 'distance', target: 1000 },
  { id: 'km5000', group: 'distance', target: 5000 },
  { id: 'streak3', group: 'streak', target: 3 },
  { id: 'streak7', group: 'streak', target: 7 },
  { id: 'streak30', group: 'streak', target: 30 },
  { id: 'longTrip', group: 'special', target: 100 },
  { id: 'week200', group: 'special', target: 200 },
  { id: 'earlyBird', group: 'special', target: 1 },
  { id: 'nightOwl', group: 'special', target: 1 },
  { id: 'weekend', group: 'special', target: 1 },
];

export interface AchievementState extends AchievementDef {
  /** Current value towards `target` (capped at target). */
  progress: number;
  /** When it was unlocked (start time of the trip that did it), or null. */
  unlockedAt: number | null;
}

function nextDay(day: number): number {
  const d = new Date(day);
  d.setDate(d.getDate() + 1);
  return d.getTime();
}

/**
 * Replays all trips in time order and records the moment each badge was earned.
 * Pure and deterministic → the same trips always give the same result.
 */
export function computeAchievements(trips: TripLike[]): AchievementState[] {
  const sorted = [...trips].sort((a, b) => a.startedAt - b.startedAt);
  const unlocked = new Map<AchievementId, number>();
  const progress = new Map<AchievementId, number>();
  const unlock = (id: AchievementId, t: number) => {
    if (!unlocked.has(id)) unlocked.set(id, t);
  };
  const bump = (id: AchievementId, value: number, target: number, t: number) => {
    progress.set(id, Math.max(progress.get(id) ?? 0, Math.min(value, target)));
    if (value >= target) unlock(id, t);
  };

  let totalKm = 0;
  let count = 0;
  let streak = 0;
  let lastDay: number | null = null;
  const weekKm = new Map<number, number>();

  for (const trip of sorted) {
    const t = trip.startedAt;
    const km = trip.distanceM / 1000;
    count += 1;
    totalKm += km;

    const day = startOfDay(t);
    if (lastDay === null) streak = 1;
    else if (day === lastDay) {
      // same day – streak unchanged
    } else if (day === nextDay(lastDay)) streak += 1;
    else streak = 1;
    lastDay = day;

    const wk = startOfWeek(t);
    const wkKm = (weekKm.get(wk) ?? 0) + km;
    weekKm.set(wk, wkKm);

    const hour = new Date(t).getHours();
    const weekday = new Date(t).getDay(); // 0 = Sunday

    for (const def of ACHIEVEMENTS) {
      switch (def.group) {
        case 'trips':
          bump(def.id, count, def.target, t);
          break;
        case 'distance':
          bump(def.id, totalKm, def.target, t);
          break;
        case 'streak':
          bump(def.id, streak, def.target, t);
          break;
        default:
          break;
      }
    }
    bump('longTrip', km, 100, t);
    bump('week200', wkKm, 200, t);
    if (hour >= 4 && hour < 6) bump('earlyBird', 1, 1, t);
    if (hour >= 0 && hour < 4) bump('nightOwl', 1, 1, t);
    if (weekday === 0 || weekday === 6) bump('weekend', 1, 1, t);
  }

  return ACHIEVEMENTS.map((def) => ({
    ...def,
    progress: progress.get(def.id) ?? 0,
    unlockedAt: unlocked.get(def.id) ?? null,
  }));
}

/** Ids unlocked now that are not in `known` (for "new achievement" notifications). */
export function newlyUnlocked(states: AchievementState[], known: string[]): AchievementState[] {
  const seen = new Set(known);
  return states.filter((s) => s.unlockedAt != null && !seen.has(s.id));
}
