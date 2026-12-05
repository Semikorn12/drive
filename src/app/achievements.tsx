import { router } from 'expo-router';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FamilyCard } from '../components/achievements/FamilyCard';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { Body, Label, Num } from '../components/ui/Typography';
import { computeFamilies, levelSummary, type AchievementGroup } from '../domain/stats/achievements';
import { useAllTrips } from '../hooks/useAllTrips';
import { useTheme } from '../theme';

const GROUPS: AchievementGroup[] = ['distance', 'trips', 'time', 'streak', 'special'];

/** All achievements with their levels. Opened from the week screen (and from notifications). */
export default function AchievementsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const trips = useAllTrips();
  const families = useMemo(() => computeFamilies(trips ?? []), [trips]);
  const { done, total } = levelSummary(families);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/week'));

  return (
    <Screen title={t('achievements.title')} onBack={back}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Num size={52}>{done}</Num>
          <Text style={{ color: theme.colors.textMuted, fontSize: 20, fontWeight: '600' }}>/ {total}</Text>
        </View>
        <Body muted style={{ fontSize: 15 }}>
          {t('achievements.summary', { done, total })} · {t('achievements.text')}
        </Body>
      </View>

      {GROUPS.map((g) => (
        <View key={g} style={{ gap: theme.spacing.sm }}>
          <Label style={{ paddingHorizontal: 4 }}>{t(`achievements.groups.${g}`)}</Label>
          <Card flush>
            {families
              .filter((f) => f.group === g)
              .map((f, i) => (
                <FamilyCard key={f.id} f={f} divider={i > 0} />
              ))}
          </Card>
        </View>
      ))}
    </Screen>
  );
}
