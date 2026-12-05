import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { AchievementState } from '../../domain/stats/achievements';
import { useTheme } from '../../theme';
import { Glyph } from './Glyph';
import { familyName, tierText } from './texts';

/** One reached level (e.g. in the weekly review): badge, family name, level text. */
export function AchievementRow({ a, divider }: { a: AchievementState; divider?: boolean }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {divider ? <View style={[styles.divider, { backgroundColor: theme.colors.border }]} /> : null}
      <View style={[styles.badge, { backgroundColor: theme.colors.accent + '22', borderColor: theme.colors.accent }]}>
        <Glyph group={a.group} color={theme.colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '600' }}>
          {familyName(t, a.family)} · {t('achievements.levelShort', { level: a.tier + 1 })}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>{tierText(t, a.family, a.target, i18n.language)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  divider: { position: 'absolute', top: 0, right: 0, left: 74, height: StyleSheet.hairlineWidth },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
});
