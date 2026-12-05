import { kvGet, kvSet } from '../data/kvRepository';
import { tripRepository } from '../data/tripRepository';
import { highwayDistanceM } from '../domain/detection/tripStats';

const DONE_KEY = 'backfill.highway.v1';

/**
 * One-time: compute the motorway kilometres for trips recorded before the feature existed.
 * Runs in the background after start; safe to interrupt (it simply runs again next time).
 */
export async function backfillHighwayOnce(): Promise<void> {
  if (await kvGet<boolean>(DONE_KEY)) return;
  const trips = await tripRepository.listTrips({ limit: 100_000 });
  for (const trip of trips) {
    if ((trip.highwayM ?? 0) > 0) continue;
    const points = await tripRepository.getPoints(trip.id);
    const m = highwayDistanceM(points);
    if (m > 0) await tripRepository.setHighway(trip.id, m);
  }
  await kvSet(DONE_KEY, true);
}
