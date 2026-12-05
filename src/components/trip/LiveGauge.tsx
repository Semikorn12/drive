import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { kmToMiles } from '../../domain/detection/geo';
import { useLive } from '../../services/tracking/liveStore';
import { useSettings } from '../../state/settingsStore';
import { useTheme } from '../../theme';
import { formatDistance, formatStopwatch } from '../../utils/format';
import { Label } from '../ui/Typography';
import { DIAL_KMH, DIAL_MPH, dialFraction } from './dialScale';

/** SVG text uses a serif default in browsers. */
const SVG_FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, Segoe UI, sans-serif' : undefined;
const SIZE = 240;
const STROKE = 14;
const R = (SIZE - STROKE) / 2 - 8;
const C = SIZE / 2;
/** The dial spans 240°, open at the bottom. Angles in degrees, 0° = 12 o'clock, clockwise. */
const START = -120;
const SWEEP = 240;

function polar(angleDeg: number, r: number) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
}

function arc(from: number, to: number, r: number): string {
  const a = polar(from, r);
  const b = polar(to, r);
  const large = to - from > 180 ? 1 : 0;
  return `M${a.x.toFixed(2)} ${a.y.toFixed(2)} A${r} ${r} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** Re-render once per second while a trip runs (stopwatch). */
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/**
 * Speedometer. `size` scales the whole dial (the drawing uses a 240×240 grid).
 * `showTrip` adds trip time + distance under the dial.
 */
export function LiveGauge({ size = SIZE, showTrip = true }: { size?: number; showTrip?: boolean } = {}) {
  const k = size / SIZE;
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const unit = useSettings((s) => s.speedUnit);
  const speedKmh = useLive((s) => s.speedKmh);
  const startedAt = useLive((s) => s.tripStartedAt);
  const dist = useLive((s) => s.tripDistanceM);
  const now = useNow(startedAt != null);

  const speed = speedKmh == null ? null : Math.max(0, unit === 'mph' ? kmToMiles(speedKmh) : speedKmh);
  const scale = unit === 'mph' ? DIAL_MPH : DIAL_KMH;
  const frac = dialFraction(speed ?? 0, scale);
  const needle = START + frac * SWEEP;
  const n = scale.length - 1;
  // Major tick at every label, minor tick halfway between.
  const ticks = Array.from({ length: n * 2 + 1 }, (_, i) => ({ f: i / (n * 2), major: i % 2 === 0 }));
  // Short pointer across the ring, so it never covers the big number in the middle.
  const tipOuter = polar(needle, R + STROKE / 2 + 4);
  const tipInner = polar(needle, R - STROKE / 2 - 10);
  const elapsedS = startedAt != null ? (now - startedAt) / 1000 : 0;

  return (
    <View style={styles.wrap} accessibilityRole="summary" accessibilityLabel={`${Math.round(speed ?? 0)} ${unit === 'mph' ? 'mph' : 'km/h'}`}>
      <View style={{ width: size, height: size * 0.86 }}>
        <Svg width={size} height={size} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <Path d={arc(START, START + SWEEP, R)} stroke={theme.colors.surfaceElevated} strokeWidth={STROKE} fill="none" strokeLinecap="round" />
          {frac > 0.005 ? (
            <Path d={arc(START, needle, R)} stroke={theme.colors.accent} strokeWidth={STROKE} fill="none" strokeLinecap="round" />
          ) : null}
          {ticks.map(({ f, major }, i) => {
            const a = START + f * SWEEP;
            const p1 = polar(a, R - STROKE / 2 - 4);
            const p2 = polar(a, R - STROKE / 2 - (major ? 12 : 8));
            return (
              <Line key={`t${i}`} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={theme.colors.textMuted} strokeWidth={major ? 2 : 1} />
            );
          })}
          {scale.slice(1).map((v, i) => {
            const lp = polar(START + ((i + 1) / n) * SWEEP, R - STROKE / 2 - 24);
            return (
              <SvgText key={`l${v}`} x={lp.x} y={lp.y + 3.5} fontSize={10} fontFamily={SVG_FONT} fill={theme.colors.textMuted} textAnchor="middle">
                {v}
              </SvgText>
            );
          })}
          <Line x1={tipInner.x} y1={tipInner.y} x2={tipOuter.x} y2={tipOuter.y} stroke={theme.colors.text} strokeWidth={4} strokeLinecap="round" />
          <Circle cx={tipOuter.x} cy={tipOuter.y} r={4} fill={theme.colors.accent} />
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <Text style={{ color: theme.colors.text, fontSize: Math.round((speed != null && Math.round(speed) >= 100 ? 54 : 70) * k), fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -2 * k, marginTop: 30 * k }}>
            {speed == null ? '–' : Math.round(speed)}
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: Math.round(theme.fontSize.small * Math.max(1, k * 0.85)), fontWeight: '600', marginTop: -6 * k }}>
            {speed == null ? t('live.noSignal') : unit === 'mph' ? 'mph' : 'km/h'}
          </Text>
        </View>
      </View>
      {showTrip ? (
      <View style={styles.row}>
        <View style={styles.cell}>
          <Label>{t('live.duration')}</Label>
          <Text style={{ color: theme.colors.text, fontSize: theme.fontSize.title, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{formatStopwatch(elapsedS)}</Text>
        </View>
        <View style={styles.cell}>
          <Label>{t('live.distance')}</Label>
          <Text style={{ color: theme.colors.text, fontSize: theme.fontSize.title, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            {formatDistance(dist, unit, i18n.language)}
          </Text>
        </View>
      </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-around', marginTop: 4 },
  cell: { alignItems: 'center', gap: 2 },
});
