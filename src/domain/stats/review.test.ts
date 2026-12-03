import { lastWeekStart, weekReview } from './review';

const at = (day: number, h = 12) => new Date(2026, 10, day, h).getTime();
const trip = (id: string, t: number, km: number) => ({ id, startedAt: t, distanceM: km * 1000, durationS: 900 });

describe('weekReview', () => {
  // Week Mon 16 – Sun 22 Nov 2026; previous week Mon 9 – Sun 15.
  const trips = [trip('a', at(10), 40), trip('b', at(16), 30), trip('c', at(18, 8), 25), trip('d', at(18, 17), 20), trip('e', at(25), 99)];
  const start = new Date(2026, 10, 16).getTime();

  it('last finished week', () => {
    expect(lastWeekStart(at(26))).toBe(new Date(2026, 10, 16).getTime());
  });

  it('totals, comparison, longest trip and busiest day', () => {
    const r = weekReview(trips, start);
    expect(r.week.trips).toBe(3);
    expect(r.week.distanceM).toBe(75_000);
    expect(r.prevDistanceM).toBe(40_000);
    expect(r.change).toBeCloseTo(0.875);
    expect(r.longest?.id).toBe('b');
    expect(r.busiestDay).toEqual({ day: new Date(2026, 10, 18).getTime(), distanceM: 45_000 });
  });

  it('achievements unlocked during the week', () => {
    const r = weekReview(trips, start);
    // firstTrip was in the week before; km100 crossed on the 18th (40+30+25+20 = 115)
    expect(r.newAchievements.map((a) => a.id)).toContain('km100');
    expect(r.newAchievements.map((a) => a.id)).not.toContain('firstTrip');
  });

  it('no previous week → no change value', () => {
    expect(weekReview([trip('x', at(17), 5)], start).change).toBeNull();
  });
});
