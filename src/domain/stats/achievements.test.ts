import { computeAchievements, computeFamilies, FAMILIES, levelSummary, newlyUnlocked } from './achievements';

const at = (day: number, h = 12, month = 10) => new Date(2026, month, day, h).getTime();
const trip = (t: number, km: number, min = 10) => ({ startedAt: t, distanceM: km * 1000, durationS: min * 60 });
const fam = (s: ReturnType<typeof computeFamilies>, id: string) => s.find((x) => x.id === id)!;
const NOW = at(30);

describe('achievements with levels', () => {
  it('nothing without trips', () => {
    const s = computeFamilies([], NOW);
    expect(s.every((f) => f.level === 0 && f.value === 0)).toBe(true);
    expect(levelSummary(s).total).toBe(FAMILIES.reduce((n, f) => n + f.tiers.length, 0));
  });

  it('total km levels unlock at the trip that crosses them', () => {
    const s = computeFamilies([trip(at(2), 60), trip(at(3), 50), trip(at(4), 400)], NOW);
    const km = fam(s, 'km');
    expect(km.level).toBe(2); // 100 and 500
    expect(km.unlockedAt[0]).toBe(at(3));
    expect(km.unlockedAt[1]).toBe(at(4));
    expect(km.value).toBeCloseTo(510);
  });

  it('longest single trip: 10 / 50 / 100 / 1000 km', () => {
    const s = computeFamilies([trip(at(2), 12), trip(at(3), 120)], NOW);
    expect(fam(s, 'longest').level).toBe(3);
    expect(fam(s, 'longest').unlockedAt[0]).toBe(at(2));
  });

  it('trips per day, km per day, driving hours, long drive', () => {
    const day = [trip(at(5, 8), 40, 90), trip(at(5, 12), 40, 30), trip(at(5, 18), 30, 140)];
    const s = computeFamilies(day, NOW);
    expect(fam(s, 'tripsDay').level).toBe(1); // 3 trips
    expect(fam(s, 'dayKm').level).toBe(1); // 110 km
    expect(fam(s, 'hours').level).toBe(1); // 4 h 20
    expect(fam(s, 'longDrive').level).toBe(2); // 2 h 20 in one trip
  });

  it('streaks, with several trips per day and a gap', () => {
    const days = [2, 3, 3, 4, 6, 7, 8, 9, 10, 11, 12];
    const s = computeFamilies(days.map((d) => trip(at(d), 5)), NOW);
    expect(fam(s, 'streak').unlockedAt[0]).toBe(at(4));
    expect(fam(s, 'streak').unlockedAt[1]).toBe(at(12)); // 6…12
    expect(fam(s, 'streak').value).toBe(7);
  });

  it('special: early bird, night owl, weekend, seasons, anniversary', () => {
    // 2 Nov 2026 is a Monday, 7 Nov a Saturday
    const s = computeFamilies([trip(at(2, 5), 1), trip(at(3, 2), 1), trip(at(7), 1), trip(at(20, 12, 6), 1)], NOW);
    expect(fam(s, 'earlyBird').unlockedAt[0]).toBe(at(2, 5));
    expect(fam(s, 'nightOwl').unlockedAt[0]).toBe(at(3, 2));
    expect(fam(s, 'weekend').level).toBe(1);
    expect(fam(s, 'seasons').level).toBe(1); // summer + autumn = 2 seasons
    // first trip 20 July, now 30 Nov → > 100 days
    expect(fam(s, 'anniversary').level).toBe(2);
  });

  it('flat list + newlyUnlocked ignores already known ids', () => {
    const s = computeAchievements([trip(at(2), 150)], NOW);
    const ids = newlyUnlocked(s, []).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['trips-0', 'km-0', 'longest-2', 'dayKm-0', 'weekKm-0']));
    expect(newlyUnlocked(s, ['trips-0', 'km-0']).map((x) => x.id)).not.toContain('km-0');
  });
});
