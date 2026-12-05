import { DIAL_KMH, dialFraction } from './dialScale';

describe('progressive dial', () => {
  it('labels are evenly spaced', () => {
    expect(dialFraction(0, DIAL_KMH)).toBe(0);
    expect(dialFraction(30, DIAL_KMH)).toBeCloseTo(1 / 12);
    expect(dialFraction(100, DIAL_KMH)).toBeCloseTo(5 / 12);
    expect(dialFraction(260, DIAL_KMH)).toBe(1);
  });
  it('interpolates between labels and clamps', () => {
    expect(dialFraction(155, DIAL_KMH)).toBeCloseTo(8.5 / 12);
    expect(dialFraction(300, DIAL_KMH)).toBe(1);
  });
});
