import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AchievementRow } from '../../components/achievements/AchievementRow';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Screen';
import { Body, Label, Num } from '../../components/ui/Typography';
import { computeAchievements, type AchievementGroup } from '../../domain/stats/achievements';
import { useAllTrips } from '../../hooks/useAllTrips';
import { useTheme } from '../../theme';

const GROUPS: AchievementGroup[] = ['trips', 'distance', 'streak', 'special'];

export default function AchievementsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const trips = useAllTrips();
  const states = useMemo(() => computeAchievements(trips ?? []), [trips]);
  const done = states.filter((s) => s.unlockedAt != null).length;

  return (
    <Screen title={t('achievements.title')}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Num size={52}>{done}</Num>
          <Text style={{ color: theme.colors.textMuted, fontSize: 20, fontWeight: '600' }}>/ {states.length}</Text>
        </View>
        <Body muted style={{ fontSize: 15 }}>
          {t('achievements.text')}
        </Body>
      </View>

      {GROUPS.map((g) => {
        const items = states.filter((s) => s.group === g);
        return (
          <View key={g} style={{ gap: theme.spacing.sm }}>
            <Label style={{ paddingHorizontal: 4 }}>{t(`achievements.groups.${g}`)}</Label>
            <Card flush>
              {items.map((a, i) => (
                <AchievementRow key={a.id} a={a} divider={i > 0} />
              ))}
            </Card>
          </View>
        );
      })}
    </Screen>
  );
}
