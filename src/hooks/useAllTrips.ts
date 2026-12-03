import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { tripRepository } from '../data/tripRepository';
import type { Trip } from '../domain/trip';

/** All completed trips (newest first), reloaded whenever the screen comes into view. */
export function useAllTrips(): Trip[] | null {
  const [trips, setTrips] = useState<Trip[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void tripRepository.listTrips({ limit: 100_000 }).then((t) => {
        if (alive) setTrips(t);
      });
      return () => {
        alive = false;
      };
    }, []),
  );
  return trips;
}
