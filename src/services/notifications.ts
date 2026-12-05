import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { kvGet, kvSet } from '../data/kvRepository';
import { tripRepository } from '../data/tripRepository';
import { computeAchievements, newlyUnlocked } from '../domain/stats/achievements';
import i18n from '../i18n';
import { onTripOutcome } from './tracking/engine';

/**
 * Local notifications (iOS/Android only):
 * - weekly review every Sunday 18:00
 * - "new achievement" right after a trip that unlocked one
 * Never during a trip: achievements are only checked once a trip has been saved.
 */

// v2: achievements have levels now (new ids) – start with a fresh list, silently.
const KNOWN_KEY = 'achievements.known.v2';
const KIND_WEEKLY = 'weeklyReview';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function allowed(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync().catch(() => null);
  return p?.status === 'granted';
}

/** (Re)schedule the Sunday review in the current language. Safe to call on every app start. */
export async function scheduleWeeklyReview(): Promise<void> {
  if (!(await allowed())) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
  for (const n of scheduled) {
    if (n.content.data?.kind === KIND_WEEKLY) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: i18n.t('review.notifTitle'),
      body: i18n.t('review.notifBody'),
      data: { kind: KIND_WEEKLY, url: '/review' },
    },
    // weekday 1 = Sunday
    trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 18, minute: 0 },
  });
}

/** Compare unlocked achievements with what we already know; notify about new ones. */
export async function checkNewAchievements(notify = true): Promise<void> {
  const trips = await tripRepository.listTrips({ limit: 100_000 });
  const states = computeAchievements(trips);
  const known = await kvGet<string[]>(KNOWN_KEY);
  const fresh = newlyUnlocked(states, known ?? []);
  if (fresh.length === 0) return;
  await kvSet(KNOWN_KEY, [...(known ?? []), ...fresh.map((a) => a.id)]);
  // First run after the update: remember old badges silently instead of announcing them all.
  if (!notify || known == null || !(await allowed())) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title:
        fresh.length === 1
          ? i18n.t('achievements.notifTitle', { title: `${i18n.t(`achievements.items.${fresh[0].family}.name`)} · ${i18n.t('achievements.levelShort', { level: fresh[0].tier + 1 })}` })
          : i18n.t('achievements.notifMany', { count: fresh.length }),
      body: fresh.length === 1 ? i18n.t(`achievements.items.${fresh[0].family}.tier`, { count: fresh[0].target, value: fresh[0].target.toLocaleString(i18n.language) }) : undefined,
      data: { url: '/achievements' },
    },
    trigger: null,
  });
}

// Registered at module scope so it also runs when iOS wakes the app in the background.
onTripOutcome((o) => {
  if (o.type === 'saved' && o.trip.source !== 'simulation') void checkNewAchievements().catch(() => {});
});

function open(response: Notifications.NotificationResponse | null | undefined) {
  if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
  const url = response.notification.request.content.data?.url;
  if (typeof url === 'string') router.push(url as never);
}

/** Call once the app UI is ready. Returns a cleanup. */
export function startNotifications(): () => void {
  void scheduleWeeklyReview().catch(() => {});
  void checkNewAchievements(false).catch(() => {});
  void Notifications.getLastNotificationResponseAsync()
    .then((r) => {
      open(r);
      return Notifications.clearLastNotificationResponseAsync();
    })
    .catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
}
