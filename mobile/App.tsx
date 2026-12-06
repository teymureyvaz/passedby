import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { api, initApiConfig, saveActiveUserId } from './src/api';
import { HomeRadarScreen } from './src/screens/HomeRadarScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { palette, shadows } from './src/theme';
import { UserProfile } from './src/types';

export default function App() {
  const [booting, setBooting] = useState(true);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const { width, height } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 520;
  const desktopFrameHeight = Math.max(540, Math.min(height - 28, 850));

  useEffect(() => {
    (async () => {
      try {
        const { savedUserId } = await initApiConfig();
        if (savedUserId) {
          const profile = await api.getUser(savedUserId);
          setCurrentUser(profile);
        }
      } catch {
        await saveActiveUserId(null);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  const handleCompleteOnboarding = async (user: UserProfile) => {
    await saveActiveUserId(user.id);
    setCurrentUser(user);
  };

  const handleSignOut = async () => {
    await saveActiveUserId(null);
    setCurrentUser(null);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View
        style={[
          styles.outerStage,
          Platform.OS === 'web' && ({ height: '100dvh', maxHeight: '100vh', overflow: 'hidden' } as any),
          isDesktopWeb && styles.desktopBackdrop,
        ]}
      >
        <View
          style={[
            styles.appShell,
            isDesktopWeb && [
              styles.desktopPhoneFrame,
              shadows.card,
              { height: desktopFrameHeight },
            ],
          ]}
        >
          {booting ? (
            <View style={styles.bootWrap}>
              <ActivityIndicator color={palette.primary} size="large" />
            </View>
          ) : currentUser ? (
            <HomeRadarScreen
              user={currentUser}
              onUserUpdated={setCurrentUser}
              onSignOut={handleSignOut}
            />
          ) : (
            <OnboardingScreen onComplete={handleCompleteOnboarding} />
          )}
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  outerStage: {
    flex: 1,
    minHeight: 0,
    backgroundColor: palette.bg,
  },
  desktopBackdrop: {
    backgroundColor: '#F3F3F6',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  appShell: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    backgroundColor: palette.bg,
  },
  desktopPhoneFrame: {
    width: 412,
    maxWidth: 412,
    borderRadius: 34,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: palette.border,
  },
  bootWrap: {
    flex: 1,
    backgroundColor: palette.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
