import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Path } from 'react-native-svg';

import { AchievementRow } from '../components/achievements/AchievementRow';
import { Card } from '../components/ui/Card';
import { Screen } from '../components/ui/Screen';
import { Body, Label, Num } from '../components/ui/Typography';
import { WeekBars } from '../components/week/WeekBars';
import { kmToMiles } from '../domain/detection/geo';
import { lastWeekStart, weekReview } from '../domain/stats/review';
import { useAllTrips } from '../hooks/useAllTrips';
import { useSettings } from '../state/settingsStore';
import { useTheme } from '../theme';
import { formatDay, formatDistance, formatDuration } from '../utils/format';

/** Weekly review (default: last finished week). Opened from the week screen or the Sunday notification. */
export default function ReviewScreen() {
  const { week: weekParam } = useLocalSearchParams<{ week?: string }>();
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const unit = useSettings((s) => s.speedUnit);
  const lang = i18n.language;
  const trips = useAllTrips();
  const start = weekParam && !Number.isNaN(Number(weekParam)) ? Number(weekParam) : lastWeekStart();
  const r = useMemo(() => weekReview(trips ?? [], start), [trips, start]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const fmt = (d: number) => new Date(d).toLocaleDateString(lang, { day: 'numeric', month: 'short' });
  const range = `${fmt(r.week.days[0].day)} – ${fmt(r.week.days[6].day)}`;
  const km = r.week.distanceM / 1000;
  const value = (unit === 'mph' ? kmToMiles(km) : km).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  const change =
    r.change == null
      ? { text: t('review.noPrev'), color: theme.colors.textMuted }
      : Math.abs(r.change) < 0.005
        ? { text: t('review.same'), color: theme.colors.textMuted }
        : {
            text: `${r.change > 0 ? '+' : '−'}${Math.round(Math.abs(r.change) * 100)} % ${t('review.vsLast')}`,
            color: r.change > 0 ? theme.colors.positive : theme.colors.text,
          };

  return (
    <Screen title={t('review.title')} onBack={back}>
      <View>
        <Label>{t('review.week', { range })}</Label>
        <View style={styles.hero}>
          <Num size={56}>{value}</Num>
          <Text style={{ color: theme.colors.textMuted, fontSize: 20, fontWeight: '600', marginLeft: 6 }}>{unit === 'mph' ? 'mi' : 'km'}</Text>
        </View>
        <Text style={{ color: change.color, fontSize: 15, fontWeight: '600' }}>{change.text}</Text>
      </View>

      {r.week.trips === 0 ? (
        <Body muted>{t('review.none')}</Body>
      ) : (
        <>
          <WeekBars days={r.week.days} today={-1} locale={lang} />

          <View style={[styles.stats, { borderColor: theme.colors.border }]}>
            <Stat value={String(r.week.trips)} label={t('week.trips')} />
            <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
            <Stat value={formatDuration(r.week.durationS)} label={t('week.duration')} />
          </View>

          <Card flush>
            {r.longest ? (
              <Row
                label={t('review.longest')}
                value={formatDistance(r.longest.distanceM, unit, lang)}
                detail={formatDay(r.longest.startedAt, lang)}
                onPress={() => router.push(`/trip/${r.longest!.id}`)}
              />
            ) : null}
            {r.busiestDay ? (
              <Row divider label={t('review.busiest')} value={formatDistance(r.busiestDay.distanceM, unit, lang)} detail={formatDay(r.busiestDay.day, lang)} />
            ) : null}
          </Card>

          {r.newAchievements.length > 0 ? (
            <View style={{ gap: theme.spacing.sm }}>
              <Label style={{ paddingHorizontal: 4 }}>{t('review.newAchievements')}</Label>
              <Card flush>
                {r.newAchievements.map((a, i) => (
                  <AchievementRow key={a.id} a={a} divider={i > 0} />
                ))}
              </Card>
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Num size={22}>{value}</Num>
      <Label style={{ marginTop: 2 }}>{label}</Label>
    </View>
  );
}

function Row({ label, value, detail, onPress, divider }: { label: string; value: string; detail: string; onPress?: () => void; divider?: boolean }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.colors.surfaceElevated : 'transparent' }]}
    >
      {divider ? <View style={[styles.rowDivider, { backgroundColor: theme.colors.border }]} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '600' }}>{label}</Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>{detail}</Text>
      </View>
      <Text style={{ color: theme.colors.text, fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{value}</Text>
      {onPress ? (
        <Svg width={8} height={14} viewBox="0 0 8 14" style={{ marginLeft: 10 }}>
          <Path d="M1.5 1.5 L6.5 7 L1.5 12.5" stroke={theme.colors.textMuted} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'baseline' },
  stats: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 14 },
  divider: { width: StyleSheet.hairlineWidth, marginHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, minHeight: 62 },
  rowDivider: { position: 'absolute', top: 0, right: 0, left: 16, height: StyleSheet.hairlineWidth },
});
