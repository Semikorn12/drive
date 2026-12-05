import { startOfDay } from '../../utils/days';
import { startOfWeek, type TripLike } from './week';

/**
 * Achievements with levels ("Stufen"). Each family has a value (e.g. total km) and several
 * targets; every target reached is one level. Never based on speed.
 */
export type FamilyId =
  // trips
  | 'trips'
  | 'tripsDay'
  | 'weekend'
  // distance
  | 'km'
  | 'longest'
  | 'dayKm'
  | 'weekKm'
  | 'monthKm'
  | 'highwayKm'
  // time
  | 'hours'
  | 'longDrive'
  // regularity
  | 'streak'
  | 'activeWeeks'
  | 'monthDays'
  | 'anniversary'
  // special
  | 'earlyBird'
  | 'nightOwl'
  | 'seasons';

export type AchievementGroup = 'trips' | 'distance' | 'time' | 'streak' | 'special';

export interface AchievementFamily {
  id: FamilyId;
  group: AchievementGroup;
  /** Ascending targets, one per level. */
  tiers: number[];
}

/** Order = display order. */
export const FAMILIES: AchievementFamily[] = [
  { id: 'trips', group: 'trips', tiers: [1, 10, 50, 100, 500, 1000] },
  { id: 'tripsDay', group: 'trips', tiers: [3, 5, 10] },
  { id: 'weekend', group: 'trips', tiers: [1, 10, 50] },
  { id: 'km', group: 'distance', tiers: [100, 500, 1000, 5000, 10000, 50000] },
  { id: 'longest', group: 'distance', tiers: [10, 50, 100, 1000] },
  { id: 'dayKm', group: 'distance', tiers: [100, 300, 500, 1000] },
  { id: 'weekKm', group: 'distance', tiers: [100, 200, 500, 1000] },
  { id: 'monthKm', group: 'distance', tiers: [500, 1000, 2000, 5000] },
  { id: 'highwayKm', group: 'distance', tiers: [100, 500, 1000, 5000] },
  { id: 'hours', group: 'time', tiers: [1, 10, 50, 100, 500] },
  { id: 'longDrive', group: 'time', tiers: [1, 2, 4] },
  { id: 'streak', group: 'streak', tiers: [3, 7, 30, 100] },
  { id: 'activeWeeks', group: 'streak', tiers: [4, 12, 26, 52] },
  { id: 'monthDays', group: 'streak', tiers: [10, 20, 28] },
  { id: 'anniversary', group: 'streak', tiers: [30, 100, 365] },
  { id: 'earlyBird', group: 'special', tiers: [1, 10, 50] },
  { id: 'nightOwl', group: 'special', tiers: [1, 10, 50] },
  { id: 'seasons', group: 'special', tiers: [2, 3, 4] },
];

/** One level of one family (flat form – used for notifications and the weekly review). */
export interface AchievementState {
  /** "<family>-<level index>", e.g. "km-2" */
  id: string;
  family: FamilyId;
  group: AchievementGroup;
  /** 0-based level index. */
  tier: number;
  target: number;
  /** Current value towards `target` (capped at target). */
  progress: number;
  /** When it was unlocked, or null. */
  unlockedAt: number | null;
}

/** One family with all its levels (used by the achievements screen). */
export interface FamilyState extends AchievementFamily {
  value: number;
  /** Number of levels reached (0…tiers.length). */
  level: number;
  unlockedAt: (number | null)[];
}

const DAY = 86_400_000;

function nextDay(day: number): number {
  const d = new Date(day);
  d.setDate(d.getDate() + 1);
  return d.getTime();
}

function season(t: number): number {
  const m = new Date(t).getMonth(); // 0 = Jan
  return m === 11 || m <= 1 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3;
}

/**
 * Replays all trips in time order and records the moment each level was reached.
 * Pure and deterministic → the same trips (and `now`) always give the same result.
 */
