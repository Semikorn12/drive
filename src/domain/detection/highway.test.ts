import { highwayDistanceM } from './tripStats';
import type { LocationSample } from './types';

/** Straight line north, one fix per second at the given speeds (km/h). */
function line(speeds: number[]): LocationSample[] {
  let lat = 50;
  return speeds.map((kmh, i) => {
    lat += kmh / 3.6 / 111_320;
    return { t: i * 1000, lat, lon: 8, speed: kmh / 3.6, accuracy: 5 };
  });
}
const rep = (v: number, n: number) => Array<number>(n).fill(v);

describe('motorway kilometres (speed-based estimate)', () => {
  it('10 minutes at 120 km/h ≈ 20 km', () => {
    expect(highwayDistanceM(line([...rep(60, 30), ...rep(120, 600), ...rep(60, 30)])) / 1000).toBeCloseTo(20, 0);
  });

  it('a 30 s overtaking manoeuvre above 100 does not count', () => {
    expect(highwayDistanceM(line([...rep(80, 120), ...rep(110, 30), ...rep(80, 120)]))).toBe(0);
  });

  it('a short dip (slower lorry) does not split the stretch', () => {
    const km = highwayDistanceM(line([...rep(120, 40), ...rep(90, 10), ...rep(120, 40)])) / 1000;
    expect(km).toBeGreaterThan(2.7);
  });

  it('only distance counts: same 10 km at 200 km/h and at 110 km/h give the same credit', () => {
    const fast = highwayDistanceM(line(rep(200, 180))); // 10 km
    const slow = highwayDistanceM(line(rep(110, 327))); // 10 km
    expect(Math.abs(fast - slow)).toBeLessThan(150);
  });

  it('town and country roads count nothing', () => {
    expect(highwayDistanceM(line([...rep(50, 300), ...rep(95, 600)]))).toBe(0);
  });
});
