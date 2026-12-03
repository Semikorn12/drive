import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { AchievementGroup, AchievementState } from '../../domain/stats/achievements';
import { useTheme } from '../../theme';

function Glyph({ group, color }: { group: AchievementGroup; color: string }) {
  const c = { stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {group === 'trips' && (
        <>
          <Path d="M6 20 C6 14 18 14 18 8" {...c} />
          <Circle cx={6} cy={20} r={2} {...c} />
          <Circle cx={18} cy={6} r={2} {...c} />
        </>
      )}
      {group === 'distance' && (
        <>
          <Path d="M4 16 A8 8 0 1 1 20 16" {...c} />
          <Path d="M12 15 L16 9" {...c} />
        </>
      )}
      {group === 'streak' && (
        <>
          <Rect x={4} y={5} width={16} height={15} rx={2.5} {...c} />
          <Path d="M4 10 H20 M9 3 V7 M15 3 V7 M9 14.5 L11 16.5 L15 12.5" {...c} />
        </>
      )}
      {group === 'special' && <Path d="M12 3.5 L14.6 9 L20.5 9.6 L16 13.6 L17.3 19.5 L12 16.5 L6.7 19.5 L8 13.6 L3.5 9.6 L9.4 9 Z" {...c} />}
    </Svg>
  );
}

/** One achievement: badge, title, description, and a thin progress bar while still locked. */
export function AchievementRow({ a, divider }: { a: AchievementState; divider?: boolean }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const done = a.unlockedAt != null;
  const showBar = !done && a.target > 1;
  const frac = Math.min(1, a.progress / a.target);

  return (
    <View style={[styles.row, { opacity: done ? 1 : 0.9 }]}>
      {divider ? <View style={[styles.divider, { backgroundColor: theme.colors.border }]} /> : null}
      <View
        style={[
          styles.badge,
          { backgroundColor: done ? theme.colors.accent + '22' : theme.colors.surfaceElevated, borderColor: done ? theme.colors.accent : 'transparent' },
        ]}
      >
        <Glyph group={a.group} color={done ? theme.colors.accent : theme.colors.textMuted} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: done ? theme.colors.text : theme.colors.textMuted, fontSize: 16, fontWeight: '600' }}>
          {t(`achievements.items.${a.id}.title`)}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
          {done
            ? t('achievements.unlockedOn', { date: new Date(a.unlockedAt!).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }) })
            : t(`achievements.items.${a.id}.desc`)}
        </Text>
        {showBar ? (
          <View style={styles.barRow}>
            <View style={[styles.bar, { backgroundColor: theme.colors.surfaceElevated }]}>
              <View style={{ width: `${frac * 100}%`, height: '100%', borderRadius: 2, backgroundColor: theme.colors.textMuted }} />
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
              {Math.floor(a.progress).toLocaleString(i18n.language)}/{a.target.toLocaleString(i18n.language)}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  divider: { position: 'absolute', top: 0, right: 0, left: 74, height: StyleSheet.hairlineWidth },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  bar: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
});