export function computeFamilies(trips: TripLike[], now = Date.now()): FamilyState[] {
  const sorted = [...trips].sort((a, b) => a.startedAt - b.startedAt);
  const value = new Map<FamilyId, number>();
  const unlocked = new Map<FamilyId, (number | null)[]>(FAMILIES.map((f) => [f.id, f.tiers.map(() => null)]));
  const tiersOf = new Map(FAMILIES.map((f) => [f.id, f.tiers]));

  const bump = (id: FamilyId, v: number, t: number) => {
    const best = Math.max(value.get(id) ?? 0, v);
    value.set(id, best);
    const u = unlocked.get(id)!;
    tiersOf.get(id)!.forEach((target, i) => {
      if (u[i] == null && best >= target) u[i] = t;
    });
  };

  let count = 0;
  let totalKm = 0;
  let totalH = 0;
  let highwayKm = 0;
  let streak = 0;
  let lastDay: number | null = null;
  let weekendTrips = 0;
  let early = 0;
  let night = 0;
  const perDay = new Map<number, { trips: number; km: number }>();
  const weekKm = new Map<number, number>();
  const monthKm = new Map<string, number>();
  const monthDays = new Map<string, Set<number>>();
  const weeks = new Set<number>();
  const seasons = new Set<number>();

  for (const trip of sorted) {
    const t = trip.startedAt;
    const km = trip.distanceM / 1000;
    const h = trip.durationS / 3600;
    const date = new Date(t);
    const day = startOfDay(t);
    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;

    count += 1;
    totalKm += km;
    totalH += h;
    highwayKm += (trip.highwayM ?? 0) / 1000;

    if (lastDay === null) streak = 1;
    else if (day === nextDay(lastDay)) streak += 1;
    else if (day !== lastDay) streak = 1; // gap → start again (same day: unchanged)
    lastDay = day;

    const d = perDay.get(day) ?? { trips: 0, km: 0 };
    d.trips += 1;
    d.km += km;
    perDay.set(day, d);

    const wk = startOfWeek(t);
    weekKm.set(wk, (weekKm.get(wk) ?? 0) + km);
    weeks.add(wk);
    monthKm.set(monthKey, (monthKm.get(monthKey) ?? 0) + km);
    const md = monthDays.get(monthKey) ?? new Set<number>();
    md.add(day);
    monthDays.set(monthKey, md);
    seasons.add(season(t));

    const hour = date.getHours();
    const weekday = date.getDay(); // 0 = Sunday
    if (weekday === 0 || weekday === 6) weekendTrips += 1;
    if (hour >= 4 && hour < 6) early += 1;
    if (hour >= 0 && hour < 4) night += 1;

    bump('trips', count, t);
    bump('tripsDay', d.trips, t);
    bump('weekend', weekendTrips, t);
    bump('km', totalKm, t);
    bump('longest', km, t);
    bump('dayKm', d.km, t);
    bump('weekKm', weekKm.get(wk)!, t);
    bump('monthKm', monthKm.get(monthKey)!, t);
    bump('highwayKm', highwayKm, t);
    bump('hours', totalH, t);
    bump('longDrive', h, t);
    bump('streak', streak, t);
    bump('activeWeeks', weeks.size, t);
    bump('monthDays', md.size, t);
    bump('earlyBird', early, t);
    bump('nightOwl', night, t);
    bump('seasons', seasons.size, t);
  }

  // Anniversary: days since the first trip; each level is reached on its own date.
  if (sorted.length > 0) {
    const first = startOfDay(sorted[0].startedAt);
    const days = Math.max(0, Math.floor((now - first) / DAY));
    value.set('anniversary', days);
    const u = unlocked.get('anniversary')!;
    tiersOf.get('anniversary')!.forEach((target, i) => {
      if (days >= target) u[i] = first + target * DAY;
    });
  }

  return FAMILIES.map((f) => {
    const u = unlocked.get(f.id)!;
    return { ...f, value: value.get(f.id) ?? 0, level: u.filter((x) => x != null).length, unlockedAt: u };
  });
}

/** Flat list: one entry per level. */
export function computeAchievements(trips: TripLike[], now = Date.now()): AchievementState[] {
  return computeFamilies(trips, now).flatMap((f) =>
    f.tiers.map((target, i) => ({
      id: `${f.id}-${i}`,
      family: f.id,
      group: f.group,
      tier: i,
      target,
      progress: Math.min(f.value, target),
      unlockedAt: f.unlockedAt[i],
    })),
  );
}

/** Ids unlocked now that are not in `known` (for "new achievement" notifications). */
export function newlyUnlocked(states: AchievementState[], known: string[]): AchievementState[] {
  const seen = new Set(known);
  return states.filter((s) => s.unlockedAt != null && !seen.has(s.id));
}

/** Total number of levels and how many are reached. */
export function levelSummary(families: FamilyState[]) {
  return {
    done: families.reduce((s, f) => s + f.level, 0),
    total: families.reduce((s, f) => s + f.tiers.length, 0),
  };
}
