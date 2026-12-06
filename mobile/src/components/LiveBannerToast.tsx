import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { palette, radii, shadows } from '../theme';
import { AppNotification } from '../types';
import { ChevronRightIcon, SparksIcon } from './Icons';

interface Props {
  notification: AppNotification | null;
  onPress: (notif: AppNotification) => void;
  onDismiss: () => void;
}

export const LiveBannerToast: React.FC<Props> = ({
  notification,
  onPress,
  onDismiss,
}) => {
  const translateY = useRef(new Animated.Value(-150)).current;

  useEffect(() => {
    if (!notification) {
      Animated.timing(translateY, {
        toValue: -150,
        duration: 220,
        useNativeDriver: true,
      }).start();
      return;
    }

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success
      ).catch(() => {});
    }

    Animated.spring(translateY, {
      toValue: 0,
      damping: 22,
      stiffness: 280,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      onDismiss();
    }, 5200);

    return () => clearTimeout(timer);
  }, [notification, onDismiss, translateY]);

  if (!notification) return null;

  return (
    <Animated.View style={[styles.wrapper, { transform: [{ translateY }] }]}>
      <Pressable
        style={[styles.toast, shadows.card]}
        onPress={() => onPress(notification)}
      >
        <View style={styles.badgeCircle}>
          <SparksIcon color={palette.primary} size={18} filled />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {notification.title}
          </Text>
          <Text style={styles.body} numberOfLines={2}>
            {notification.body}
          </Text>
        </View>
        <ChevronRightIcon color={palette.textMuted} size={17} />
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 52,
    left: 20,
    right: 20,
    zIndex: 100,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.97)',
    borderRadius: radii.card,
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: '#FAD4DA',
  },
  badgeCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: palette.surfaceBlush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: palette.text,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  body: {
    color: palette.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17.5,
  },
});
