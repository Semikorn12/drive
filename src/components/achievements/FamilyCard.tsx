import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { FamilyState } from '../../domain/stats/achievements';
import { useTheme } from '../../theme';
import { Glyph } from './Glyph';
import { familyName, tierText } from './texts';

/**
 * One achievement with all its levels:
 * badge + name + "Level 2 of 4", next goal, a row of level chips and a progress bar.
 */
export function FamilyCard({ f, divider }: { f: FamilyState; divider?: boolean }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const lang = i18n.language;
  const started = f.level > 0;
  const done = f.level === f.tiers.length;
  const next = done ? null : f.tiers[f.level];
  const prev = f.level > 0 ? f.tiers[f.level - 1] : 0;
  const frac = next == null ? 1 : Math.max(0, Math.min(1, (f.value - prev) / (next - prev)));
  const accent = theme.colors.accent;

  return (
    <View style={styles.wrap}>
      {divider ? <View style={[styles.divider, { backgroundColor: theme.colors.border }]} /> : null}
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: started ? accent + '22' : theme.colors.surfaceElevated, borderColor: started ? accent : 'transparent' }]}>
          <Glyph group={f.group} color={started ? accent : theme.colors.textMuted} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>{familyName(t, f.id)}</Text>
            <Text style={{ color: started ? accent : theme.colors.textMuted, fontSize: 13, fontWeight: '600' }}>
              {t('achievements.level', { level: f.level, total: f.tiers.length })}
            </Text>
          </View>
          <Text style={{ color: theme.colors.textMuted, fontSize: 13, marginTop: 2 }}>
            {next == null ? t('achievements.allDone') : t('achievements.next', { goal: tierText(t, f.id, next, lang) })}
          </Text>
        </View>
      </View>

      {i18n.exists(`achievements.items.${f.id}.note`) ? (
        <Text style={{ color: theme.colors.textMuted, fontSize: 12, lineHeight: 17, marginLeft: 58 }}>{t(`achievements.items.${f.id}.note`)}</Text>
      ) : null}

      {/* Level chips: reached ones are filled */}
      <View style={styles.chips}>
        {f.tiers.map((target, i) => {
          const reached = f.unlockedAt[i] != null;
          return (
            <View
              key={target}
              style={[
                styles.chip,
                { backgroundColor: reached ? accent : theme.colors.surfaceElevated, borderColor: i === f.level ? accent : 'transparent' },
              ]}
            >
              <Text style={{ color: reached ? '#FFFFFF' : theme.colors.textMuted, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {target.toLocaleString(lang)}
              </Text>
            </View>
          );
        })}
      </View>

      {next != null ? (
        <View style={styles.barRow}>
          <View style={[styles.bar, { backgroundColor: theme.colors.surfaceElevated }]}>
            <View style={{ width: `${frac * 100}%`, height: '100%', borderRadius: 2, backgroundColor: accent }} />
          </View>
          <Text style={{ color: theme.colors.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
            {Math.floor(f.value).toLocaleString(lang)} / {next.toLocaleString(lang)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingVertical: 14, gap: 10 },
  divider: { position: 'absolute', top: 0, right: 0, left: 16, height: StyleSheet.hairlineWidth },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginLeft: 58 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1.5 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 58 },
  bar: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
});
