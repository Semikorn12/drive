import { computeAchievements, newlyUnlocked } from './achievements';

const at = (day: number, h = 12, month = 10) => new Date(2026, month, day, h).getTime();
const trip = (t: number, km: number) => ({ startedAt: t, distanceM: km * 1000, durationS: 600 });
const get = (s: ReturnType<typeof computeAchievements>, id: string) => s.find((x) => x.id === id)!;

describe('achievements', () => {
  it('nothing without trips', () => {
    const s = computeAchievements([]);
    expect(s.every((x) => x.unlockedAt === null && x.progress === 0)).toBe(true);
  });

  it('first trip, distance and progress', () => {
    const s = computeAchievements([trip(at(2), 60), trip(at(3), 50)]);
    expect(get(s, 'firstTrip').unlockedAt).toBe(at(2));
    expect(get(s, 'km100').unlockedAt).toBe(at(3)); // crossed with the second trip
    expect(get(s, 'km500').progress).toBeCloseTo(110);
    expect(get(s, 'km500').unlockedAt).toBeNull();
    expect(get(s, 'trips10').progress).toBe(2);
  });

  it('streaks, with several trips per day and a gap', () => {
    const days = [2, 3, 3, 4, 6, 7, 8, 9, 10, 11, 12];
    const s = computeAchievements(days.map((d) => trip(at(d), 5)));
    expect(get(s, 'streak3').unlockedAt).toBe(at(4));
    expect(get(s, 'streak7').unlockedAt).toBe(at(12)); // 6…12
    expect(get(s, 'streak30').progress).toBe(7);
  });

  it('special badges', () => {
    // 2 Nov 2026 is a Monday, 7 Nov a Saturday
    const s = computeAchievements([trip(at(2, 5), 120), trip(at(3, 2), 10), trip(at(4), 80), trip(at(7), 1)]);
    expect(get(s, 'longTrip').unlockedAt).toBe(at(2, 5));
    expect(get(s, 'earlyBird').unlockedAt).toBe(at(2, 5));
    expect(get(s, 'nightOwl').unlockedAt).toBe(at(3, 2));
    expect(get(s, 'week200').unlockedAt).toBe(at(4)); // 120 + 10 + 80 in one week
    expect(get(s, 'weekend').unlockedAt).toBe(at(7));
  });

  it('newlyUnlocked ignores already known ids', () => {
    const s = computeAchievements([trip(at(2), 150)]);
    expect(newlyUnlocked(s, []).map((x) => x.id)).toEqual(['firstTrip', 'km100', 'longTrip']);
    expect(newlyUnlocked(s, ['firstTrip', 'km100']).map((x) => x.id)).toEqual(['longTrip']);
  });
});
