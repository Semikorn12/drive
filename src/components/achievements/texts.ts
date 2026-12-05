import type { TFunction } from 'i18next';

import type { FamilyId } from '../../domain/stats/achievements';

/** "50 km am Stück gefahren" – the text for one level of a family. */
export function tierText(t: TFunction, family: FamilyId, target: number, locale: string): string {
  return t(`achievements.items.${family}.tier`, { count: target, value: target.toLocaleString(locale) });
}

export function familyName(t: TFunction, family: FamilyId): string {
  return t(`achievements.items.${family}.name`);
}
