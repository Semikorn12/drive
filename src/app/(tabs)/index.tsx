import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { StatusLine, type StatusTone } from '../../components/tracking/StatusLine';
import { LiveGauge } from '../../components/trip/LiveGauge';
import { Button } from '../../components/ui/Button';
import { Screen } from '../../components/ui/Screen';
import { Body } from '../../components/ui/Typography';
import { readPermissions } from '../../services/permissions';
import { manualStart, manualStop } from '../../services/tracking/engine';
import { useLive } from '../../services/tracking/liveStore';
import { startWebTracking, stopWebTracking, useWebTracking } from '../../services/tracking/webTracker';
import { useTheme } from '../../theme';

const isWeb = Platform.OS === 'web';

/** Start screen: the speedometer – nothing else competes with it. */
export default function GaugeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const phase = useLive((s) => s.phase);
  const web = useWebTracking();
  const [autoOn, setAutoOn] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!isWeb) void readPermissions().then((p) => setAutoOn(p.locationBackground === 'granted'));
    }, []),
  );

  const driving = phase === 'driving';
  const size = Math.min(width - 40, height * 0.48, 380);

  // What is going on, in one line.
  const webOn = web.status === 'on' || web.status === 'starting';
  const webProblem = web.status === 'denied' || web.status === 'unsupported' || web.status === 'error';
  let tone: StatusTone = 'active';
  let title = t('gaugeScreen.ready');
  let detail: string | null = null;
  if (driving) {
    tone = 'driving';
    title = t('gaugeScreen.driving');
  } else if (phase === 'candidate') {
    title = t('gaugeScreen.checking');
  } else if (isWeb && web.status === 'starting') {
    title = t('gaugeScreen.starting');
  } else if (isWeb && webProblem) {
    tone = 'problem';
    title = t('gaugeScreen.denied');
    detail = t('gaugeScreen.deniedHint');
  } else if (!isWeb && autoOn === false) {
    tone = 'problem';
    title = t('gaugeScreen.autoOff');
  }
  const needsAllow = isWeb && !webOn;

  return (
    <Screen>
      <View style={[styles.gauge, { minHeight: size * 0.86 + 40 }]}>
        <LiveGauge size={size} showTrip={driving} />
      </View>

      {needsAllow ? (
        <View style={{ gap: theme.spacing.md }}>
          {webProblem ? <StatusLine tone="problem" title={title} detail={detail} /> : <Body muted style={{ textAlign: 'center' }}>{t('gaugeScreen.allowHint')}</Body>}
          <Button label={t('gaugeScreen.allow')} onPress={() => void startWebTracking()} />
        </View>
      ) : (
        <View style={{ gap: theme.spacing.lg }}>
          <StatusLine tone={tone} title={title} detail={detail} />
          <Button
            label={driving ? t('tracking.manualStop') : t('tracking.manualStart')}
            onPress={() => void (driving ? manualStop() : manualStart())}
            variant={driving ? 'ghost' : 'primary'}
          />
          {isWeb && !driving ? (
            <Pressable onPress={() => stopWebTracking()} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center' }}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 14, fontWeight: '500' }}>{t('gaugeScreen.stop')}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  gauge: { alignItems: 'center', justifyContent: 'center', paddingTop: 8 },
});
