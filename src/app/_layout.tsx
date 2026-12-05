import '../i18n';
// Background tasks must be registered at module scope, before anything renders.
import '../services/tracking/tasks';
// Notification handler + "new achievement" listener, also needed when woken in the background.
import { startNotifications } from '../services/notifications';

import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { IntroAnimation } from '../components/brand/IntroAnimation';
import { applyLanguage } from '../i18n';
import { useTrackingLifecycle } from '../hooks/useTrackingLifecycle';
import { backfillHighwayOnce } from '../services/backfill';
import { startWebUpdateChecks } from '../services/webUpdate';
import { autoStartWebTracking } from '../services/tracking/webTracker';
import { useSettings } from '../state/settingsStore';
import { brand, useTheme } from '../theme';

// The native splash only shows the dark blue background; we hide it as soon as the
// intro overlay (same colour) is on screen, so the hand-over is invisible.
void SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: false, duration: 0 });

/** True once the intro ran in this process → coming back from background never replays it. */
let introPlayedThisProcess = false;

export default function RootLayout() {
  const hydrated = useSettings((s) => s.hasHydrated);
  const onboardingDone = useSettings((s) => s.onboardingDone);
  const language = useSettings((s) => s.language);
  // Safety net: make sure the saved language is active before any screen renders (idempotent).
  if (hydrated) applyLanguage(language);
  const t = useTheme();
  const [showIntro, setShowIntro] = useState(!introPlayedThisProcess);
  useTrackingLifecycle(hydrated && onboardingDone);
  // Browser version: load a newer deploy instead of a cached old one.
  useEffect(() => startWebUpdateChecks(), []);
  // One-time: motorway kilometres for trips recorded before that achievement existed.
  useEffect(() => {
    if (hydrated) void backfillHighwayOnce().catch(() => {});
  }, [hydrated]);
  // Browser: switch detection on automatically – no "Allow location" tap needed.
  useEffect(() => {
    if (Platform.OS === 'web' && hydrated && onboardingDone) autoStartWebTracking();
  }, [hydrated, onboardingDone]);

  // Browser: colour Safari's bars and the page background like the app (dark or light).
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    // During the intro the page behind it must be the intro colour too, otherwise the area
    // under the home indicator shows a light strip on the iPhone.
    // After the intro: tab-bar colour, so any gap at the very bottom blends into the tab bar.
    const bg = showIntro ? brand.splashBackground : t.colors.tabBar;
    document.documentElement.style.backgroundColor = bg;
    document.body.style.backgroundColor = bg;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
  }, [t.colors.background, showIntro]);

  // Browser: ask the browser to keep our storage (settings, trips) and never evict it.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined') return;
    void navigator.storage?.persist?.().catch(() => false);
  }, []);
  // Sunday review + taps on notifications (phone only).
  useEffect(() => (hydrated && onboardingDone ? startNotifications() : undefined), [hydrated, onboardingDone, language]);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: t.colors.background }}>
        <StatusBar style={showIntro || t.mode === 'dark' ? 'light' : 'dark'} />
        {/* App content renders (and loads its data) underneath the intro, in parallel. */}
        {hydrated ? (
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.colors.background } }}>
            <Stack.Protected guard={!onboardingDone}>
              <Stack.Screen name="onboarding" />
            </Stack.Protected>
            <Stack.Protected guard={onboardingDone}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="diagnostics" options={{ presentation: 'card' }} />
              <Stack.Screen name="achievements" />
              <Stack.Screen name="trip/start" />
              <Stack.Screen name="trip/stop" />
              <Stack.Screen name="trip/[id]" />
              <Stack.Screen name="review" />
            </Stack.Protected>
          </Stack>
        ) : null}
        {showIntro ? (
          <IntroAnimation
            onReady={() => void SplashScreen.hideAsync().catch(() => {})}
            onFinish={() => {
              introPlayedThisProcess = true;
              setShowIntro(false);
            }}
          />
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

// Fallback: if the intro is not shown (e.g. after a fast refresh), make sure the splash goes away.
if (introPlayedThisProcess) void SplashScreen.hideAsync().catch(() => {});
