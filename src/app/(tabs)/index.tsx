import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { StatusLine, type StatusTone } from '../../components/tracking/StatusLine';
import { LiveGauge } from '../../components/trip/LiveGauge';
import { Button } from '../../components/ui/Button';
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
  const insets = useSafeAreaInsets();
  // The dial takes all the room it can get: measured from the free space above the controls.
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onBox = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const phase = useLive((s) => s.phase);
  const web = useWebTracking();
  const [autoOn, setAutoOn] = useState<boolean | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!isWeb) void readPermissions().then((p) => setAutoOn(p.locationBackground === 'granted'));
    }, []),
  );

  const driving = phase === 'driving';
  const tripRow = driving ? 64 : 0; // room for time + distance under the dial while driving
  const size = Math.max(0, Math.min(box.w - 8, (box.h - tripRow) / 0.86, 560));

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
    <View style={[styles.root, { backgroundColor: theme.colors.background, paddingTop: insets.top + 8 }]}>
      <View style={styles.gauge} onLayout={onBox}>
        {size > 0 ? <LiveGauge size={size} showTrip={driving} /> : null}
      </View>

      <View style={[styles.controls, { gap: theme.spacing.md }]}>
        {needsAllow ? (
          <>
            {webProblem ? (
              <StatusLine tone="problem" title={title} detail={detail} />
            ) : (
              <Body muted style={{ textAlign: 'center' }}>
                {t('gaugeScreen.allowHint')}
              </Body>
            )}
            <Button label={t('gaugeScreen.allow')} onPress={() => void startWebTracking()} />
          </>
        ) : (
          <>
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
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  gauge: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  controls: { paddingHorizontal: 16, paddingBottom: 16 },
});
